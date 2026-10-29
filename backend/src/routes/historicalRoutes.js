const express = require("express");

const {
  getHistoricalMatches,
  getHistoricalMatch,
} = require("../controllers/historicalController");

const router = express.Router();

router.get("/matches", getHistoricalMatches);
router.get("/matches/:matchId", getHistoricalMatch);

module.exports = router;
