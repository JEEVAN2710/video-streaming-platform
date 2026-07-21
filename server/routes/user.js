const express = require('express');
const router = express.Router();
const userController = require('../controllers/user');
const authMiddleware = require('../middleware/auth');

router.post('/:id/subscribe', authMiddleware, userController.subscribeToggle);
router.get('/:id/stats', authMiddleware, userController.getUserStats);

module.exports = router;
