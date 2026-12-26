const express = require('express');
const { signup, login } = require('../controllers/auth.controller');
const auth = require('../middleware/auth');
const profile = require('../controllers/profile.controller');
const router = express.Router();
router.post('/signup', signup);
router.post('/login', login);
router.get('/me', auth, profile.me);
module.exports = router;
