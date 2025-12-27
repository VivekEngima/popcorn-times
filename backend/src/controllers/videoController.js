const s3Service = require("../services/s3Service");
const fs = require("fs");

// Get all videos
exports.getAllVideos = async (req, res, next) => {
  try {
    const videos = await s3Service.listAllVideos();
    res.status(200).json({
      success: true,
      count: videos.length,
      data: videos,
    });
  } catch (error) {
    console.error("Get all videos error:", error);
    next(error);
  }
};

// Get single video
exports.getVideo = async (req, res, next) => {
  try {
    const s3Key = decodeURIComponent(req.params.id);
    const video = await s3Service.getVideoInfo(s3Key);

    res.status(200).json({
      success: true,
      data: video,
    });
  } catch (error) {
    console.error("Get video error:", error);
    next(error);
  }
};

// Get stream URL
exports.getStreamUrl = async (req, res, next) => {
  try {
    const s3Key = decodeURIComponent(req.params.id);
    const video = await s3Service.getVideoInfo(s3Key);

    res.status(200).json({
      success: true,
      data: {
        streamUrl: video.cloudfrontUrl,
        s3Key: video.s3Key,
      },
    });
  } catch (error) {
    console.error("Get stream URL error:", error);
    next(error);
  }
};

// Upload video (Movie or Series Episode)
exports.uploadVideo = async (req, res, next) => {
  try {
    const files = req.files;
    const videoFile = files.video?.[0];
    const thumbnailFile = files.thumbnail?.[0];

    if (!videoFile) {
      return res.status(400).json({
        success: false,
        message: "Please upload a video file",
      });
    }

    const {
      title,
      description,
      contentType,
      episodeNumber,
      episodeTitle,
      seriesId,
    } = req.body;

    if (!title || !contentType) {
      if (videoFile) fs.unlinkSync(videoFile.path);
      if (thumbnailFile) fs.unlinkSync(thumbnailFile.path);
      return res.status(400).json({
        success: false,
        message: "Please provide title and content type",
      });
    }

    // Validate content type
    if (!["movie", "series"].includes(contentType)) {
      if (videoFile) fs.unlinkSync(videoFile.path);
      if (thumbnailFile) fs.unlinkSync(thumbnailFile.path);
      return res.status(400).json({
        success: false,
        message: 'Content type must be either "movie" or "series"',
      });
    }

    const timestamp = Date.now();

    // Upload video
    const videoFileName = `${timestamp}-${videoFile.originalname}`;
    const videoS3Key = `Videos/${videoFileName}`;

    console.log("📤 Uploading video to S3 with key:", videoS3Key);

    const { Upload } = require("@aws-sdk/lib-storage");
    const s3Client = require("../config/aws");

    const videoStream = fs.createReadStream(videoFile.path);
    const videoUpload = new Upload({
      client: s3Client,
      params: {
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: videoS3Key,
        Body: videoStream,
        ContentType: videoFile.mimetype,
        Metadata: {
          title: title,
          description: description || "",
          contentType: contentType,
          episodeNumber: episodeNumber || "0",
          episodeTitle: episodeTitle || "",
          seriesId: seriesId || "",
        },
      },
    });

    await videoUpload.done();
    console.log("✅ Video upload complete!");

    // Upload thumbnail if provided
    let thumbnailUrl = null;
    if (thumbnailFile) {
      const thumbnailFileName = `${timestamp}-thumbnail-${thumbnailFile.originalname}`;
      const thumbnailS3Key = `Thumbnails/${thumbnailFileName}`;

      const thumbnailStream = fs.createReadStream(thumbnailFile.path);
      const thumbnailUpload = new Upload({
        client: s3Client,
        params: {
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Key: thumbnailS3Key,
          Body: thumbnailStream,
          ContentType: thumbnailFile.mimetype,
          Metadata: {
            "video-key": videoS3Key,
            "video-timestamp": timestamp.toString(),
          },
        },
      });

      await thumbnailUpload.done();
      thumbnailUrl = `https://${process.env.CLOUDFRONT_DOMAIN}/${thumbnailS3Key}`;
      console.log("✅ Thumbnail uploaded");
      fs.unlinkSync(thumbnailFile.path);
    }

    const uploadResult = {
      s3Key: videoS3Key,
      s3Url: `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${videoS3Key}`,
      cloudfrontUrl: `https://${process.env.CLOUDFRONT_DOMAIN}/${videoS3Key}`,
      thumbnail: thumbnailUrl,
    };

    fs.unlinkSync(videoFile.path);

    res.status(201).json({
      success: true,
      message: "Video uploaded successfully",
      data: {
        _id: videoS3Key,
        title: title,
        description: description || "",
        contentType: contentType,
        episodeNumber: parseInt(episodeNumber) || null,
        episodeTitle: episodeTitle || null,
        seriesId: seriesId || null,
        s3Key: uploadResult.s3Key,
        s3Url: uploadResult.s3Url,
        cloudfrontUrl: uploadResult.cloudfrontUrl,
        thumbnail: uploadResult.thumbnail,
        fileSize: videoFile.size,
        mimeType: videoFile.mimetype,
      },
    });
  } catch (error) {
    console.error("❌ Upload error:", error);

    if (req.files?.video?.[0] && fs.existsSync(req.files.video[0].path)) {
      fs.unlinkSync(req.files.video[0].path);
    }
    if (
      req.files?.thumbnail?.[0] &&
      fs.existsSync(req.files.thumbnail[0].path)
    ) {
      fs.unlinkSync(req.files.thumbnail[0].path);
    }

    next(error);
  }
};

