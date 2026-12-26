const express = require('express');
const controller = require('../controllers/ask.controller');
const router = express.Router({ mergeParams: true });
router.post('/', controller.ask);
module.exports = router;
