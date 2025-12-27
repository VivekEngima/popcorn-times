const WatchHistory = require('../models/WatchHistory');
const Video = require('../models/Video');

// @desc    Save or update watch position
// @route   POST /api/watch-history
// @access  Private
exports.saveWatchPosition = async (req, res, next) => {
  try {
    const { videoId, currentPosition, totalDuration } = req.body;

    if (!videoId || currentPosition === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Please provide videoId and currentPosition'
      });
    }

    // Check if video exists
    const video = await Video.findById(videoId);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Update or create watch history
    const watchHistory = await WatchHistory.findOneAndUpdate(
      { user: req.user.id, video: videoId },
      {
        lastPosition: currentPosition,
        totalDuration: totalDuration || video.duration || 0,
        lastWatchedAt: Date.now()
      },
      { new: true, upsert: true }
    );

    res.status(200).json({
      success: true,
      data: watchHistory
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get watch position for a video
// @route   GET /api/watch-history/:videoId
// @access  Private
exports.getWatchPosition = async (req, res, next) => {
  try {
    const watchHistory = await WatchHistory.findOne({
      user: req.user.id,
      video: req.params.videoId
    });

    if (!watchHistory) {
      return res.status(200).json({
        success: true,
        data: {
          lastPosition: 0,
          watchedPercentage: 0
        }
      });
    }

    res.status(200).json({
      success: true,
      data: watchHistory
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's watch history
// @route   GET /api/watch-history
// @access  Private
exports.getUserWatchHistory = async (req, res, next) => {
  try {
    const watchHistory = await WatchHistory.find({ user: req.user.id })
      .populate('video')
      .sort({ lastWatchedAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: watchHistory.length,
      data: watchHistory
    });
  } catch (error) {
    next(error);
  }
};
