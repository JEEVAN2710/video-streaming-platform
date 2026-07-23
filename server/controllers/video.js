const Video = require('../models/Video');
const User = require('../models/User');
const { S3Client, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
const { s3 } = require('../config/s3');
const { logError } = require('../utils/logger');

exports.uploadVideo = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No video uploaded' });

    const { title, description, category, thumbnailBase64, duration } = req.body;
    const video = new Video({
      title,
      description,
      category: category || 'General',
      thumbnail: thumbnailBase64 || null,
      filename: req.file.key,
      uploader: req.user._id,
      duration: duration ? Number(duration) : 0
    });

    await video.save();
    res.status(201).json(video);
  } catch (err) {
    logError(err, 'Upload Video Controller');
    res.status(500).json({ error: 'Upload failed' });
  }
};

exports.getVideos = async (req, res) => {
  try {
    const query = {};
    if (req.query.search) {
      query.title = { $regex: req.query.search, $options: 'i' };
    }
    if (req.query.category && req.query.category !== 'All') {
      query.category = req.query.category;
    }
    const videos = await Video.find(query)
      .populate('uploader', 'username avatar subscribers')
      .sort({ uploadDate: -1 });
    res.json(videos);
  } catch (err) {
    logError(err, 'Get Videos Controller');
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
};

exports.getVideoDetails = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id).populate('uploader', 'username avatar subscribers');
    if (!video) return res.status(404).json({ error: 'Video not found' });
    res.json(video);
  } catch (err) {
    logError(err, 'Get Video Details Controller');
    res.status(500).json({ error: 'Failed to fetch video' });
  }
};

exports.addView = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    
    video.views += 1;
    await video.save();

    // Emit real-time update to all connected clients
    const io = req.app.get('io');
    if (io) io.emit('video-updated', { _id: video._id.toString(), views: video.views });

    res.json({ views: video.views });
  } catch (err) {
    logError(err, 'Add View Controller');
    res.status(500).json({ error: 'Failed to add view' });
  }
};

exports.likeVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });

    const userId = req.user._id;
    const alreadyLiked = video.likedBy.some(id => id.toString() === userId.toString());

    if (alreadyLiked) {
      video.likedBy.pull(userId);
      video.likes = Math.max(0, video.likes - 1);
    } else {
      video.likedBy.push(userId);
      video.likes += 1;
    }
    await video.save();

    // Emit real-time update
    const io = req.app.get('io');
    if (io) io.emit('video-updated', { _id: video._id.toString(), likes: video.likes });

    res.json({ likes: video.likes, liked: !alreadyLiked });
  } catch (err) {
    logError(err, 'Like Video Controller');
    res.status(500).json({ error: 'Failed to like video' });
  }
};

exports.getVideosByUploader = async (req, res) => {
  try {
    const videos = await Video.find({ uploader: req.params.userId })
      .populate('uploader', 'username avatar subscribers')
      .sort({ uploadDate: -1 });
    res.json(videos);
  } catch (err) {
    logError(err, 'Get Videos By Uploader Controller');
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
};

exports.getRecommended = async (req, res) => {
  try {
    // Exclude current video, prioritise same category then recent
    const currentVideo = await Video.findById(req.params.id);
    const query = { _id: { $ne: req.params.id } };
    if (currentVideo?.category) query.category = currentVideo.category;

    let videos = await Video.find(query)
      .populate('uploader', 'username avatar')
      .sort({ views: -1 })
      .limit(10);

    // fallback: if fewer than 5, add any other videos
    if (videos.length < 5) {
      const extras = await Video.find({ _id: { $ne: req.params.id }, category: { $ne: currentVideo?.category } })
        .populate('uploader', 'username avatar')
        .sort({ uploadDate: -1 })
        .limit(10 - videos.length);
      videos = [...videos, ...extras];
    }
    res.json(videos);
  } catch (err) {
    logError(err, 'Get Recommended Controller');
    res.status(500).json({ error: 'Failed to fetch recommendations' });
  }
};

exports.streamVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).send('Not found');

    const s3Params = {
      Bucket: process.env.R2_BUCKET_NAME,
      Key: video.filename
    };
    if (req.headers.range) {
      s3Params.Range = req.headers.range;
    }

    const command = new GetObjectCommand(s3Params);

    const response = await s3.send(command);

    res.set('Accept-Ranges', response.AcceptRanges);
    res.set('Content-Type', response.ContentType);
    if (response.ContentLength) res.set('Content-Length', response.ContentLength);
    if (response.ContentRange) res.set('Content-Range', response.ContentRange);

    if (req.headers.range && response.$metadata.httpStatusCode === 206) {
      res.status(206);
    } else {
      res.status(200);
    }

    response.Body.pipe(res);
  } catch (err) {
    // R2 returns NoSuchKey when the file has been deleted from the bucket
    if (err.name === 'NoSuchKey' || err.$metadata?.httpStatusCode === 404) {
      // Auto-delete the orphaned DB record and broadcast to all clients in real-time
      try {
        await Video.findByIdAndDelete(req.params.id);
        const io = req.app.get('io');
        if (io) io.emit('video-deleted', { _id: req.params.id });
      } catch (cleanupErr) {
        logError(cleanupErr, 'Orphan cleanup after NoSuchKey');
      }
      return res.status(410).json({ error: 'FILE_NOT_FOUND', message: 'This video file no longer exists in storage and has been removed.' });
    }
    logError(err, 'Stream Video Controller');
    res.status(500).send('Streaming error');
  }
};

