const db = require('../../database/db');

function me(req, res) {
  const user = db.prepare('SELECT id, name, email, role, created_at AS createdAt FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const stats = db.prepare(`SELECT COALESCE(SUM(points), 0) AS totalPoints, COUNT(*) AS predictions,
    SUM(CASE WHEN actual_runs IS NOT NULL AND points = 10 THEN 1 ELSE 0 END) AS correctPredictions
    FROM predictions WHERE user_id = ?`).get(user.id);
  res.json({ user, stats });
}
module.exports = { me };
