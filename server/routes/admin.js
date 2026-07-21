const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin');
const authMiddleware = require('../middleware/auth');
const adminAuthMiddleware = require('../middleware/adminAuth');

router.get('/users', authMiddleware, adminAuthMiddleware, adminController.getUsers);

module.exports = router;
