import api from "./api";

export const getPlayerProfile = async (providerId) => {
  const response = await api.get(
    `/stats/players/profile/${encodeURIComponent(providerId)}`
  );
  return response.data?.data || null;
};