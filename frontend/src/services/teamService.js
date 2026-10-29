import api from "./api";

export const getTeams = async (params = {}) => {
  const response = await api.get("/teams", {
    params,
  });

  return response.data;
};

export const searchTeams = async (query) => {
  const response = await api.get("/teams/search", {
    params: {
      q: query,
    },
  });

  return response.data;
};

export const getTeam = async (teamId) => {
  const response = await api.get(`/teams/${teamId}`);
  return response.data;
};

export const getTeamsByCountry = async (country) => {
  const response = await api.get(
    `/teams/country/${encodeURIComponent(country)}`
  );

  return response.data;
};

export const getTeamsByType = async (type) => {
  const response = await api.get(`/teams/type/${type}`);
  return response.data;
};

export const getTeamCount = async () => {
  const response = await api.get("/teams/count");
  return response.data;
};

export default {
  getTeams,
  searchTeams,
  getTeam,
  getTeamsByCountry,
  getTeamsByType,
  getTeamCount,
};