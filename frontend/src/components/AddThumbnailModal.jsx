import React, { useState } from "react";
import { X, Image as ImageIcon } from "lucide-react";
import { videoService } from "../services/videoService";

export default function AddThumbnailModal({ video, onClose, onSuccess }) {
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  const handleThumbnailChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setThumbnailFile(selectedFile);

      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!thumbnailFile) {
      setError("Please select a thumbnail");
      return;
    }

    setError("");
    setIsUploading(true);

    try {
      await videoService.updateThumbnail(video._id, thumbnailFile);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const handleBackgroundClick = (e) => {
    if (e.target === e.currentTarget && !isUploading) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-[9999] p-4"
      onClick={handleBackgroundClick}
    >
      <div className="bg-netflix-darkgray rounded-lg w-full max-w-sm shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h3 className="text-lg font-bold">
            {video.thumbnail ? "Change" : "Add"} Thumbnail
          </h3>
          <button
            onClick={onClose}
            disabled={isUploading}
            className="p-1 hover:bg-netflix-gray rounded transition disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          <p className="text-gray-400 mb-3 text-sm line-clamp-1">
            {video.title}
          </p>

          {error && (
            <div className="bg-red-900/50 border border-red-600 text-red-200 p-2 rounded mb-3 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!thumbnailPreview ? (
              <label className="block">
                <div className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:border-netflix-red transition bg-netflix-gray/30">
                  <ImageIcon className="w-12 h-12 text-gray-400 mb-2" />
                  <span className="text-gray-300 text-sm mb-1">
                    Select Thumbnail
                  </span>
                  <span className="text-xs text-gray-500 text-center px-2">
                    1080x1920 (9:16)
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailChange}
                  disabled={isUploading}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="relative h-64 rounded-lg overflow-hidden bg-black">
                <img
                  src={thumbnailPreview}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
                {!isUploading && (
                  <button
                    type="button"
                    onClick={() => {
                      setThumbnailFile(null);
                      setThumbnailPreview(null);
                    }}
                    className="absolute top-2 right-2 p-1.5 bg-red-900 hover:bg-red-800 rounded-full transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={!thumbnailFile || isUploading}
                className="flex-1 px-4 py-2 bg-netflix-red text-white rounded font-semibold hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {isUploading ? "Uploading..." : "Upload"}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={isUploading}
                className="px-4 py-2 bg-gray-600 text-white rounded font-semibold hover:bg-gray-700 transition disabled:opacity-50 text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
