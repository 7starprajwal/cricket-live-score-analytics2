const express = require("express");

const {
  getHistoricalBallsController,
} = require("../controllers/historicalBallController");

const router = express.Router();

router.get(
  "/matches/:matchId/innings/:inningsNumber/balls",
  getHistoricalBallsController
);

module.exports = router;
