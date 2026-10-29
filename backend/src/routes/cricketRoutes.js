const express = require("express");
const controller = require("../controllers/cricketController");
const liveController = require("../controllers/liveMatchesController");

const router = express.Router();

/*
|--------------------------------------------------------------------------
| Live / Current Matches
|--------------------------------------------------------------------------
*/

router.get(
  "/matches/current",
  liveController.getCurrentMatches
);

/*
|--------------------------------------------------------------------------
| Series
|--------------------------------------------------------------------------
*/

router.get(
  "/series",
  controller.getSeries
);

router.get(
  "/series/:seriesId",
  controller.getSeriesInfo
);

/*
|--------------------------------------------------------------------------
| Match Center
|--------------------------------------------------------------------------
*/

router.get(
  "/matches/:matchId",
  controller.getMatchInfo
);

router.get(
  "/matches/:matchId/scorecard",
  controller.getMatchScorecard
);

router.get(
  "/matches/:matchId/squad",
  controller.getMatchSquad
);

/*
|--------------------------------------------------------------------------
| Players
|--------------------------------------------------------------------------
*/

router.get(
  "/players/:playerId",
  controller.getPlayerInfo
);

/*
|--------------------------------------------------------------------------
| MongoDB Data
|--------------------------------------------------------------------------
*/

router.get(
  "/database/matches",
  liveController.getDatabaseMatches
);

router.get(
  "/database/series",
  controller.getDatabaseSeries
);

router.get(
  "/database/players",
  controller.getDatabasePlayers
);

module.exports = router;