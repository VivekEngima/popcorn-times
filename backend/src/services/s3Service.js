const {
  PutObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  HeadObjectCommand,
} = require("@aws-sdk/client-s3");
const { Upload } = require("@aws-sdk/lib-storage");
const s3Client = require("../config/aws");
const fs = require("fs");
const path = require("path");

class S3Service {
  // Upload file to S3
  async uploadFile(filePath, key, contentType) {
    try {
      const fileStream = fs.createReadStream(filePath);

      const upload = new Upload({
        client: s3Client,
        params: {
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Key: key,
          Body: fileStream,
          ContentType: contentType,
        },
      });

      upload.on("httpUploadProgress", (progress) => {
        console.log(
          `Upload progress: ${Math.round(
            (progress.loaded / progress.total) * 100
          )}%`
        );
      });

      await upload.done();

      return {
        s3Url: `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`,
        cloudfrontUrl: `https://${process.env.CLOUDFRONT_DOMAIN}/${key}`,
        s3Key: key,
      };
    } catch (error) {
      console.error("S3 Upload Error:", error);
      throw new Error("Failed to upload to S3");
    }
  }

  // List all videos from S3
  async listAllVideos() {
    try {
      const command = new ListObjectsV2Command({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Prefix: "Videos/",
      });

      const response = await s3Client.send(command);

      if (!response.Contents || response.Contents.length === 0) {
        return [];
      }

      // Get thumbnails
      const thumbnailCommand = new ListObjectsV2Command({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Prefix: "Thumbnails/",
      });

      const thumbnailResponse = await s3Client.send(thumbnailCommand);
      const thumbnails = thumbnailResponse.Contents || [];

      const thumbnailMetadataMap = {};
      for (const thumb of thumbnails) {
        try {
          const headCommand = new HeadObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME,
            Key: thumb.Key,
          });

          const headResponse = await s3Client.send(headCommand);
          const metadata = headResponse.Metadata || {};

          if (metadata["video-key"]) {
            thumbnailMetadataMap[metadata["video-key"]] = {
              url: `https://${process.env.CLOUDFRONT_DOMAIN}/${thumb.Key}`,
              key: thumb.Key,
            };
          }

          if (metadata["video-timestamp"]) {
            thumbnailMetadataMap[metadata["video-timestamp"]] = {
              url: `https://${process.env.CLOUDFRONT_DOMAIN}/${thumb.Key}`,
              key: thumb.Key,
            };
          }
        } catch (err) {
          console.log("Could not get thumbnail metadata");
        }
      }

      // Process videos and group series
      const videosMap = new Map();
      const moviesArray = [];

