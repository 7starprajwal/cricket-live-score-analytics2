const favoriteService = require("../services/favoriteService");

async function getFavorites(req, res) {
  try {
    const favorites = await favoriteService.getFavorites(
      req.user.userId
    );

    return res.status(200).json({
      success: true,
      data: {
        favorites,
      },
    });
  } catch (error) {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }
}

async function addFavorite(req, res) {
  try {
    const { type, itemId } = req.body;

    const favorites = await favoriteService.addFavorite(
      req.user.userId,
      type,
      itemId
    );

    return res.status(200).json({
      success: true,
      message: "Added to favorites",
      data: {
        favorites,
      },
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

async function removeFavorite(req, res) {
  try {
    const { type, itemId } = req.body;

    const favorites = await favoriteService.removeFavorite(
      req.user.userId,
      type,
      itemId
    );

    return res.status(200).json({
      success: true,
      message: "Removed from favorites",
      data: {
        favorites,
      },
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

module.exports = {
  getFavorites,
  addFavorite,
  removeFavorite,
};
