const express = require('express');
const controller = require('../controllers/match.controller');
const router = express.Router({ mergeParams: true });
router.get('/', controller.getBalls);
module.exports = router;
