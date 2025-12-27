import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import VideoPlayer from "../components/VideoPlayer";
import { videoService } from "../services/videoService";

export default function PlayerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const autoplay = searchParams.get("autoplay") === "true";

  const [video, setVideo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadVideo();
  }, [id]);

  const loadVideo = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const decodedId = decodeURIComponent(id);
      console.log("Loading video:", decodedId);

      const videoData = await videoService.getVideo(decodedId);
      console.log("Video data loaded:", videoData);

      // Update page title with video name
      document.title = `${videoData.title} - PopcornTimes`;

      setVideo(videoData);
    } catch (err) {
      console.error("Error loading video:", err);
      setError("Failed to load video");
      document.title = "Video Not Found - PopcornTimes";
    } finally {
      setIsLoading(false);
    }
  };

  // Testing

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-netflix-red mx-auto mb-4"></div>
          <p className="text-white">Loading video...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <p className="text-xl text-red-500 mb-4">{error}</p>
          <button onClick={() => navigate("/")} className="btn-primary">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <p className="text-xl text-white mb-4">Video not found</p>
          <button onClick={() => navigate("/")} className="btn-primary">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Back Button */}
      <button
        onClick={() => navigate("/")}
        className="fixed top-4 left-4 z-50 w-12 h-12 rounded-full bg-black/70 backdrop-blur flex items-center justify-center hover:bg-black/90 transition"
      >
        <ArrowLeft className="w-6 h-6 text-white" />
      </button>

      {/* Video Player */}
      <div className="w-full h-screen">
        <VideoPlayer
          videoUrl={video.cloudfrontUrl || video.s3Url}
          videoTitle={video.title}
          autoplay={autoplay}
        />
      </div>

      {/* Video Info Below Player */}
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-3xl font-bold mb-3">{video.title}</h1>

            <div className="flex items-center gap-4 text-sm text-gray-400 mb-4">
              <span>{video.views || 0} views</span>
              <span>•</span>
              <span>
                {new Date(video.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
              {video.fileSize && (
                <>
                  <span>•</span>
                  <span>
                    {(video.fileSize / (1024 * 1024 * 1024)).toFixed(2)} GB
                  </span>
                </>
              )}
            </div>

            {video.description && (
              <div className="bg-netflix-gray rounded-lg p-4">
                <p className="text-gray-300 whitespace-pre-wrap">
                  {video.description}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
