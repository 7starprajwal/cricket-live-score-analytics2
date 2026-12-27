
import axios from "axios";
import { getAccessToken } from "../utils/storage";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// Only attach credentials to account endpoints on this API.
api.interceptors.request.use((config) => {
  if (config.baseURL === api.defaults.baseURL &&
      /^\/(?:auth\/(?:me|preferences)|user\/favorites)$/.test(config.url)) {
    const token = getAccessToken();
    if (token) config.headers.set("Authorization", "Bearer " + token);
  }
  return config;
});

// Handle API responses and errors consistently.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Something went wrong";

    console.error("API Error:", message);

    // Provide a more useful error when the backend is unreachable.
    if (!error.response) {
      console.error(
        "Cannot reach the backend. Check that the server is running at:",
        api.defaults.baseURL
      );
    }

    return Promise.reject(error);
  }
);

export default api;
