const LiveStream = require('../models/LiveStream');
const { logError } = require('../utils/logger');

exports.startStream = async (req, res) => {
  try {
    const { title } = req.body;
    
    // End any existing live streams for this user
    await LiveStream.updateMany({ streamer: req.user._id, isLive: true }, { isLive: false, endedAt: new Date() });

    const stream = new LiveStream({
      title,
      streamer: req.user._id,
      isLive: true
    });

    await stream.save();
    
    // Populate streamer info for the client-side cards
    const populated = await LiveStream.findById(stream._id).populate('streamer', 'username avatar');
    
    const io = req.app.get('io');
    if (io) io.emit('live-stream-started', populated);

    res.status(201).json(populated);
  } catch (error) {
    logError(error, 'Start Stream Controller');
    res.status(500).json({ error: 'Failed to start stream' });
  }
};

exports.getMyActiveStream = async (req, res) => {
  try {
    const activeStream = await LiveStream.findOne({ streamer: req.user._id, isLive: true });
    res.json({ activeStream });
  } catch (error) {
    logError(error, 'Get My Active Stream Controller');
    res.status(500).json({ error: 'Failed to fetch active stream' });
  }
};

exports.endStream = async (req, res) => {
  try {
    const stream = await LiveStream.findByIdAndUpdate(req.params.id, { isLive: false, endedAt: new Date() }, { new: true }).populate('streamer', 'username avatar');
    if (!stream) return res.status(404).json({ error: 'Stream not found' });

    const io = req.app.get('io');
    if (io) io.emit('live-stream-ended', { _id: req.params.id, endedAt: stream.endedAt, stream });

    res.json(stream);
  } catch (error) {
    logError(error, 'End Stream Controller');
    res.status(500).json({ error: 'Failed to end stream' });
  }
};

exports.getActiveStreams = async (req, res) => {
  try {
    const streams = await LiveStream.find({ isLive: true }).populate('streamer', 'username avatar');
    res.json(streams);
  } catch (error) {
    logError(error, 'Get Active Streams Controller');
    res.status(500).json({ error: 'Failed to fetch active streams' });
  }
};

exports.getStreamDetails = async (req, res) => {
  try {
    const stream = await LiveStream.findById(req.params.id).populate('streamer', 'username avatar');
    if (!stream) return res.status(404).json({ error: 'Stream not found' });
    res.json(stream);
  } catch (error) {
    logError(error, 'Get Stream Details Controller');
    res.status(500).json({ error: 'Failed to fetch stream details' });
  }
};

exports.getPastStreams = async (req, res) => {
  try {
    const streams = await LiveStream.find({ isLive: false })
      .populate('streamer', 'username avatar')
      .sort({ endedAt: -1 })
      .limit(20);
    res.json(streams);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch past streams' });
  }
};

exports.getStreamsByStreamer = async (req, res) => {
  try {
    const streams = await LiveStream.find({ streamer: req.params.userId })
      .populate('streamer', 'username avatar')
      .sort({ startedAt: -1 });
    res.json(streams);
  } catch (error) {
    logError(error, 'Get Streams By Streamer Controller');
    res.status(500).json({ error: 'Failed to fetch streams' });
  }
};

exports.updateStream = async (req, res) => {
  try {
    const stream = await LiveStream.findById(req.params.id);
    if (!stream) return res.status(404).json({ error: 'Stream not found' });
    
    if (stream.streamer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { title } = req.body;
    if (title) stream.title = title;

    await stream.save();
    res.json(stream);
  } catch (error) {
    logError(error, 'Update Stream Controller');
    res.status(500).json({ error: 'Failed to update stream' });
  }
};

exports.deleteStream = async (req, res) => {
  try {
    const stream = await LiveStream.findById(req.params.id);
    if (!stream) return res.status(404).json({ error: 'Stream not found' });
    
    if (stream.streamer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await LiveStream.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    logError(error, 'Delete Stream Controller');
    res.status(500).json({ error: 'Failed to delete stream' });
  }
};
