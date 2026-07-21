const User = require('../models/User');
const Video = require('../models/Video');
const LiveStream = require('../models/LiveStream');
const { logError } = require('../utils/logger');

exports.subscribeToggle = async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const myId = req.user._id;
    if (targetUser._id.toString() === myId.toString()) {
      return res.status(400).json({ error: 'Cannot subscribe to yourself' });
    }

    const alreadySubscribed = targetUser.subscribedBy.some(id => id.toString() === myId.toString());
    if (alreadySubscribed) {
      targetUser.subscribedBy.pull(myId);
      targetUser.subscribers = Math.max(0, targetUser.subscribers - 1);
    } else {
      targetUser.subscribedBy.push(myId);
      targetUser.subscribers += 1;
    }
    await targetUser.save();
    res.json({ subscribers: targetUser.subscribers, subscribed: !alreadySubscribed });
  } catch (err) {
    logError(err, 'Subscribe Controller');
    res.status(500).json({ error: 'Failed to subscribe' });
  }
};

exports.getUserStats = async (req, res) => {
  try {
    const userId = req.params.id;
    
    // Count videos uploaded by this user
    const videoCount = await Video.countDocuments({ uploader: userId });
    
    // Count live streams (both active and past) by this user
    const streamCount = await LiveStream.countDocuments({ streamer: userId });

    res.json({ videos: videoCount, streams: streamCount });
  } catch (err) {
    logError(err, 'Get User Stats Controller');
    res.status(500).json({ error: 'Failed to fetch user stats' });
  }
};