      for (const item of response.Contents) {
        const fileName = item.Key.split("/").pop();
        if (!fileName || !this.isVideoFile(fileName)) continue;

        const headCommand = new HeadObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Key: item.Key,
        });

        let metadata = {};
        try {
          const headResponse = await s3Client.send(headCommand);
          metadata = headResponse.Metadata || {};
        } catch (err) {
          console.log("Could not get metadata for:", item.Key);
        }

        const videoTimestamp = fileName.split("-")[0];
        let thumbnailUrl =
          thumbnailMetadataMap[item.Key]?.url ||
          thumbnailMetadataMap[videoTimestamp]?.url;

        if (!thumbnailUrl) {
          const matchingThumb = thumbnails.find((thumb) => {
            const thumbName = thumb.Key.split("/").pop();
            return thumbName.startsWith(videoTimestamp + "-thumbnail");
          });
          if (matchingThumb) {
            thumbnailUrl = `https://${process.env.CLOUDFRONT_DOMAIN}/${matchingThumb.Key}`;
          }
        }

        const contentType =
          metadata.contenttype || metadata.contentType || "movie";
        const seriesId = metadata.seriesid || metadata.seriesId;
        const episodeNumber = parseInt(
          metadata.episodenumber || metadata.episodeNumber || 0
        );
        const episodeTitle =
          metadata.episodetitle || metadata.episodeTitle || "";

        const videoData = {
          _id: item.Key,
          title:
            metadata.title ||
            fileName.replace(/\.[^/.]+$/, "").replace(/^\d+-/, ""),
          description: metadata.description || "",
          contentType: contentType,
          s3Key: item.Key,
          s3Url: `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${item.Key}`,
          cloudfrontUrl: `https://${process.env.CLOUDFRONT_DOMAIN}/${item.Key}`,
          thumbnail: thumbnailUrl,
          fileSize: item.Size,
          mimeType: this.getMimeType(fileName),
          views: 0,
          createdAt: item.LastModified,
          episodeNumber: episodeNumber,
          episodeTitle: episodeTitle,
        };

        if (contentType === "series" && seriesId) {
          if (!videosMap.has(seriesId)) {
            videosMap.set(seriesId, {
              _id: seriesId,
              title:
                metadata.title ||
                fileName.replace(/\.[^/.]+$/, "").replace(/^\d+-/, ""),
              description: metadata.description || "",
              contentType: "series",
              thumbnail: thumbnailUrl,
              episodes: [],
              totalEpisodes: 0,
              createdAt: item.LastModified,
            });
          }

          const series = videosMap.get(seriesId);
          series.episodes.push(videoData);
          series.totalEpisodes = series.episodes.length;
          series.episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
        } else {
          moviesArray.push(videoData);
        }
      }

      const allVideos = [...moviesArray, ...Array.from(videosMap.values())];
      console.log("✅ Videos processed:", allVideos.length);
      return allVideos;
    } catch (error) {
      console.error("❌ S3 List Error:", error);
      throw new Error("Failed to list videos from S3");
    }
  }

  // Get single video info from S3
  async getVideoInfo(s3Key) {
    try {
      const command = new HeadObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: s3Key,
      });

      const response = await s3Client.send(command);
      const fileName = s3Key.split("/").pop();
      const metadata = response.Metadata || {};
      const videoTimestamp = fileName.split("-")[0];

      // Get matching thumbnail
      const thumbnailCommand = new ListObjectsV2Command({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Prefix: "Thumbnails/",
      });

      const thumbnailResponse = await s3Client.send(thumbnailCommand);
      const thumbnails = thumbnailResponse.Contents || [];

      let thumbnailUrl = null;

      // Find matching thumbnail by timestamp
      const matchingThumb = thumbnails.find((thumb) => {
        const thumbName = thumb.Key.split("/").pop();
        return thumbName.startsWith(videoTimestamp + "-thumbnail");
      });

      if (matchingThumb) {
        thumbnailUrl = `https://${process.env.CLOUDFRONT_DOMAIN}/${matchingThumb.Key}`;
      }

      return {
        _id: s3Key,
        title: metadata.title || fileName.replace(/\.[^/.]+$/, ""),
        description: metadata.description || "",
        s3Key: s3Key,
        s3Url: `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${s3Key}`,
        cloudfrontUrl: `https://${process.env.CLOUDFRONT_DOMAIN}/${s3Key}`,
        thumbnail: thumbnailUrl,
        fileSize: response.ContentLength,
        mimeType: response.ContentType,
        views: 0,
        createdAt: response.LastModified,
      };
    } catch (error) {
      console.error("S3 Get Video Info Error:", error);
      throw new Error("Video not found in S3");
    }
  }

  // Delete file from S3
  async deleteFile(key) {
    try {
      const command = new DeleteObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: key,
      });
      await s3Client.send(command);
      return true;
    } catch (error) {
      console.error("S3 Delete Error:", error);
      throw new Error("Failed to delete from S3");
    }
  }

  // Helper: Check if file is a video
  isVideoFile(fileName) {
    const videoExtensions = [
      ".mp4",
      ".mkv",
      ".avi",
      ".mov",
      ".wmv",
      ".flv",
      ".webm",
      ".m4v",
    ];
    const ext = path.extname(fileName).toLowerCase();
    return videoExtensions.includes(ext);
  }

  // Helper: Get MIME type
  getMimeType(fileName) {
    const ext = path.extname(fileName).toLowerCase();
    const mimeTypes = {
      ".mp4": "video/mp4",
      ".mkv": "video/x-matroska",
      ".avi": "video/x-msvideo",
      ".mov": "video/quicktime",
      ".wmv": "video/x-ms-wmv",
      ".flv": "video/x-flv",
      ".webm": "video/webm",
      ".m4v": "video/mp4",
    };
    return mimeTypes[ext] || "video/mp4";
  }

  // Generate CloudFront URL
  generateCloudfrontUrl(key) {
    return `https://${process.env.CLOUDFRONT_DOMAIN}/${key}`;
  }
}

module.exports = new S3Service();
