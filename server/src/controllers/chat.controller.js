const db = require('../../database/db');
const moderation = require('../services/moderation');
const { broadcast } = require('../websocket/hub');
const windows = new Map();

function history(req, res) {
  const matchId = req.params.id;
  if (!db.prepare('SELECT id FROM matches WHERE id = ?').get(matchId)) return res.status(404).json({ error: 'Match not found.' });
  const messages = db.prepare(`SELECT c.id, c.user_id AS userId, u.name, c.message AS text, c.created_at AS createdAt
    FROM chat c JOIN users u ON u.id = c.user_id WHERE c.match_id = ? ORDER BY c.id DESC LIMIT 100`).all(matchId).reverse();
  res.json({ messages });
}
async function send(req, res, next) {
  try {
    const matchId = req.params.id;
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 500) return res.status(400).json({ error: 'Message must contain 1–500 characters.' });
    if (!db.prepare('SELECT id FROM matches WHERE id = ?').get(matchId)) return res.status(404).json({ error: 'Match not found.' });
    const now = Date.now();
    const previous = (windows.get(req.user.id) || []).filter((time) => now - time < 10000);
    if (previous.length >= 5) return res.status(429).json({ error: 'You can send at most 5 messages every 10 seconds.' });
    previous.push(now);
    windows.set(req.user.id, previous);
    if (!await moderation.isAllowed(text)) {
      const current = windows.get(req.user.id) || [];
      const reservation = current.lastIndexOf(now);
      if (reservation !== -1) current.splice(reservation, 1);
      windows.set(req.user.id, current);
      return res.status(422).json({ error: 'This message could not be sent because it violates chat guidelines.' });
    }
    const result = db.prepare('INSERT INTO chat (user_id, match_id, message) VALUES (?, ?, ?)').run(req.user.id, matchId, text);
    const message = db.prepare(`SELECT c.id, c.user_id AS userId, u.name, c.message AS text, c.created_at AS createdAt
      FROM chat c JOIN users u ON u.id = c.user_id WHERE c.id = ?`).get(result.lastInsertRowid);
    broadcast(matchId, { type: 'chat', message });
    res.status(201).json({ message });
  } catch (error) { next(error); }
}
module.exports = { history, send, windows };
