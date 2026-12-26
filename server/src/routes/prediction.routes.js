const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/prediction.controller');
const router = express.Router({ mergeParams: true });
router.get('/', auth, controller.getForUser);
router.post('/', auth, controller.submit);
module.exports = router;
