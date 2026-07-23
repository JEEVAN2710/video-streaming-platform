const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin');
const authMiddleware = require('../middleware/auth');
const adminAuthMiddleware = require('../middleware/adminAuth');

router.get('/users', authMiddleware, adminAuthMiddleware, adminController.getUsers);

// Scan DB videos against cloud storage. Add ?delete=true to also purge orphaned records.
router.get('/sync-videos', authMiddleware, adminAuthMiddleware, adminController.syncVideos);

module.exports = router;
