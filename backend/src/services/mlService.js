"use strict";

const axios = require("axios");

/**
 * Client for the Python Flask ML service (ml/api/ml_server.py).
 *
 * Flask routes used:
 *   GET  /health
 *   GET  /models
 *   POST /predict/<model_name>
 *
 * The Flask service fills any missing feature with 0 or "UNKNOWN", so the
 * reply lists `missing_features_filled`. Callers must show that list and
 * never present such a prediction as a verified fact.
 */

const ML_BASE_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

// Large models can take a while on the first request after a start.
const client = axios.create({
  baseURL: ML_BASE_URL,
  timeout: Number(process.env.ML_TIMEOUT_MS) || 60000,
  headers: { Accept: "application/json" },
});

/** Turns an axios failure into a short, safe Error. */
function toError(error, action) {
  const data = error.response?.data;

  if (data && (data.error || data.message)) {
    const err = new Error(String(data.error || data.message));
    err.status = error.response.status;
    err.details = data;
    return err;
  }

  if (error.code === "ECONNREFUSED" || error.code === "ECONNABORTED") {
    const err = new Error(
      `The ML service did not respond (${action}). Is ml_server.py running on ${ML_BASE_URL}?`
    );
    err.status = 503;
    return err;
  }

  const err = new Error(error.message || `ML request failed (${action}).`);
  err.status = error.response?.status || 502;
  return err;
}

async function checkHealth() {
  try {
    const response = await client.get("/health");
    return response.data;
  } catch (error) {
    throw toError(error, "health");
  }
}

async function getAvailableModels() {
  try {
    const response = await client.get("/models");
    return response.data;
  } catch (error) {
    throw toError(error, "models");
  }
}

async function predict(model, features = {}) {
  if (!model || typeof model !== "string") {
    throw new Error("A model name is required.");
  }

  if (!features || typeof features !== "object" || Array.isArray(features)) {
    throw new Error("Features must be a JSON object.");
  }

  try {
    const response = await client.post(
      `/predict/${encodeURIComponent(model)}`,
      features
    );
    return response.data;
  } catch (error) {
    throw toError(error, `predict ${model}`);
  }
}

const predictInningsScore = (features) => predict("innings_score", features);
const predictBatterWicketRisk = (features) =>
  predict("batter_wicket_risk", features);
const predictBatterScore = (features) => predict("batter_score", features);
const predictBowlerRuns = (features) => predict("bowler_runs", features);
const predictBowlerWicketRisk = (features) =>
  predict("bowler_wicket_risk", features);
const predictPlayerPerformance = (features) =>
  predict("player_performance", features);

module.exports = {
  client,
  checkHealth,
  getAvailableModels,
  predict,
  predictInningsScore,
  predictBatterWicketRisk,
  predictBatterScore,
  predictBowlerRuns,
  predictBowlerWicketRisk,
  predictPlayerPerformance,
};