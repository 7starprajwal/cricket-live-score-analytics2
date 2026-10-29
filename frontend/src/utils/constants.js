export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export const APP_NAME = "Cricket Analytics";

export const SUPPORTED_LANGUAGES = [
  {
    code: "en",
    name: "English",
  },
  {
    code: "kn",
    name: "ಕನ್ನಡ",
  },
  {
    code: "te",
    name: "తెలుగు",
  },
];

export const THEMES = {
  LIGHT: "light",
  DARK: "dark",
};

export const ACCENT_COLORS = [
  "blue",
  "green",
  "purple",
  "orange",
  "red",
];

export const MATCH_TYPES = {
  TEST: "test",
  ODI: "odi",
  T20: "t20",
};

export const USER_ROLES = {
  USER: "user",
  ADMIN: "admin",
};

export const ROUTES = {
  HOME: "/",
  LIVE: "/live",
  MATCHES: "/matches",
  PLAYERS: "/players",
  TEAMS: "/teams",
  SERIES: "/series",
  ANALYTICS: "/analytics",
  AI: "/ai",
  LOGIN: "/login",
  REGISTER: "/register",
  PROFILE: "/profile",
  FAVORITES: "/profile/favorites",
  NOTIFICATIONS: "/profile/notifications",
  SETTINGS: "/profile/settings",
  ADMIN: "/admin",
};