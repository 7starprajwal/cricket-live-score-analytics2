import api from "./api";

export const getSeries = async (params = {}) => {
  const response = await api.get("/series", {
    params,
  });

  return response.data;
};

export const getSeriesDetails = async (seriesId) => {
  const response = await api.get(`/series/${seriesId}`);
  return response.data;
};

export const getSeriesCount = async () => {
  const response = await api.get("/series/count");
  return response.data;
};

export const getSeriesMatches = async (seriesId) => {
  const response = await api.get(`/series/${seriesId}`);
  return response.data;
};

export default {
  getSeries,
  getSeriesDetails,
  getSeriesCount,
  getSeriesMatches,
};