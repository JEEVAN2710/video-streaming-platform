const mongoose = require('mongoose');

const liveStreamSchema = new mongoose.Schema({
  title: { type: String, required: true },
  streamer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isLive: { type: Boolean, default: false },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date },
  viewers: { type: Number, default: 0 },
  likes: { type: Number, default: 0 },
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    username: String,
    text: String,
    timestamp: { type: Date, default: Date.now }
  }]
});

module.exports = mongoose.model('LiveStream', liveStreamSchema);
