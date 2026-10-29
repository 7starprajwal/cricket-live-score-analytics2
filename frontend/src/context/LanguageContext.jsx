import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { updatePreferences } from "../services/authService";

const LanguageContext = createContext(null);

const DEFAULT_LANGUAGE = "en";

const SUPPORTED_LANGUAGES = {
  en: "English",
  kn: "ಕನ್ನಡ",
  te: "తెలుగు",
};

export const LanguageProvider = ({ children }) => {
  const { user, isAuthenticated, setUser } = useAuth();

  const [language, setLanguage] = useState(DEFAULT_LANGUAGE);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setLanguage(DEFAULT_LANGUAGE);
      return;
    }

    setLanguage(
      user.preferences?.language || DEFAULT_LANGUAGE
    );
  }, [isAuthenticated, user]);

  const changeLanguage = async (newLanguage) => {
    if (!isAuthenticated) {
      return;
    }

    if (!SUPPORTED_LANGUAGES[newLanguage]) {
      return;
    }

    setLanguage(newLanguage);

    try {
      const response = await updatePreferences({
        language: newLanguage,
      });

      const updatedUser =
        response?.data?.user ||
        response?.data ||
        response?.user;

      if (updatedUser) {
        setUser(updatedUser);
      }
    } catch (error) {
      console.error("Language update failed:", error);
    }
  };

  const value = {
    language,
    changeLanguage,
    supportedLanguages: SUPPORTED_LANGUAGES,
    isCustomizable: isAuthenticated,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage must be used inside LanguageProvider"
    );
  }

  return context;
};

export default LanguageContext;