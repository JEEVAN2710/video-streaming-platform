const express = require('express');
const router = express.Router();
const liveController = require('../controllers/live');
const authMiddleware = require('../middleware/auth');

router.post('/start', authMiddleware, liveController.startStream);
router.post('/end/:id', authMiddleware, liveController.endStream);
router.get('/my-active-stream', authMiddleware, liveController.getMyActiveStream);
router.get('/', liveController.getActiveStreams);
router.get('/past', liveController.getPastStreams);
router.get('/by-streamer/:userId', liveController.getStreamsByStreamer);
router.get('/:id', liveController.getStreamDetails);
router.put('/:id', authMiddleware, liveController.updateStream);
router.delete('/:id', authMiddleware, liveController.deleteStream);

module.exports = router;
