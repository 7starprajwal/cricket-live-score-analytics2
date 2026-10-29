const TOKEN_KEY = "cricket_access_token";
const USER_KEY = "cricket_user";
const THEME_KEY = "cricket_theme";
const LANGUAGE_KEY = "cricket_language";

export const getAccessToken = () => {
  return localStorage.getItem(TOKEN_KEY);
};

export const setAccessToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
};

export const removeAccessToken = () => {
  localStorage.removeItem(TOKEN_KEY);
};

export const getStoredUser = () => {
  const user = localStorage.getItem(USER_KEY);

  if (!user) {
    return null;
  }

  try {
    return JSON.parse(user);
  } catch {
    return null;
  }
};

export const setStoredUser = (user) => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const removeStoredUser = () => {
  localStorage.removeItem(USER_KEY);
};

export const getStoredTheme = () => {
  return localStorage.getItem(THEME_KEY) || "light";
};

export const setStoredTheme = (theme) => {
  localStorage.setItem(THEME_KEY, theme);
};

export const getStoredLanguage = () => {
  return localStorage.getItem(LANGUAGE_KEY) || "en";
};

export const setStoredLanguage = (language) => {
  localStorage.setItem(LANGUAGE_KEY, language);
};

export const clearStorage = () => {
  removeAccessToken();
  removeStoredUser();
};