exports.updateVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    
    if (video.uploader.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { title, description, category, thumbnailBase64, duration } = req.body;
    if (title) video.title = title;
    if (description !== undefined) video.description = description;
    if (category) video.category = category;
    if (thumbnailBase64) video.thumbnail = thumbnailBase64;
    if (duration !== undefined && Number(duration) > 0) video.duration = Number(duration);

    await video.save();

    // Emit real-time update to all clients (covers duration, title, thumbnail changes)
    const io = req.app.get('io');
    if (io) io.emit('video-updated', {
      _id: video._id.toString(),
      duration: video.duration,
      title: video.title,
      thumbnail: video.thumbnail,
      category: video.category
    });

    res.json(video);
  } catch (err) {
    logError(err, 'Update Video Controller');
    res.status(500).json({ error: 'Update failed' });
  }
};

exports.deleteVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });

    if (video.uploader.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Delete from Cloudflare R2 first (best-effort — don't block if it fails)
    try {
      await s3.send(new DeleteObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: video.filename,
      }));
    } catch (r2Err) {
      // File may already be gone from R2 — still proceed with DB deletion
      logError(r2Err, 'Delete Video R2 Cleanup');
    }

    await Video.findByIdAndDelete(req.params.id);

    // Broadcast deletion to all connected clients so cards disappear immediately
    const io = req.app.get('io');
    if (io) io.emit('video-deleted', { _id: req.params.id });

    res.json({ success: true });
  } catch (err) {
    logError(err, 'Delete Video Controller');
    res.status(500).json({ error: 'Failed to delete video' });
  }
};

// Called by frontend on page load to validate all DB video records against R2.
// Runs HeadObject checks in parallel, auto-deletes orphans, broadcasts video-deleted
// socket events so all open pages update instantly, and returns the set of valid IDs.
exports.validateVideos = async (req, res) => {
  try {
    const videos = await Video.find({}, '_id filename');
    const orphanedIds = [];

    await Promise.all(
      videos.map(async (video) => {
        try {
          await s3.send(new HeadObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME,
            Key: video.filename,
          }));
          // File exists — all good
        } catch (err) {
          const statusCode = err.$metadata?.httpStatusCode;
          if (err.name === 'NotFound' || statusCode === 404 || err.name === 'NoSuchKey') {
            orphanedIds.push(video._id.toString());
          }
        }
      })
    );

    if (orphanedIds.length > 0) {
      // Auto-delete orphaned records from MongoDB
      await Video.deleteMany({ _id: { $in: orphanedIds } });

      // Broadcast each deletion to ALL connected clients instantly
      const io = req.app.get('io');
      if (io) {
        orphanedIds.forEach(_id => io.emit('video-deleted', { _id }));
      }
    }

    // Return the set of valid IDs so the client can filter immediately
    const validIds = videos
      .map(v => v._id.toString())
      .filter(id => !orphanedIds.includes(id));

    res.json({ validIds, removedCount: orphanedIds.length });
  } catch (err) {
    logError(err, 'Validate Videos Controller');
    res.status(500).json({ error: 'Validation failed' });
  }
};
