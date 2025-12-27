const express = require("express");
const router = express.Router();
const {
  getAllVideos,
  getVideo,
  getStreamUrl,
  uploadVideo,
  updateVideo,
  updateThumbnail,
  deleteVideo,
} = require("../controllers/videoController");
const upload = require("../config/multer");

router.get("/", getAllVideos);
router.get("/:id", getVideo);
router.get("/:id/stream", getStreamUrl);

// Upload video with optional thumbnail
router.post(
  "/upload",
  upload.fields([
    { name: "video", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
  ]),
  uploadVideo
);

// Update video metadata (edit)
router.put("/:id", updateVideo);

// Add/Update thumbnail
router.put("/:id/thumbnail", upload.single("thumbnail"), updateThumbnail);

// Delete video
router.delete("/:id", deleteVideo);

module.exports = router;
