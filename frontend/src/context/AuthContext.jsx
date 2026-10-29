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
  getStoredUser,
  setStoredUser,
  removeStoredUser,
} from "../utils/storage";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getStoredUser());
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

  const loadUser = async () => {
    try {
      const token = getAccessToken();

      if (!token) {
        setLoading(false);
        return;
      }

      const data = await getCurrentUser();

      const currentUser =
        data?.data?.user ||
        data?.data ||
        data?.user ||
        null;

      if (currentUser) {
        setStoredUser(currentUser);
        setUser(currentUser);
      }
    } catch (error) {
      try {
        const refreshData = await refreshAccessToken();

        if (refreshData?.data?.accessToken) {
          setAccessToken(refreshData.data.accessToken);

          const data = await getCurrentUser();

          const currentUser =
            data?.data?.user ||
            data?.data ||
            data?.user ||
            null;

          if (currentUser) {
            setStoredUser(currentUser);
            setUser(currentUser);
          }
        }
      } catch {
        removeAccessToken();
        removeStoredUser();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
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