import api from "./api";

export const getFavorites = async () => {
  const response = await api.get("/user/favorites");
  return response.data;
};

export const addFavorite = async (type, itemId) => {
  const response = await api.post("/user/favorites", {
    type,
    itemId,
  });

  return response.data;
};

export const removeFavorite = async (type, itemId) => {
  const response = await api.delete("/user/favorites", {
    data: {
      type,
      itemId,
    },
  });

  return response.data;
};

export default {
  getFavorites,
  addFavorite,
  removeFavorite,
};