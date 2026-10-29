import api from "./api";

export const getAdminUsers = async (params = {}) => {
  const response = await api.get("/admin/users", {
    params,
  });

  return response.data;
};

export const getAdminMatches = async (params = {}) => {
  const response = await api.get("/admin/matches", {
    params,
  });

  return response.data;
};

export const getAdminAnalytics = async () => {
  const response = await api.get("/admin/analytics");
  return response.data;
};

export const getAdminDashboard = async () => {
  const response = await api.get("/admin/dashboard");
  return response.data;
};

export default {
  getAdminUsers,
  getAdminMatches,
  getAdminAnalytics,
  getAdminDashboard,
};