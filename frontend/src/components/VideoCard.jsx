import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Image as ImageIcon, Trash2, Edit, Tv, Film } from "lucide-react";
import AddThumbnailModal from "./AddThumbnailModal";
import DeleteConfirmModal from "./DeleteConfirmModal";
import EditVideoModal from "./EditVideoModal";

export default function VideoCard({ video, onUpdate }) {
  const navigate = useNavigate();
  const [showThumbnailModal, setShowThumbnailModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const handleClick = (e) => {
    if (e.target.closest(".action-btn")) return;

    if (video.contentType === "series") {
      navigate(`/series/${encodeURIComponent(video._id)}`);
    } else {
      const encodedId = encodeURIComponent(video._id);
      navigate(`/watch/${encodedId}?autoplay=true`);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "";
    const mb = (bytes / (1024 * 1024)).toFixed(0);
    const gb = (bytes / (1024 * 1024 * 1024)).toFixed(1);
    return bytes > 1024 * 1024 * 1024 ? `${gb} GB` : `${mb} MB`;
  };

  return (
    <>
      <div className="group cursor-pointer" onClick={handleClick}>
        {/* Vertical 9:16 aspect ratio container */}
        <div className="relative aspect-[9/16] bg-netflix-gray rounded-lg overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105">
          {video.thumbnail ? (
            <img
              src={video.thumbnail}
              alt={video.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-netflix-darkgray via-netflix-gray to-black">
              {video.contentType === "series" ? (
                <Tv className="w-16 h-16 text-gray-600 mb-2" />
              ) : (
                <Film className="w-16 h-16 text-gray-600 mb-2" />
              )}
              <span className="text-xs text-gray-500 px-2 text-center">
                No Thumbnail
              </span>
            </div>
          )}

          {/* Content Type Badge */}
          <div className="absolute top-2 left-2 z-10">
            <div className="px-2 py-1 bg-black/80 backdrop-blur-sm rounded text-xs font-medium flex items-center gap-1">
              {video.contentType === "series" ? (
                <>
                  <Tv className="w-3 h-3" />
                  Series
                </>
              ) : (
                <>
                  <Film className="w-3 h-3" />
                  Movie
                </>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="absolute top-2 right-2 flex gap-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
            {/* Edit Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowEditModal(true);
              }}
              className="action-btn p-2 bg-black/80 hover:bg-blue-600 rounded-full transition-all shadow-lg backdrop-blur-sm"
              title="Edit Details"
            >
              <Edit className="w-4 h-4" />
            </button>

            {/* Thumbnail Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowThumbnailModal(true);
              }}
              className="action-btn p-2 bg-black/80 hover:bg-netflix-red rounded-full transition-all shadow-lg backdrop-blur-sm"
              title={video.thumbnail ? "Change Thumbnail" : "Add Thumbnail"}
            >
              <ImageIcon className="w-4 h-4" />
            </button>

            {/* Delete Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowDeleteModal(true);
              }}
              className="action-btn p-2 bg-black/80 hover:bg-red-600 rounded-full transition-all shadow-lg backdrop-blur-sm"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* Info Badges */}
          <div className="absolute bottom-2 right-2 flex flex-col gap-1">
            {video.contentType === "series" && video.totalEpisodes > 0 && (
              <div className="bg-black/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-medium">
                {video.totalEpisodes} Episodes
              </div>
            )}
            {video.fileSize && video.contentType === "movie" && (
              <div className="bg-black/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-medium">
                {formatFileSize(video.fileSize)}
              </div>
            )}
          </div>
        </div>

        {/* Video info below thumbnail */}
        <div className="mt-2 px-1">
          <h3 className="font-semibold text-sm line-clamp-2 mb-1 leading-tight">
            {video.title}
          </h3>
          {video.description && (
            <p className="text-xs text-gray-500 line-clamp-1 mb-1">
              {video.description}
            </p>
          )}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>
              {new Date(video.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showEditModal && (
        <EditVideoModal
          video={video}
          onClose={() => setShowEditModal(false)}
          onSuccess={onUpdate}
        />
      )}

      {showThumbnailModal && (
        <AddThumbnailModal
          video={video}
          onClose={() => setShowThumbnailModal(false)}
          onSuccess={onUpdate}
        />
      )}

      {showDeleteModal && (
        <DeleteConfirmModal
          video={video}
          onClose={() => setShowDeleteModal(false)}
          onSuccess={onUpdate}
        />
      )}
    </>
  );
}
