const mongoose = require('mongoose');

const watchHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  video: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Video',
    required: true
  },
  lastPosition: {
    type: Number, // Position in seconds
    required: true,
    default: 0
  },
  totalDuration: {
    type: Number, // Total video duration in seconds
    default: 0
  },
  watchedPercentage: {
    type: Number,
    default: 0
  },
  completed: {
    type: Boolean,
    default: false
  },
  lastWatchedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index for user + video
watchHistorySchema.index({ user: 1, video: 1 }, { unique: true });

// Update watchedPercentage before saving
watchHistorySchema.pre('save', function(next) {
  if (this.totalDuration > 0) {
    this.watchedPercentage = Math.round((this.lastPosition / this.totalDuration) * 100);
    this.completed = this.watchedPercentage >= 90;
  }
  next();
});

module.exports = mongoose.model('WatchHistory', watchHistorySchema);
