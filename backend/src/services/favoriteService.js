const User = require("../models/User");

async function getFavorites(userId) {
  const user = await User.findById(userId).select("favorites");

  if (!user) {
    throw new Error("User not found");
  }

  return user.favorites;
}

async function addFavorite(userId, type, itemId) {
  if (!["teams", "players", "matches"].includes(type)) {
    throw new Error("Invalid favorite type");
  }

  if (!itemId || typeof itemId !== "string") {
    throw new Error("Favorite ID is required");
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  if (!user.favorites[type].includes(itemId)) {
    user.favorites[type].push(itemId);
    await user.save();
  }

  return user.favorites;
}

async function removeFavorite(userId, type, itemId) {
  if (!["teams", "players", "matches"].includes(type)) {
    throw new Error("Invalid favorite type");
  }

  if (!itemId || typeof itemId !== "string") {
    throw new Error("Favorite ID is required");
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  user.favorites[type] = user.favorites[type].filter(
    (id) => id !== itemId
  );

  await user.save();

  return user.favorites;
}

module.exports = {
  getFavorites,
  addFavorite,
  removeFavorite,
};
