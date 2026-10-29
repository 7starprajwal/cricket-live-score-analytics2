
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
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