// Update video metadata
exports.updateVideo = async (req, res, next) => {
  try {
    const s3Key = decodeURIComponent(req.params.id);
    const { title, description, contentType } = req.body;

    console.log("🔄 Updating video metadata:", s3Key);

    const {
      CopyObjectCommand,
      DeleteObjectCommand,
      HeadObjectCommand,
    } = require("@aws-sdk/client-s3");
    const s3Client = require("../config/aws");

    // Get current metadata
    const headCommand = new HeadObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: s3Key,
    });

    const currentObject = await s3Client.send(headCommand);
    const currentMetadata = currentObject.Metadata || {};

    // Merge with new metadata
    const newMetadata = {
      ...currentMetadata,
      title: title || currentMetadata.title,
      description: description || currentMetadata.description || "",
      contentType: contentType || currentMetadata.contentType || "movie",
    };

    // Copy object with new metadata
    const copyCommand = new CopyObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      CopySource: `${process.env.AWS_S3_BUCKET_NAME}/${s3Key}`,
      Key: s3Key,
      Metadata: newMetadata,
      MetadataDirective: "REPLACE",
      ContentType: currentObject.ContentType,
    });

    await s3Client.send(copyCommand);
    console.log("✅ Video metadata updated");

    res.status(200).json({
      success: true,
      message: "Video updated successfully",
      data: {
        s3Key,
        ...newMetadata,
      },
    });
  } catch (error) {
    console.error("❌ Update error:", error);
    next(error);
  }
};

// Add thumbnail to existing video
exports.updateThumbnail = async (req, res, next) => {
  try {
    const s3Key = decodeURIComponent(req.params.id);
    const thumbnailFile = req.file;

    if (!thumbnailFile) {
      return res.status(400).json({
        success: false,
        message: "Please upload a thumbnail file",
      });
    }

    const videoFileName = s3Key.split("/").pop();
    const videoTimestamp = videoFileName.split("-")[0];

    const thumbnailFileName = `${videoTimestamp}-thumbnail-${thumbnailFile.originalname}`;
    const thumbnailS3Key = `Thumbnails/${thumbnailFileName}`;

    const { Upload } = require("@aws-sdk/lib-storage");
    const s3Client = require("../config/aws");

    const thumbnailStream = fs.createReadStream(thumbnailFile.path);
    const thumbnailUpload = new Upload({
      client: s3Client,
      params: {
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: thumbnailS3Key,
        Body: thumbnailStream,
        ContentType: thumbnailFile.mimetype,
        Metadata: {
          "video-key": s3Key,
          "video-timestamp": videoTimestamp,
        },
      },
    });

    await thumbnailUpload.done();
    const thumbnailUrl = `https://${process.env.CLOUDFRONT_DOMAIN}/${thumbnailS3Key}`;

    fs.unlinkSync(thumbnailFile.path);

    res.status(200).json({
      success: true,
      message: "Thumbnail uploaded successfully",
      data: {
        videoKey: s3Key,
        thumbnail: thumbnailUrl,
        thumbnailKey: thumbnailS3Key,
      },
    });
  } catch (error) {
    console.error("❌ Thumbnail upload error:", error);

    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    next(error);
  }
};

// Delete video and its thumbnail
exports.deleteVideo = async (req, res, next) => {
  try {
    const s3Key = decodeURIComponent(req.params.id);
    console.log("🗑️ Deleting video:", s3Key);

    const videoFileName = s3Key.split("/").pop();
    const videoTimestamp = videoFileName.split("-")[0];

    await s3Service.deleteFile(s3Key);
    console.log("✅ Video deleted");

    const {
      S3Client,
      ListObjectsV2Command,
      DeleteObjectCommand,
    } = require("@aws-sdk/client-s3");
    const s3Client = require("../config/aws");

    const thumbnailCommand = new ListObjectsV2Command({
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Prefix: "Thumbnails/",
    });

    const thumbnailResponse = await s3Client.send(thumbnailCommand);
    const thumbnails = thumbnailResponse.Contents || [];

    const matchingThumb = thumbnails.find((thumb) => {
      const thumbName = thumb.Key.split("/").pop();
      return thumbName.startsWith(videoTimestamp + "-thumbnail");
    });

    if (matchingThumb) {
      const deleteThumbCommand = new DeleteObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: matchingThumb.Key,
      });
      await s3Client.send(deleteThumbCommand);
      console.log("✅ Thumbnail deleted:", matchingThumb.Key);
    }

    res.status(200).json({
      success: true,
      message: "Video and thumbnail deleted successfully",
    });
  } catch (error) {
    console.error("❌ Delete error:", error);
    next(error);
  }
};
