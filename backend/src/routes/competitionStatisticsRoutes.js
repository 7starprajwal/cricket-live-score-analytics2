const express = require("express");
const controller = require("../controllers/competitionStatisticsController");

const router = express.Router();

router.get(
  "/player/:playerId/:competitionId",
  controller.getPlayerCompetitionStats
);

router.get(
  "/:competitionId/batting",
  controller.getBattingLeaderboard
);

router.get(
  "/:competitionId/bowling",
  controller.getBowlingLeaderboard
);

router.get(
  "/:competitionId/sixes",
  controller.getSixesLeaderboard
);

router.get(
  "/:competitionId/highest-scores",
  controller.getHighestScores
);

router.get(
  "/:competitionId/centuries",
  controller.getCenturiesLeaderboard
);

router.get(
  "/:competitionId/fifties",
  controller.getFiftiesLeaderboard
);

router.get(
  "/:competitionId/records",
  controller.getCompetitionRecords
);

module.exports = router;
