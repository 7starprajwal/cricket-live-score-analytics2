const express = require("express");

const favoriteController = require("../controllers/favoriteController");
const { authMiddleware } = require("../middleware/authMiddleware");

const router = express.Router();

// All user routes require authentication
router.use(authMiddleware);

// Favorites
router.get("/favorites", favoriteController.getFavorites);

router.post("/favorites", favoriteController.addFavorite);

router.delete("/favorites", favoriteController.removeFavorite);

router.post("/notifications", require("../controllers/inboxController"));
module.exports = router;
