const express = require('express');
const auth = require('../middleware/auth');
const requireAdmin = require('../middleware/admin');
const controller = require('../controllers/admin.controller');
const router = express.Router();
router.use(auth, requireAdmin);
router.get('/dashboard', controller.dashboard);
module.exports = router;
