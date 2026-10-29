const express = require("express");
const {
  getPlayerStatistics,
  getTopPlayers,
  comparePlayers,
  resolvePlayer,
} = require("../controllers/playerStatisticsController");
const { getPlayerProfile } = require("../controllers/playerProfileController");

const router = express.Router();

// Specific routes first, the :playerId catch-all last.
router.get("/players/top", getTopPlayers);
router.get("/players/compare", comparePlayers);
router.get("/players/resolve", resolvePlayer);
router.get("/players/profile/:providerId", getPlayerProfile);
router.get("/players/:playerId", getPlayerStatistics);

module.exports = router;