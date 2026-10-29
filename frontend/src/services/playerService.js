import api from "./api";

export const getPlayerStats = async (playerId) => {
  const response = await api.get(
    `/stats/players/${encodeURIComponent(playerId)}`
  );
  return response.data;
};

/**
 * Finds the dataset player for a provider name.
 * Resolves to { status: "exact" | "abbreviated" | "ambiguous" | "none",
 * match, candidates } inside the usual { success, data } envelope.
 */
export const resolvePlayer = async (name, team = "") => {
  const response = await api.get("/stats/players/resolve", {
    params: { name, team },
  });
  return response.data;
};

export const getTopPlayers = async (params = {}) => {
  const response = await api.get("/stats/players/top", {
    params,
  });
  return response.data;
};

export const comparePlayers = async (playerIds) => {
  const ids = Array.isArray(playerIds)
    ? playerIds.join(",")
    : playerIds;

  const response = await api.get("/stats/players/compare", {
    params: {
      ids,
    },
  });

  return response.data;
};

export const getPlayer = async (playerId) => {
  const response = await api.get(`/cricket/players/${playerId}`);
  return response.data;
};

export default {
  getPlayerStats,
  resolvePlayer,
  getTopPlayers,
  comparePlayers,
  getPlayer,
};