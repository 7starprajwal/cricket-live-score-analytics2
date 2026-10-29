const express = require("express");
const controller = require("../controllers/mlController");

const router = express.Router();

router.get(
  "/health",
  controller.health
);

router.get(
  "/models",
  controller.models
);

router.post(
  "/predict/:model",
  controller.predict
);

router.post(
  "/innings-score",
  controller.inningsScore
);

router.post(
  "/batter-wicket-risk",
  controller.batterWicketRisk
);

router.post(
  "/batter-score",
  controller.batterScore
);

router.post(
  "/bowler-runs",
  controller.bowlerRuns
);

router.post(
  "/bowler-wicket-risk",
  controller.bowlerWicketRisk
);

router.post(
  "/player-performance",
  controller.playerPerformance
);

module.exports = router;