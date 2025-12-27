const express = require('express');
const router = express.Router();
const {
  saveWatchPosition,
  getWatchPosition,
  getUserWatchHistory
} = require('../controllers/watchHistoryController');
const { protect } = require('../middleware/auth');

router.post('/', protect, saveWatchPosition);
router.get('/:videoId', protect, getWatchPosition);
router.get('/', protect, getUserWatchHistory);

module.exports = router;
