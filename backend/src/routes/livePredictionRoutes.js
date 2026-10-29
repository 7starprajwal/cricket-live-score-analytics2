const express = require("express");
const {
  getLivePrediction,
} = require("../controllers/livePredictionController");
const {
  getMatchPrediction,
} = require("../controllers/matchPredictionController");

const router = express.Router();

router.post(
  "/live-prediction",
  getLivePrediction
);

router.post(
  "/match-prediction",
  getMatchPrediction
);

module.exports = router;