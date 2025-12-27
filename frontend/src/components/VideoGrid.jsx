import React from "react";
import VideoCard from "./VideoCard";

export default function VideoGrid({ videos, isLoading, onUpdate }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {[...Array(12)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="bg-netflix-gray aspect-[9/16] rounded-lg mb-3"></div>
            <div className="h-4 bg-netflix-gray rounded w-3/4 mb-2"></div>
            <div className="h-3 bg-netflix-gray rounded w-1/2"></div>
          </div>
        ))}
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-xl text-gray-400">No videos available</p>
        <p className="text-sm text-gray-500 mt-2">
          Upload your first video to get started!
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      {videos.map((video) => (
        <VideoCard key={video._id} video={video} onUpdate={onUpdate} />
      ))}
    </div>
  );
}
