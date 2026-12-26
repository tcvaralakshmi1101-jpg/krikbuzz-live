const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/chat.controller');
const router = express.Router({ mergeParams: true });
router.get('/', auth, controller.history);
router.post('/', auth, controller.send);
module.exports = router;
