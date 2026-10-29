const express = require("express");
const controller = require("../controllers/competitionController");

const router = express.Router();

router.get("/", controller.getAllCompetitions);

router.get("/count", controller.getCompetitionCount);

router.get("/season/:season", controller.getCompetitionsBySeason);

router.get("/format/:format", controller.getCompetitionsByFormat);

router.get(
  "/:competitionId/matches",
  controller.getCompetitionMatches
);

router.get(
  "/:competitionId",
  controller.getCompetitionById
);

module.exports = router;
