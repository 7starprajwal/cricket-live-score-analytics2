const mlService = require("../services/mlService");

const ALLOWED_MODELS = [
  "innings_score",
  "batter_wicket_risk",
  "batter_score",
  "bowler_runs",
  "bowler_wicket_risk",
  "player_performance",
];

/* =========================================================
   HEALTH
========================================================= */

async function health(req, res) {
  try {
    const result =
      await mlService.checkHealth();

    return res.status(200).json({
      success: true,
      message: "ML service is healthy",
      data: result,
    });
  } catch (error) {
    console.error(
      "ML health error:",
      error.message
    );

    return res.status(503).json({
      success: false,
      message: "ML service is unavailable",
      error: error.message,
    });
  }
}

/* =========================================================
   AVAILABLE MODELS
========================================================= */

async function models(req, res) {
  try {
    const result =
      await mlService.getAvailableModels();

    return res.status(200).json({
      success: true,
      message: "ML models retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.error(
      "ML models error:",
      error.message
    );

    return res.status(503).json({
      success: false,
      message: "Unable to retrieve ML models",
      error: error.message,
    });
  }
}

/* =========================================================
   GENERIC PREDICTION
========================================================= */

async function predict(req, res) {
  try {
    const { model } =
      req.params;

    if (
      !ALLOWED_MODELS.includes(model)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid ML model",
        allowedModels:
          ALLOWED_MODELS,
      });
    }

    const features =
      req.body || {};

    const result =
      await mlService.predict(
        model,
        features
      );

    return res.status(200).json({
      success: true,
      model,
      data: result,
    });
  } catch (error) {
    console.error(
      "ML prediction error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "ML prediction failed",
      error: error.message,
    });
  }
}

/* =========================================================
   INNINGS SCORE
========================================================= */

async function inningsScore(req, res) {
  try {
    const result =
      await mlService.predictInningsScore(
        req.body || {}
      );

    return res.status(200).json({
      success: true,
      model: "innings_score",
      data: result,
    });
  } catch (error) {
    console.error(
      "Innings score prediction error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        "Innings score prediction failed",
      error: error.message,
    });
  }
}

/* =========================================================
   BATTER WICKET RISK
========================================================= */

async function batterWicketRisk(
  req,
  res
) {
  try {
    const result =
      await mlService.predictBatterWicketRisk(
        req.body || {}
      );

    return res.status(200).json({
      success: true,
      model: "batter_wicket_risk",
      data: result,
    });
  } catch (error) {
    console.error(
      "Batter wicket risk error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        "Batter wicket risk prediction failed",
      error: error.message,
    });
  }
}

/* =========================================================
   BATTER SCORE
========================================================= */

async function batterScore(
  req,
  res
) {
  try {
    const result =
      await mlService.predictBatterScore(
        req.body || {}
      );

    return res.status(200).json({
      success: true,
      model: "batter_score",
      data: result,
    });
  } catch (error) {
    console.error(
      "Batter score prediction error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        "Batter score prediction failed",
      error: error.message,
    });
  }
}

/* =========================================================
   BOWLER RUNS
========================================================= */

async function bowlerRuns(
  req,
  res
) {
  try {
    const result =
      await mlService.predictBowlerRuns(
        req.body || {}
      );

    return res.status(200).json({
      success: true,
      model: "bowler_runs",
      data: result,
    });
  } catch (error) {
    console.error(
      "Bowler runs prediction error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        "Bowler runs prediction failed",
      error: error.message,
    });
  }
}

/* =========================================================
   BOWLER WICKET RISK
========================================================= */

async function bowlerWicketRisk(
  req,
  res
) {
  try {
    const result =
      await mlService.predictBowlerWicketRisk(
        req.body || {}
      );

    return res.status(200).json({
      success: true,
      model: "bowler_wicket_risk",
      data: result,
    });
  } catch (error) {
    console.error(
      "Bowler wicket risk error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        "Bowler wicket risk prediction failed",
      error: error.message,
    });
  }
}

/* =========================================================
   PLAYER PERFORMANCE
========================================================= */

async function playerPerformance(
  req,
  res
) {
  try {
    const result =
      await mlService.predictPlayerPerformance(
        req.body || {}
      );

    return res.status(200).json({
      success: true,
      model: "player_performance",
      data: result,
    });
  } catch (error) {
    console.error(
      "Player performance prediction error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        "Player performance prediction failed",
      error: error.message,
    });
  }
}

/* =========================================================
   EXPORTS
========================================================= */

module.exports = {
  health,
  models,
  predict,
  inningsScore,
  batterWicketRisk,
  batterScore,
  bowlerRuns,
  bowlerWicketRisk,
  playerPerformance,
};