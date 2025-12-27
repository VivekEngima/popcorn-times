import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Upload, X, Image, Film, Tv, Trash2, CheckCircle } from "lucide-react";
import Header from "../components/Header";
import { videoService } from "../services/videoService";

export default function UploadPage() {
  const location = useLocation();
  const existingSeries = location.state?.series;

  const [contentType, setContentType] = useState(
    existingSeries ? "series" : "movie"
  );
  const [title, setTitle] = useState(existingSeries?.title || "");
  const [description, setDescription] = useState(
    existingSeries?.description || ""
  );
  const [seriesId, setSeriesId] = useState(existingSeries?._id || "");

  // For Movie
  const [movieFile, setMovieFile] = useState(null);
  const [movieThumbnail, setMovieThumbnail] = useState(null);
  const [movieThumbnailPreview, setMovieThumbnailPreview] = useState(null);

  // For Series - Multiple Episodes
  const [episodes, setEpisodes] = useState([
    {
      id: 1,
      episodeNumber: 1,
      episodeTitle: "",
      videoFile: null,
      status: "pending",
    },
  ]);
  const [seriesThumbnail, setSeriesThumbnail] = useState(null);
  const [seriesThumbnailPreview, setSeriesThumbnailPreview] = useState(null);

  const [isUploading, setIsUploading] = useState(false);
  const [currentUploadIndex, setCurrentUploadIndex] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    document.title = "PopcornTimes - Upload Video";
    if (!seriesId && contentType === "series") {
      setSeriesId(`series-${Date.now()}`);
    }
  }, []);

  const handleContentTypeChange = (type) => {
    if (isUploading) return;
    setContentType(type);

    if (type === "series" && !seriesId) {
      setSeriesId(`series-${Date.now()}`);
    }
  };

  // Movie Handlers
  const handleMovieFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setMovieFile(file);
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleMovieThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setMovieThumbnail(file);
      const reader = new FileReader();
      reader.onloadend = () => setMovieThumbnailPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  // Series Handlers
  const handleSeriesThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSeriesThumbnail(file);
      const reader = new FileReader();
      reader.onloadend = () => setSeriesThumbnailPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleEpisodeVideoChange = (episodeId, e) => {
    const file = e.target.files[0];
    if (file) {
      setEpisodes(
        episodes.map((ep) =>
          ep.id === episodeId ? { ...ep, videoFile: file } : ep
        )
      );
    }
  };

  const handleEpisodeTitleChange = (episodeId, value) => {
    setEpisodes(
      episodes.map((ep) =>
        ep.id === episodeId ? { ...ep, episodeTitle: value } : ep
      )
    );
  };

  const addEpisodeSlot = () => {
    if (episodes.length >= 10) {
      setError("Maximum 10 episodes allowed");
      return;
    }

    const nextEpisodeNumber = episodes.length + 1;
    setEpisodes([
      ...episodes,
      {
        id: Date.now(),
        episodeNumber: nextEpisodeNumber,
        episodeTitle: "",
        videoFile: null,
        status: "pending",
      },
    ]);
  };

  const removeEpisodeSlot = (episodeId) => {
    if (episodes.length === 1) return;

    const updatedEpisodes = episodes
      .filter((ep) => ep.id !== episodeId)
      .map((ep, index) => ({
        ...ep,
        episodeNumber: index + 1,
      }));

    setEpisodes(updatedEpisodes);
  };

  // Upload Movie
  const uploadMovie = async () => {
    if (!movieFile || !title) {
      setError("Please provide video file and title");
      return;
    }

    setError("");
    setIsUploading(true);
    setUploadProgress(0);

    try {
      await videoService.uploadVideo(
        movieFile,
        movieThumbnail,
        { title, description, contentType: "movie" },
        (progress) => setUploadProgress(progress)
      );

      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  // Upload Series - All Episodes
  const uploadSeries = async () => {
    const episodesToUpload = episodes.filter((ep) => ep.videoFile);

    if (episodesToUpload.length === 0) {
      setError("Please add at least one episode video");
      return;
    }

    if (!title) {
      setError("Please provide series title");
      return;
    }

    setError("");
    setIsUploading(true);
    setCurrentUploadIndex(0);

    try {
      for (let i = 0; i < episodesToUpload.length; i++) {
        const episode = episodesToUpload[i];
        setCurrentUploadIndex(i);
        setUploadProgress(0);

        // Update episode status
        setEpisodes((prev) =>
          prev.map((ep) =>
            ep.id === episode.id ? { ...ep, status: "uploading" } : ep
          )
        );

        const metadata = {
          title,
          description,
          contentType: "series",
          episodeNumber: episode.episodeNumber,
          episodeTitle:
            episode.episodeTitle || `Episode ${episode.episodeNumber}`,
          seriesId,
        };

        // Only upload thumbnail with first episode
        const thumbnailToUpload = i === 0 ? seriesThumbnail : null;

        await videoService.uploadVideo(
          episode.videoFile,
          thumbnailToUpload,
          metadata,
          (progress) => setUploadProgress(progress)
        );

        // Mark as completed
        setEpisodes((prev) =>
          prev.map((ep) =>
            ep.id === episode.id ? { ...ep, status: "completed" } : ep
          )
        );
      }

      // All episodes uploaded successfully
      setTimeout(() => navigate("/"), 1000);
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed");

      // Mark current episode as failed
      setEpisodes((prev) =>
        prev.map((ep, idx) =>
          idx === currentUploadIndex ? { ...ep, status: "failed" } : ep
        )
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (contentType === "movie") {
      await uploadMovie();
    } else {
      await uploadSeries();
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  return (
    <div className="min-h-screen bg-netflix-black">
      <Header />

      <main className="pt-24 px-8 pb-12">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-3xl font-bold mb-6">
            {existingSeries
              ? `Add Episodes to ${existingSeries.title}`
              : "Upload Content"}
          </h1>

          {error && (
            <div className="bg-red-900/50 border border-red-600 text-red-200 p-3 rounded mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Content Type Selection */}
            {!existingSeries && (
              <div>
                <label className="block text-sm font-medium mb-3">
                  Content Type *
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => handleContentTypeChange("movie")}
                    disabled={isUploading}
                    className={`p-4 rounded-lg border-2 transition ${
                      contentType === "movie"
                        ? "border-netflix-red bg-netflix-red/20"
                        : "border-gray-600 hover:border-gray-500"
                    } ${isUploading ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <Film className="w-8 h-8 mx-auto mb-2" />
                    <div className="font-semibold">Movie</div>
                    <div className="text-xs text-gray-400 mt-1">
                      Single video upload
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleContentTypeChange("series")}
                    disabled={isUploading}
                    className={`p-4 rounded-lg border-2 transition ${
                      contentType === "series"
                        ? "border-netflix-red bg-netflix-red/20"
                        : "border-gray-600 hover:border-gray-500"
                    } ${isUploading ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <Tv className="w-8 h-8 mx-auto mb-2" />
                    <div className="font-semibold">Web Series</div>
                    <div className="text-xs text-gray-400 mt-1">
                      Upload all episodes at once (Max 10)
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* MOVIE UPLOAD */}
            {contentType === "movie" && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Video Upload */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Video File *
                    </label>
                    {!movieFile ? (
                      <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:border-netflix-red transition">
                        <Upload className="w-10 h-10 text-gray-400 mb-2" />
                        <span className="text-gray-400 text-sm">
                          Select Video
                        </span>
                        <span className="text-xs text-gray-500 mt-1">
                          MP4, MKV, AVI
                        </span>
                        <input
                          type="file"
                          accept="video/*"
                          onChange={handleMovieFileChange}
                          disabled={isUploading}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="bg-netflix-gray p-3 rounded-lg">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {movieFile.name}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {formatFileSize(movieFile.size)}
                            </p>
                          </div>
                          {!isUploading && (
                            <button
                              type="button"
                              onClick={() => setMovieFile(null)}
                              className="p-1.5 hover:bg-red-900 rounded transition ml-2"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Thumbnail Upload */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Thumbnail (Optional)
                    </label>
                    {!movieThumbnailPreview ? (
                      <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:border-netflix-red transition">
                        <Image className="w-10 h-10 text-gray-400 mb-2" />
                        <span className="text-gray-400 text-sm">
                          Select Thumbnail
                        </span>
                        <span className="text-xs text-gray-500 mt-1">
                          1080x1920 (9:16)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleMovieThumbnailChange}
                          disabled={isUploading}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="relative h-40 rounded-lg overflow-hidden bg-black">
                        <img
                          src={movieThumbnailPreview}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                        {!isUploading && (
                          <button
                            type="button"
                            onClick={() => {
                              setMovieThumbnail(null);
                              setMovieThumbnailPreview(null);
                            }}
                            className="absolute top-2 right-2 p-1.5 bg-red-900 hover:bg-red-800 rounded-full transition"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Movie Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    disabled={isUploading}
                    placeholder="Enter movie title"
                    className="w-full px-4 py-2.5 bg-netflix-gray text-white rounded focus:outline-none focus:ring-2 focus:ring-netflix-red disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={isUploading}
                    placeholder="Enter movie description"
                    rows={3}
                    className="w-full px-4 py-2.5 bg-netflix-gray text-white rounded focus:outline-none focus:ring-2 focus:ring-netflix-red disabled:opacity-50 resize-none"
                  />
                </div>
              </>
            )}

            {/* SERIES UPLOAD */}
            {contentType === "series" && (
              <>
                {/* Series Info */}
                <div className="bg-netflix-darkgray p-4 rounded-lg space-y-4">
                  <h3 className="font-semibold text-lg">Series Information</h3>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Series Title *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                      disabled={isUploading || existingSeries}
                      placeholder="Enter series name"
                      className="w-full px-4 py-2.5 bg-netflix-gray text-white rounded focus:outline-none focus:ring-2 focus:ring-netflix-red disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Series Description
                    </label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      disabled={isUploading || existingSeries}
                      placeholder="Enter series description"
                      rows={2}
                      className="w-full px-4 py-2.5 bg-netflix-gray text-white rounded focus:outline-none focus:ring-2 focus:ring-netflix-red disabled:opacity-50 resize-none"
                    />
                  </div>

                  {/* Series Thumbnail */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Series Poster
                    </label>
                    {!seriesThumbnailPreview ? (
                      <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:border-netflix-red transition">
                        <Image className="w-8 h-8 text-gray-400 mb-2" />
                        <span className="text-gray-400 text-sm">
                          Select Series Poster
                        </span>
                        <span className="text-xs text-gray-500">
                          1080x1920 (9:16)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleSeriesThumbnailChange}
                          disabled={isUploading}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="relative h-32 rounded-lg overflow-hidden bg-black max-w-xs">
                        <img
                          src={seriesThumbnailPreview}
                          alt="Series poster"
                          className="w-full h-full object-cover"
                        />
                        {!isUploading && (
                          <button
                            type="button"
                            onClick={() => {
                              setSeriesThumbnail(null);
                              setSeriesThumbnailPreview(null);
                            }}
                            className="absolute top-2 right-2 p-1.5 bg-red-900 hover:bg-red-800 rounded-full transition"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Episodes Section */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-lg">
                      Episodes ({episodes.length}/10)
                    </h3>
                    {episodes.length < 10 && !isUploading && (
                      <button
                        type="button"
                        onClick={addEpisodeSlot}
                        className="px-4 py-2 bg-netflix-red hover:bg-red-700 rounded text-sm font-semibold transition flex items-center gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        Add Episode
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    {episodes.map((episode, index) => (
                      <div
                        key={episode.id}
                        className="bg-netflix-darkgray p-4 rounded-lg"
                      >
                        <div className="flex items-start gap-4">
                          {/* Episode Number Badge */}
                          <div className="flex-shrink-0 w-12 h-12 bg-netflix-red rounded-full flex items-center justify-center font-bold">
                            {episode.episodeNumber}
                          </div>

                          {/* Episode Details */}
                          <div className="flex-1 space-y-3">
                            {/* Episode Title */}
                            <input
                              type="text"
                              value={episode.episodeTitle}
                              onChange={(e) =>
                                handleEpisodeTitleChange(
                                  episode.id,
                                  e.target.value
                                )
                              }
                              disabled={isUploading}
                              placeholder={`Episode ${episode.episodeNumber} Title (Optional)`}
                              className="w-full px-3 py-2 bg-netflix-gray text-white rounded focus:outline-none focus:ring-2 focus:ring-netflix-red disabled:opacity-50 text-sm"
                            />

                            {/* Video File */}
                            {!episode.videoFile ? (
                              <label className="flex items-center justify-center w-full h-20 border-2 border-dashed border-gray-600 rounded cursor-pointer hover:border-netflix-red transition">
                                <Upload className="w-6 h-6 text-gray-400 mr-2" />
                                <span className="text-gray-400 text-sm">
                                  Select Episode Video
                                </span>
                                <input
                                  type="file"
                                  accept="video/*"
                                  onChange={(e) =>
                                    handleEpisodeVideoChange(episode.id, e)
                                  }
                                  disabled={isUploading}
                                  className="hidden"
                                />
                              </label>
                            ) : (
                              <div className="bg-netflix-gray p-2 rounded flex items-center justify-between">
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm truncate">
                                    {episode.videoFile.name}
                                  </p>
                                  <p className="text-xs text-gray-400">
                                    {formatFileSize(episode.videoFile.size)}
                                  </p>
                                </div>

                                {/* Status Indicator */}
                                {isUploading && (
                                  <div className="ml-2">
                                    {episode.status === "uploading" &&
                                      index === currentUploadIndex && (
                                        <div className="text-xs text-yellow-400">
                                          Uploading... {uploadProgress}%
                                        </div>
                                      )}
                                    {episode.status === "completed" && (
                                      <CheckCircle className="w-5 h-5 text-green-500" />
                                    )}
                                    {episode.status === "pending" &&
                                      index > currentUploadIndex && (
                                        <div className="text-xs text-gray-500">
                                          Pending...
                                        </div>
                                      )}
                                  </div>
                                )}

                                {!isUploading && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEpisodes(
                                        episodes.map((ep) =>
                                          ep.id === episode.id
                                            ? { ...ep, videoFile: null }
                                            : ep
                                        )
                                      );
                                    }}
                                    className="p-1 hover:bg-red-900 rounded transition ml-2"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Remove Episode Button */}
                          {episodes.length > 1 && !isUploading && (
                            <button
                              type="button"
                              onClick={() => removeEpisodeSlot(episode.id)}
                              className="flex-shrink-0 p-2 hover:bg-red-900 rounded transition"
                              title="Remove Episode"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Upload Progress for Movie */}
            {isUploading && contentType === "movie" && (
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Uploading...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-netflix-red h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Upload Progress for Series */}
            {isUploading && contentType === "series" && (
              <div className="bg-netflix-darkgray p-4 rounded-lg">
                <div className="flex justify-between text-sm mb-2">
                  <span>
                    Uploading Episode {currentUploadIndex + 1} of{" "}
                    {episodes.filter((ep) => ep.videoFile).length}
                  </span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-netflix-red h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  Please wait while all episodes are uploaded...
                </p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={
                  isUploading ||
                  !title ||
                  (contentType === "movie" && !movieFile) ||
                  (contentType === "series" &&
                    !episodes.some((ep) => ep.videoFile))
                }
                className="flex-1 px-6 py-3 bg-netflix-red text-white rounded font-semibold hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isUploading ? (
                  contentType === "movie" ? (
                    "Uploading Movie..."
                  ) : (
                    `Uploading Episode ${currentUploadIndex + 1}...`
                  )
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    {contentType === "movie"
                      ? "Upload Movie"
                      : `Upload ${
                          episodes.filter((ep) => ep.videoFile).length
                        } Episodes`}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => navigate("/")}
                disabled={isUploading}
                className="px-6 py-3 bg-gray-600 text-white rounded font-semibold hover:bg-gray-700 transition disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
