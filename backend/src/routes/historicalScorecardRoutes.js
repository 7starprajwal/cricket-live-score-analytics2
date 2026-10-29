const express = require("express");

const {
  getHistoricalScorecardController,
} = require("../controllers/historicalScorecardController");

const router = express.Router();

router.get(
  "/matches/:matchId/scorecard",
  getHistoricalScorecardController
);

module.exports = router;
