import api from "./api";

// Individual ML predictions

export const predictInningsScore = async (features) => {
  const response = await api.post(
    "/ml/predict/innings_score",
    features
  );

  return response.data;
};

export const predictBatterWicketRisk = async (features) => {
  const response = await api.post(
    "/ml/predict/batter_wicket_risk",
    features
  );

  return response.data;
};

export const predictBatterScore = async (features) => {
  const response = await api.post(
    "/ml/predict/batter_score",
    features
  );

  return response.data;
};

export const predictBowlerRuns = async (features) => {
  const response = await api.post(
    "/ml/predict/bowler_runs",
    features
  );

  return response.data;
};

export const predictBowlerWicketRisk = async (features) => {
  const response = await api.post(
    "/ml/predict/bowler_wicket_risk",
    features
  );

  return response.data;
};

export const predictPlayerPerformance = async (features) => {
  const response = await api.post(
    "/ml/predict/player_performance",
    features
  );

  return response.data;
};

// Combined live match prediction
// POST /api/ml/live-prediction

export const getLivePrediction = async (matchId) => {
  if (
    matchId === null ||
    matchId === undefined ||
    String(matchId).trim() === ""
  ) {
    throw new Error(
      "A valid match ID is required for live predictions."
    );
  }

  const response = await api.post("/ml/live-prediction", {
    matchId: String(matchId).trim(),
  });

  const result = response.data;

  if (!result || result.success !== true || !result.data) {
    throw new Error(
      result?.message ||
        "Unable to retrieve live match predictions."
    );
  }

  // Preserve the complete backend response, including modelStatus.
  return result;
};

// Match-page predictions from the state the page already loaded.
// POST /api/ml/match-prediction (no provider requests are made)

export const getMatchPrediction = async (payload) => {
  const response = await api.post("/ml/match-prediction", payload);
  const result = response.data;

  if (!result || result.success !== true || !result.data) {
    throw new Error(
      result?.message || "Unable to retrieve match predictions."
    );
  }

  return result.data;
};

// ML model information

export const getMLModels = async () => {
  const response = await api.get("/ml/models");

  return response.data;
};

// ML service health

export const getMLHealth = async () => {
  const response = await api.get("/ml/health");

  return response.data;
};

// Check which models returned successful responses.

export const getSuccessfulModels = (predictionResponse) => {
  const modelStatus = predictionResponse?.data?.modelStatus;

  if (!modelStatus || typeof modelStatus !== "object") {
    return [];
  }

  return Object.entries(modelStatus)
    .filter(([, result]) => result?.success === true)
    .map(([modelName]) => modelName);
};

// Check whether verified player names are available.
// This does not determine whether the players are currently
// batting or bowling; that requires accurate live match data.

export const hasKnownPlayerNames = (predictionResponse) => {
  const data = predictionResponse?.data;

  const isKnown = (name) =>
    typeof name === "string" &&
    name.trim() !== "" &&
    name.trim().toLowerCase() !== "unknown";

  return {
    batterKnown: isKnown(data?.batter?.name),
    bowlerKnown: isKnown(data?.bowler?.name),
  };
};

export default {
  predictInningsScore,
  predictBatterWicketRisk,
  predictBatterScore,
  predictBowlerRuns,
  predictBowlerWicketRisk,
  predictPlayerPerformance,
  getLivePrediction,
  getMatchPrediction,
  getMLModels,
  getMLHealth,
  getSuccessfulModels,
  hasKnownPlayerNames,
};