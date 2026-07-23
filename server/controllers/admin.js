const User = require('../models/User');
const Video = require('../models/Video');
const { s3 } = require('../config/s3');
const { HeadObjectCommand } = require('@aws-sdk/client-s3');
const { logError } = require('../utils/logger');

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    logError(error, 'Admin getUsers Controller');
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

// Scans all video records in DB, checks if the file still exists in R2,
// and returns orphaned entries. Pass ?delete=true to also remove them from DB.
exports.syncVideos = async (req, res) => {
  try {
    const videos = await Video.find().populate('uploader', 'username');
    const orphaned = [];

    await Promise.all(
      videos.map(async (video) => {
        try {
          await s3.send(new HeadObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME,
            Key: video.filename,
          }));
          // File exists — no action needed
        } catch (err) {
          if (err.name === 'NotFound' || err.$metadata?.httpStatusCode === 404 || err.name === 'NoSuchKey') {
            orphaned.push({
              _id: video._id,
              title: video.title,
              filename: video.filename,
              uploader: video.uploader?.username || 'Unknown',
            });
          }
        }
      })
    );

    // If ?delete=true, remove orphaned records from DB
    if (req.query.delete === 'true' && orphaned.length > 0) {
      const ids = orphaned.map(v => v._id);
      await Video.deleteMany({ _id: { $in: ids } });
      return res.json({
        deleted: orphaned.length,
        orphaned,
        message: `Removed ${orphaned.length} orphaned video record(s) from the database.`,
      });
    }

    res.json({
      total: videos.length,
      orphaned,
      message: orphaned.length === 0
        ? 'All database videos have matching files in cloud storage.'
        : `Found ${orphaned.length} video(s) in DB whose files are missing from cloud storage.`,
    });
  } catch (error) {
    logError(error, 'Admin syncVideos Controller');
    res.status(500).json({ error: 'Failed to sync videos with cloud storage' });
  }
};
