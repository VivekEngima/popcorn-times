import axios from "axios";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export const videoService = {
  getAllVideos: async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/videos`);
      return response.data.data || [];
    } catch (error) {
      console.error("Get videos error:", error);
      return [];
    }
  },

  getVideo: async (id) => {
    try {
      const encodedId = encodeURIComponent(id);
      const response = await axios.get(`${API_BASE_URL}/videos/${encodedId}`);
      return response.data.data;
    } catch (error) {
      console.error("Get video error:", error);
      throw error;
    }
  },

  uploadVideo: async (videoFile, thumbnailFile, metadata, onProgress) => {
    const formData = new FormData();
    formData.append("video", videoFile);

    if (thumbnailFile) {
      formData.append("thumbnail", thumbnailFile);
    }

    formData.append("title", metadata.title);
    formData.append("description", metadata.description || "");
    formData.append("contentType", metadata.contentType || "movie");

    if (metadata.contentType === "series") {
      formData.append("episodeNumber", metadata.episodeNumber || 1);
      formData.append("episodeTitle", metadata.episodeTitle || "");
      formData.append("seriesId", metadata.seriesId || `series-${Date.now()}`);
    }

    const response = await axios.post(
      `${API_BASE_URL}/videos/upload`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress?.(progress);
        },
      }
    );
    return response.data.data;
  },

  updateVideo: async (videoId, metadata) => {
    const encodedId = encodeURIComponent(videoId);
    const response = await axios.put(
      `${API_BASE_URL}/videos/${encodedId}`,
      metadata
    );
    return response.data.data;
  },

  updateThumbnail: async (videoId, thumbnailFile) => {
    const formData = new FormData();
    formData.append("thumbnail", thumbnailFile);

    const encodedId = encodeURIComponent(videoId);
    const response = await axios.put(
      `${API_BASE_URL}/videos/${encodedId}/thumbnail`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data.data;
  },

  deleteVideo: async (id) => {
    const encodedId = encodeURIComponent(id);
    const response = await axios.delete(`${API_BASE_URL}/videos/${encodedId}`);
    return response.data;
  },
};
