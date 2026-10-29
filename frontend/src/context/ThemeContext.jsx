import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { updatePreferences } from "../services/authService";

const ThemeContext = createContext(null);

const DEFAULT_THEME = "light";
const DEFAULT_ACCENT = "blue";

export const ThemeProvider = ({ children }) => {
  const { user, isAuthenticated, setUser } = useAuth();

  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [accentColor, setAccentColor] = useState(DEFAULT_ACCENT);

  // Guests always use light theme.
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setTheme(DEFAULT_THEME);
      setAccentColor(DEFAULT_ACCENT);
      return;
    }

    const userTheme = user.preferences?.theme || DEFAULT_THEME;
    const userAccent =
      user.preferences?.accentColor || DEFAULT_ACCENT;

    setTheme(userTheme);
    setAccentColor(userAccent);
  }, [isAuthenticated, user]);

  // Apply theme to the application.
  useEffect(() => {
    const root = document.documentElement;

    if (!isAuthenticated) {
      root.classList.remove("dark");
      root.dataset.theme = "light";
      root.dataset.accent = "blue";
      return;
    }

    root.dataset.theme = theme;
    root.dataset.accent = accentColor;

    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme, accentColor, isAuthenticated]);

  const changeTheme = async (newTheme) => {
    if (!isAuthenticated) {
      return;
    }

    const validTheme =
      newTheme === "dark" ? "dark" : "light";

    setTheme(validTheme);

    try {
      const response = await updatePreferences({
        theme: validTheme,
      });

      const updatedUser =
        response?.data?.user ||
        response?.data ||
        response?.user;

      if (updatedUser) {
        setUser(updatedUser);
      }
    } catch (error) {
      console.error("Theme update failed:", error);
    }
  };

  const changeAccentColor = async (newColor) => {
    if (!isAuthenticated) {
      return;
    }

    setAccentColor(newColor);

    try {
      const response = await updatePreferences({
        accentColor: newColor,
      });

      const updatedUser =
        response?.data?.user ||
        response?.data ||
        response?.user;

      if (updatedUser) {
        setUser(updatedUser);
      }
    } catch (error) {
      console.error("Accent color update failed:", error);
    }
  };

  const value = {
    theme,
    accentColor,
    isCustomizable: isAuthenticated,
    changeTheme,
    changeAccentColor,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useTheme must be used inside ThemeProvider"
    );
  }

  return context;
};

export default ThemeContext;