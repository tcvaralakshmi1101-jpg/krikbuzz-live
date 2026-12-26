const express = require('express');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const matches = require('../controllers/match.controller');
const predictions = require('../controllers/prediction.controller');
const ballsRoutes = require('./balls.routes');
const predictionRoutes = require('./prediction.routes');
const chatRoutes = require('./chat.routes');
const askRoutes = require('./ask.routes');
const simulator = require('../services/simulator');
const db = require('../../database/db');
const router = express.Router();

router.get('/', matches.listMatches);
router.get('/:id/feed', matches.getBallFeed);
router.get('/:id/leaderboard', predictions.leaderboard);
router.use('/:id/balls', ballsRoutes);
router.use('/:id/predictions', predictionRoutes);
router.use('/:id/chat', chatRoutes);
router.use('/:id/ask', askRoutes);
router.post('/:id/simulate', auth, admin, (req, res) => {
  if (!db.prepare('SELECT id FROM matches WHERE id = ?').get(req.params.id)) return res.status(404).json({ error: 'Match not found.' });
  res.status(201).json({ ball: simulator.simulateBall(req.params.id) });
});
module.exports = router;
