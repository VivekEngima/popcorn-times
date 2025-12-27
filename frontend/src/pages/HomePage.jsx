import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import VideoGrid from "../components/VideoGrid";

import { videoService } from "../services/videoService";

export default function HomePage() {
  const [videos, setVideos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Update document title
    document.title = "PopcornTimes - Home";
    fetchVideos();
  }, []);

  const fetchVideos = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await videoService.getAllVideos();
      setVideos(data);
    } catch (err) {
      console.error("Error fetching videos:", err);
      setError("Failed to load videos");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Header />

      <main className="pt-24 px-8 pb-12">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2">Popular Videos</h1>
            <p className="text-gray-400">
              Watch your favorite content on PopcornTimes
            </p>
          </div>

          {error && (
            <div className="bg-red-900/50 border border-red-600 rounded p-4 mb-8">
              <p className="text-red-200">Error: {error}</p>
              <button
                onClick={fetchVideos}
                className="mt-2 px-4 py-2 bg-red-600 hover:bg-red-700 rounded text-sm"
              >
                Try Again
              </button>
            </div>
          )}

          <VideoGrid
            videos={videos}
            isLoading={isLoading}
            onUpdate={fetchVideos}
          />
        </div>
      </main>
    </div>
  );
}
