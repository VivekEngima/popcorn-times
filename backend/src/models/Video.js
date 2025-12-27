const mongoose = require("mongoose");

const episodeSchema = new mongoose.Schema({
  episodeNumber: {
    type: Number,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: String,
  s3Key: {
    type: String,
    required: true,
  },
  s3Url: String,
  cloudfrontUrl: String,
  duration: Number,
  fileSize: Number,
  mimeType: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const videoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: String,
  contentType: {
    type: String,
    enum: ["movie", "series"],
    required: true,
    default: "movie",
  },
  thumbnail: String,

  // For Movies - single video
  s3Key: String,
  s3Url: String,
  cloudfrontUrl: String,
  fileSize: Number,
  mimeType: String,
  duration: Number,

  // For Series - multiple episodes
  episodes: [episodeSchema],
  totalEpisodes: {
    type: Number,
    default: 0,
  },

  views: {
    type: Number,
    default: 0,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Video", videoSchema);
