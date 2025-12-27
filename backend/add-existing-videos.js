require('dotenv').config();
const mongoose = require('mongoose');
const Video = require('./src/models/Video');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Error:', err));

// Add your existing S3 videos here
const existingVideos = [
  {
    title: "Sample Video 1",
    description: "Description for video 1",
    s3Key: "videos/1735332923456-sample.mp4",  // Your S3 key
    s3Url: "https://video-streaming-bhavnagar-26-12-2025.s3.ap-south-1.amazonaws.com/videos/1735332923456-sample.mp4",
    cloudfrontUrl: "https://d2hina034h46ei.cloudfront.net/videos/1735332923456-sample.mp4",
    fileSize: 52428800,  // 50MB in bytes
    mimeType: "video/mp4",
    duration: 120,  // 2 minutes in seconds
    status: "ready"
  },
  // Add more videos here...
];

async function addVideos() {
  try {
    for (const videoData of existingVideos) {
      const video = await Video.create(videoData);
      console.log(`✅ Added: ${video.title}`);
    }
    
    console.log('\n✅ All videos added successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

addVideos();
