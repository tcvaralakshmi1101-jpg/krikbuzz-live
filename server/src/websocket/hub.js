const { WebSocketServer, WebSocket } = require('ws');
const jwt = require('jsonwebtoken');
const db = require('../../database/db');

const clients = new Map();
let wss;

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function broadcast(matchId, data) {
  const set = clients.get(matchId);
  if (!set) return;
  for (const client of set) send(client, data);
}
function attach(server) {
  wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname !== '/ws') return socket.destroy();
    const token = url.searchParams.get('token');
    let user;
    if (token) {
      try { user = jwt.verify(token, process.env.JWT_SECRET); }
      catch (_error) { socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n'); return socket.destroy(); }
    }
    const matchId = url.searchParams.get('matchId') || 'demo';
    if (!user || (user.scope === 'match:read' && user.matchId !== matchId) || (!user.scope && !user.id)) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n'); return socket.destroy();
    }
    wss.handleUpgrade(request, socket, head, (ws) => wss.emit('connection', ws, request, url, user));
  });
  wss.on('connection', (ws, _request, url) => {
    const matchId = url.searchParams.get('matchId') || 'demo';
    const since = Math.max(0, Number.parseInt(url.searchParams.get('since') || '0', 10) || 0);
    if (!db.prepare('SELECT id FROM matches WHERE id = ?').get(matchId)) return ws.close(1008, 'Unknown match');
    if (!clients.has(matchId)) clients.set(matchId, new Set());
    const set = clients.get(matchId);
    set.add(ws);
    ws.on('close', () => { set.delete(ws); if (!set.size) clients.delete(matchId); });
    ws.on('error', () => { set.delete(ws); });
    const missed = db.prepare('SELECT b.*, c.commentary FROM balls b LEFT JOIN commentary c ON c.match_id = b.match_id AND c.ball_seq = b.seq WHERE b.match_id = ? AND b.seq > ? ORDER BY b.seq ASC')
      .all(matchId, since);
    for (const ball of missed) send(ws, {
      type: 'ball', seq: ball.seq, matchId, innings: ball.innings, over: ball.over_number, ball: ball.ball_number,
      runs: ball.runs, batterRuns: ball.batter_runs, extras: ball.extras, extraType: ball.extra_type,
      wicket: Boolean(ball.wicket), legalDelivery: Boolean(ball.legal_delivery), totalRuns: ball.total_runs,
      wickets: ball.total_wickets, legalBalls: ball.legal_balls,
      overs: `${Math.floor(ball.legal_balls / 6)}.${ball.legal_balls % 6}`,
      runRate: ball.legal_balls ? Number((ball.total_runs * 6 / ball.legal_balls).toFixed(2)) : 0,
      commentary: ball.commentary,
    });
  });
  return wss;
}

module.exports = { attach, broadcast, send, getServer: () => wss };
