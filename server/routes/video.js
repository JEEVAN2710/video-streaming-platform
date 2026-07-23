const express = require('express');
const router = express.Router();
const videoController = require('../controllers/video');
const authMiddleware = require('../middleware/auth');
const { upload } = require('../config/s3');

router.post('/upload', authMiddleware, upload.single('video'), videoController.uploadVideo);
router.get('/', videoController.getVideos);
router.get('/validate', videoController.validateVideos);
router.get('/recommended/:id', videoController.getRecommended);
router.get('/by-uploader/:userId', videoController.getVideosByUploader);
router.get('/stream/:id', videoController.streamVideo);
router.get('/:id', videoController.getVideoDetails);
router.post('/:id/view', videoController.addView);
router.post('/:id/like', authMiddleware, videoController.likeVideo);
router.put('/:id', authMiddleware, videoController.updateVideo);
router.delete('/:id', authMiddleware, videoController.deleteVideo);

module.exports = router;
