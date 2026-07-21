const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  category: { type: String, default: 'General', enum: ['General','Gaming','Music','Education','Technology','Sports','Entertainment','News','Cooking','Travel'] },
  thumbnail: { type: String },
  filename: { type: String, required: true },
  uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  uploadDate: { type: Date, default: Date.now },
  views: { type: Number, default: 0 },
  likes: { type: Number, default: 0 },
  likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  duration: { type: Number, default: 0 }
});

module.exports = mongoose.model('Video', videoSchema);
