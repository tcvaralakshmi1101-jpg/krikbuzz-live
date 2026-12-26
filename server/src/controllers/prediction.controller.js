const db = require('../../database/db');
const { BUCKETS, getLeaderboard } = require('../services/prediction');

function submit(req, res) {
  const matchId = req.params.id;
  const { innings, over, bucket } = req.body;
  if (!Number.isInteger(innings) || innings < 1 || !Number.isInteger(over) || over < 1 || !BUCKETS.includes(bucket)) {
    return res.status(400).json({ error: 'Provide a valid innings, over, and prediction bucket.' });
  }
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId);
  if (!match) return res.status(404).json({ error: 'Match not found.' });
  if (innings !== match.current_innings) return res.status(409).json({ error: 'Predictions are only available for the current innings.' });
  const current = db.prepare('SELECT legal_balls FROM innings WHERE match_id = ? AND innings = ?').get(matchId, innings);
  const lastBall = db.prepare('SELECT MAX(over_number) AS over_number FROM balls WHERE match_id = ? AND innings = ?').get(matchId, innings).over_number;
  const currentOver = Math.floor(current.legal_balls / 6) + 1;
  const hasStarted = lastBall === currentOver;
  const openOver = hasStarted ? currentOver + 1 : currentOver;
  if (over !== openOver) return res.status(409).json({ error: `Predictions are currently open for over ${openOver}.` });
  try {
    const result = db.prepare(`INSERT INTO predictions (user_id, match_id, innings, over_number, bucket)
      VALUES (?, ?, ?, ?, ?)`).run(req.user.id, matchId, innings, over, bucket);
    return res.status(201).json({ prediction: { id: Number(result.lastInsertRowid), innings, over, bucket, points: 0, locked: false } });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'You already predicted this over.' });
    throw error;
  }
}
function getForUser(req, res) {
  const matchId = req.params.id;
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId);
  if (!match) return res.status(404).json({ error: 'Match not found.' });
  const current = db.prepare('SELECT legal_balls FROM innings WHERE match_id = ? AND innings = ?').get(matchId, match.current_innings);
  const currentOver = Math.floor(current.legal_balls / 6) + 1;
  const lastBall = db.prepare('SELECT MAX(over_number) AS n FROM balls WHERE match_id = ? AND innings = ?').get(matchId, match.current_innings).n;
  const hasStarted = lastBall === currentOver;
  const openOver = hasStarted ? currentOver + 1 : currentOver;
  const predictions = db.prepare('SELECT innings, over_number AS over, bucket, points, actual_runs AS actualRuns, locked, created_at AS createdAt FROM predictions WHERE user_id = ? AND match_id = ? ORDER BY id DESC LIMIT 50')
    .all(req.user.id, matchId);
  res.json({ openInnings: match.current_innings, openOver, predictions });
}
function leaderboard(req, res) {
  if (!db.prepare('SELECT id FROM matches WHERE id = ?').get(req.params.id)) return res.status(404).json({ error: 'Match not found.' });
  res.json({ rankings: getLeaderboard(req.params.id) });
}
module.exports = { submit, getForUser, leaderboard };
