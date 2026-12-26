const db = require('../../database/db');

function listMatches(_req, res) {
  const matches = db.prepare(`SELECT m.*, i.batting_team FROM matches m LEFT JOIN innings i
    ON i.match_id = m.id AND i.innings = m.current_innings ORDER BY m.id`).all();
  res.json({ matches: matches.map(formatMatch) });
}
function formatMatch(match) {
  const balls = match.innings_legal_balls || 0;
  return {
    id: match.id, teamA: match.team_a, teamB: match.team_b, status: match.status,
    currentInnings: match.current_innings, totalRuns: match.innings_runs ?? match.total_runs,
    wickets: match.innings_wickets ?? match.wickets, legalBalls: balls,
    overs: `${Math.floor(balls / 6)}.${balls % 6}`,
    runRate: balls ? Number(((match.innings_runs ?? match.total_runs) * 6 / balls).toFixed(2)) : 0,
    striker: match.striker, nonStriker: match.non_striker, bowler: match.bowler,
    battingTeam: match.batting_team || match.team_a,
  };
}
function getBalls(req, res) {
  const matchId = req.params.id;
  if (!db.prepare('SELECT id FROM matches WHERE id = ?').get(matchId)) return res.status(404).json({ error: 'Match not found.' });
  const since = Math.max(0, Number.parseInt(req.query.since || '0', 10) || 0);
  const balls = db.prepare(`SELECT b.*, c.commentary FROM balls b LEFT JOIN commentary c
    ON c.match_id = b.match_id AND c.ball_seq = b.seq WHERE b.match_id = ? AND b.seq > ? ORDER BY b.seq ASC`).all(matchId, since);
  res.json({ balls });
}
function getBallFeed(req, res) {
  const matchId = req.params.id;
  if (!db.prepare('SELECT id FROM matches WHERE id = ?').get(matchId)) return res.status(404).json({ error: 'Match not found.' });
  const balls = db.prepare(`SELECT b.*, c.commentary FROM balls b LEFT JOIN commentary c
    ON c.match_id = b.match_id AND c.ball_seq = b.seq WHERE b.match_id = ? ORDER BY b.seq DESC LIMIT 60`).all(matchId).reverse();
  res.json({ balls });
}
module.exports = { listMatches, getBalls, getBallFeed, formatMatch };
