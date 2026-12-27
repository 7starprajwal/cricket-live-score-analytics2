import { createContext, useContext, useEffect, useState } from "react";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  refreshAccessToken,
} from "../services/authService";
import {
  getAccessToken,
  setAccessToken,
  removeAccessToken,
  setStoredUser,
  removeStoredUser,
} from "../utils/storage";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = Boolean(user);

  const login = async (credentials) => {
    const data = await loginUser(credentials);

    if (data?.data?.accessToken) {
      setAccessToken(data.data.accessToken);
    }

    const loggedInUser =
      data?.data?.user ||
      data?.user ||
      null;

    if (loggedInUser) {
      setStoredUser(loggedInUser);
      setUser(loggedInUser);
    }

    return data;
  };

  const register = async (userData) => {
    const data = await registerUser(userData);

    if (data?.data?.accessToken) {
      setAccessToken(data.data.accessToken);
    }

    const registeredUser =
      data?.data?.user ||
      data?.user ||
      null;

    if (registeredUser) {
      setStoredUser(registeredUser);
      setUser(registeredUser);
    }

    return data;
  };

  const logout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      removeAccessToken();
      removeStoredUser();
      setUser(null);
    }
  };

  useEffect(() => {
    let active = true;
    let token = getAccessToken();
    const current = () => active && getAccessToken() === token;

    async function restore() {
      try {
        if (!token) {
          removeStoredUser();
          return;
        }
        let result;
        let replacement;
        try {
          result = await getCurrentUser();
        } catch (error) {
          if (!current() || error.response?.status !== 401) throw error;
          const refreshed = await refreshAccessToken();
          replacement = refreshed?.data?.accessToken;
          if (!current()) return;
          if (!replacement) throw new Error("Refresh failed");
          token = replacement;
          setAccessToken(replacement);
          result = await getCurrentUser();
        }
        if (!active || getAccessToken() !== (replacement || token)) return;
        const account = result?.data?.user;
        if (!account?.id && !account?._id) throw new Error("Account missing");
        setStoredUser(account);
        setUser(account);
      } catch {
        if (active && getAccessToken() === token) {
          removeAccessToken();
          removeStoredUser();
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    function onStorage(event) {
      if (event.key === null || event.key === "cricket_access_token") {
        if (!getAccessToken()) setUser(null);
        else if (getAccessToken() !== token) window.location.reload();
      }
    }
    window.addEventListener("storage", onStorage);
    restore();
    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    setUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};

export default AuthContext;