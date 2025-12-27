import React, { useState } from "react";
import { X, Save } from "lucide-react";
import { videoService } from "../services/videoService";

export default function EditVideoModal({ video, onClose, onSuccess }) {
  const [title, setTitle] = useState(video.title || "");
  const [description, setDescription] = useState(video.description || "");
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      setError("Title is required");
      return;
    }

    setError("");
    setIsUpdating(true);

    try {
      await videoService.updateVideo(video._id, {
        title: title.trim(),
        description: description.trim(),
        contentType: video.contentType,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Update failed");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-[9999] p-4"
      onClick={(e) => e.target === e.currentTarget && !isUpdating && onClose()}
    >
      <div className="bg-netflix-darkgray rounded-lg w-full max-w-md shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h3 className="text-lg font-bold">
            Edit {video.contentType === "series" ? "Series" : "Movie"}
          </h3>
          <button
            onClick={onClose}
            disabled={isUpdating}
            className="p-1 hover:bg-netflix-gray rounded transition disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          {error && (
            <div className="bg-red-900/50 border border-red-600 text-red-200 p-2 rounded mb-3 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                disabled={isUpdating}
                placeholder="Enter title"
                className="w-full px-3 py-2 bg-netflix-gray text-white rounded focus:outline-none focus:ring-2 focus:ring-netflix-red disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isUpdating}
                placeholder="Enter description"
                rows={4}
                className="w-full px-3 py-2 bg-netflix-gray text-white rounded focus:outline-none focus:ring-2 focus:ring-netflix-red disabled:opacity-50 resize-none"
              />
            </div>

            {/* Buttons */}
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={isUpdating || !title.trim()}
                className="flex-1 px-4 py-2 bg-netflix-red text-white rounded font-semibold hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
              >
                {isUpdating ? (
                  "Saving..."
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={isUpdating}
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
