import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Play, Plus, Edit, Trash2 } from "lucide-react";
import Header from "../components/Header";
import { videoService } from "../services/videoService";

export default function SeriesDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [series, setSeries] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadSeries();
  }, [id]);

  const loadSeries = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Get all videos and find the series
      const allVideos = await videoService.getAllVideos();
      const seriesData = allVideos.find(
        (v) => v._id === decodeURIComponent(id)
      );

      if (!seriesData) {
        setError("Series not found");
        return;
      }

      document.title = `${seriesData.title} - PopcornTimes`;
      setSeries(seriesData);
    } catch (err) {
      console.error("Error loading series:", err);
      setError("Failed to load series");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayEpisode = (episode) => {
    const encodedId = encodeURIComponent(episode.s3Key);
    navigate(`/watch/${encodedId}?autoplay=true`);
  };

  const handleAddEpisode = () => {
    navigate("/upload", { state: { series } });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-netflix-black">
        <Header />
        <main className="pt-24 px-8">
          <div className="max-w-7xl mx-auto">
            <div className="animate-pulse">
              <div className="h-8 bg-netflix-gray rounded w-64 mb-8"></div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="h-96 bg-netflix-gray rounded"></div>
                <div className="md:col-span-2 space-y-4">
                  <div className="h-6 bg-netflix-gray rounded w-3/4"></div>
                  <div className="h-4 bg-netflix-gray rounded w-full"></div>
                  <div className="h-4 bg-netflix-gray rounded w-5/6"></div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !series) {
    return (
      <div className="min-h-screen bg-netflix-black">
        <Header />
        <main className="pt-24 px-8">
          <div className="max-w-7xl mx-auto text-center py-20">
            <p className="text-xl text-red-400 mb-4">
              {error || "Series not found"}
            </p>
            <button
              onClick={() => navigate("/")}
              className="px-6 py-2 bg-netflix-red rounded hover:bg-red-700 transition"
            >
              Go Home
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-netflix-black">
      <Header />

      <main className="pt-24 px-8 pb-12">
        <div className="max-w-7xl mx-auto">
          {/* Back Button */}
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 mb-6 hover:text-netflix-red transition"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Home</span>
          </button>

          {/* Series Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {/* Poster */}
            <div className="md:col-span-1">
              {series.thumbnail ? (
                <img
                  src={series.thumbnail}
                  alt={series.title}
                  className="w-full aspect-[9/16] object-cover rounded-lg shadow-2xl"
                />
              ) : (
                <div className="w-full aspect-[9/16] bg-netflix-gray rounded-lg flex items-center justify-center">
                  <Play className="w-20 h-20 text-gray-600" />
                </div>
              )}
            </div>

            {/* Details */}
            <div className="md:col-span-2">
              <h1 className="text-4xl font-bold mb-4">{series.title}</h1>

              <div className="flex items-center gap-4 mb-6">
                <span className="px-3 py-1 bg-netflix-red rounded text-sm font-semibold">
                  Web Series
                </span>
                <span className="text-gray-400">
                  {series.totalEpisodes} Episodes
                </span>
                <span className="text-gray-400">
                  {new Date(series.createdAt).getFullYear()}
                </span>
              </div>

              {series.description && (
                <p className="text-gray-300 mb-6 leading-relaxed">
                  {series.description}
                </p>
              )}

              {series.totalEpisodes < 10 && (
                <button
                  onClick={handleAddEpisode}
                  className="px-6 py-3 bg-netflix-red hover:bg-red-700 rounded font-semibold transition flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Add Episode ({series.totalEpisodes}/10)
                </button>
              )}
            </div>
          </div>

          {/* Episodes List */}
          <div>
            <h2 className="text-2xl font-bold mb-6">Episodes</h2>

            {series.episodes && series.episodes.length > 0 ? (
              <div className="space-y-4">
                {series.episodes.map((episode) => (
                  <div
                    key={episode._id}
                    className="bg-netflix-darkgray rounded-lg p-4 hover:bg-netflix-gray transition group cursor-pointer"
                    onClick={() => handlePlayEpisode(episode)}
                  >
                    <div className="flex items-center gap-4">
                      {/* Episode Number */}
                      <div className="flex-shrink-0 w-12 h-12 bg-netflix-red rounded flex items-center justify-center font-bold text-lg">
                        {episode.episodeNumber}
                      </div>

                      {/* Episode Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-lg mb-1">
                          {episode.episodeTitle || episode.title}
                        </h3>
                        {episode.description && (
                          <p className="text-sm text-gray-400 line-clamp-2">
                            {episode.description}
                          </p>
                        )}
                      </div>

                      {/* Play Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePlayEpisode(episode);
                        }}
                        className="flex-shrink-0 w-12 h-12 bg-black/50 hover:bg-netflix-red rounded-full flex items-center justify-center transition opacity-0 group-hover:opacity-100"
                      >
                        <Play className="w-6 h-6 ml-1" fill="white" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-netflix-darkgray rounded-lg">
                <p className="text-gray-400 mb-4">No episodes yet</p>
                <button
                  onClick={handleAddEpisode}
                  className="px-6 py-2 bg-netflix-red hover:bg-red-700 rounded font-semibold transition"
                >
                  Add First Episode
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
