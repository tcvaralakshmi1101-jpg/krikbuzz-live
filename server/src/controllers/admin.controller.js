const db = require('../../database/db');
const simulator = require('../services/simulator');

function dashboard(_req, res) {
  const stats = {
    users: db.prepare('SELECT COUNT(*) AS count FROM users').get().count,
    matches: db.prepare('SELECT COUNT(*) AS count FROM matches').get().count,
    balls: db.prepare('SELECT COUNT(*) AS count FROM balls').get().count,
    chatMessages: db.prepare('SELECT COUNT(*) AS count FROM chat').get().count,
    predictions: db.prepare('SELECT COUNT(*) AS count FROM predictions').get().count,
    simulatorRunning: simulator.isRunning(),
  };
  const matches = db.prepare('SELECT id, team_a AS teamA, team_b AS teamB, status, current_innings AS innings, total_runs AS runs, wickets, legal_balls AS legalBalls FROM matches').all();
  const recentChat = db.prepare(`SELECT c.id, u.name, c.message, c.created_at AS createdAt FROM chat c JOIN users u ON u.id = c.user_id ORDER BY c.id DESC LIMIT 30`).all();
  const recentPredictions = db.prepare(`SELECT p.*, u.name FROM predictions p JOIN users u ON u.id = p.user_id ORDER BY p.id DESC LIMIT 50`).all();
  res.json({ stats, matches, recentChat, recentPredictions });
}
function simulate(req, res) {
  try { res.status(201).json({ ball: simulator.simulateBall(req.params.id) }); }
  catch (error) { res.status(404).json({ error: error.message }); }
}
module.exports = { dashboard, simulate };
