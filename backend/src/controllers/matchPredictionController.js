"use strict";

const mlService = require("../services/mlService");
const builder = require("../services/matchPredictionBuilder");

// Innings evaluation used a random split by match, with a current-score floor.
const METRICS = {
  innings: {
    testR2: 0.7274,
    testMae: 43.31,
    testRmse: 63.64,
    source: "Histogram boosting, all formats, held-out over snapshots with score floor",
  },
  batter: {
    testR2: 0.552,
    testMae: 19.95,
    testRmse: 28.31,
    source: "enhanced_batter_score_metrics.json, test set",
  },
};

let featureCache = null;

async function expectedFeatures() {
  if (featureCache) return featureCache;

  const response = await mlService.getAvailableModels();
  const models = response?.models || {};
  const innings = models.innings_score?.features;
  const batter = models.batter_score?.features;

  if (
    !Array.isArray(innings) ||
    innings.length === 0 ||
    !Array.isArray(batter) ||
    batter.length === 0
  ) {
    const error = new Error("The ML service did not report its feature lists.");
    error.status = 502;
    throw error;
  }

  featureCache = { innings, batter };
  return featureCache;
}

async function runModel(predictFn, features) {
  try {
    const result = await predictFn(features);
    const value = Number(result?.prediction);

    if (!result?.success || !Number.isFinite(value)) {
      return { ok: false, error: "The ML service returned no valid prediction." };
    }

    return { ok: true, value, adjusted: result.adjusted === true };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

const text = (value, max = 100) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

async function getMatchPrediction(req, res) {
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res
      .status(400)
      .json({ success: false, message: "Send a JSON object." });
  }

  let expected;

  try {
    expected = await expectedFeatures();
  } catch (error) {
    return res.status(error.status || 503).json({
      success: false,
      message: "The ML service is unavailable.",
      error: error.message,
    });
  }

  const teams = Array.isArray(body.teams)
    ? body.teams.slice(0, 2).map((name) => text(name))
    : [];

  const input = {
    matchType: text(body.matchType, 10).toLowerCase(),
    category: text(body.category, 20),
    venue: text(body.venue, 150),
    team: text(body.team),
    opposition: text(body.opposition),
    inningsNumber: body.inningsNumber,
    state: {
      runs: body.state?.runs,
      wickets: body.state?.wickets,
      overs: body.state?.overs,
    },
  };

  input.gender = builder.genderFromNames([input.team, input.opposition, ...teams]);
  input.season = builder.seasonFromDate(text(body.dateTimeGMT, 40));

  const inningsBuild = builder.buildInningsFeatures(input);
  const inningsTask = inningsBuild.ok
    ? runModel(mlService.predictInningsScore, inningsBuild.features)
    : null;

  const batters = (Array.isArray(body.batters) ? body.batters : [])
    .slice(0, 4)
    .map((entry) => {
      const batter = {
        name: text(entry?.name),
        runs: entry?.runs,
        balls: entry?.balls,
      };
      const built = builder.buildBatterFeatures(input, batter);

      return {
        name: batter.name,
        built,
        task: built.ok
          ? runModel(mlService.predictBatterScore, built.features)
          : null,
      };
    });

  // Innings section
  let innings;

  if (!inningsBuild.ok) {
    innings = { status: "refused", reason: inningsBuild.reason };
  } else {
    const result = await inningsTask;

    if (!result.ok) {
      innings = { status: "error", reason: result.error };
    } else {
      const current = Number(input.state.runs);
      const projected = builder.floorAtCurrent(result.value, current);

      innings = {
        status: "ok",
        formatCode: inningsBuild.formatCode,
        currentRuns: current,
        currentWickets: Number(input.state.wickets),
        currentOvers: String(input.state.overs),
        projectedScore: projected.value,
        adjusted: result.adjusted || projected.adjusted,
        typicalError: METRICS.innings.testMae,
        metrics: METRICS.innings,
        inputs: {
          sent: Object.keys(inningsBuild.features),
          filled: builder.filledInputs(expected.innings, inningsBuild.features),
        },
      };
    }
  }

  // Batter section
  const batterResults = [];

  for (const item of batters) {
    if (!item.built.ok) {
      batterResults.push({
        name: item.name,
        status: "refused",
        reason: item.built.reason,
      });
      continue;
    }

    const result = await item.task;

    if (!result.ok) {
      batterResults.push({ name: item.name, status: "error", reason: result.error });
      continue;
    }

    const projected = builder.floorAtCurrent(result.value, item.built.currentRuns);

    batterResults.push({
      name: item.name,
      status: "ok",
      currentRuns: item.built.currentRuns,
      currentBalls: item.built.currentBalls,
      projectedFinal: projected.value,
      expectedMoreRuns: Math.round((projected.value - item.built.currentRuns) * 10) / 10,
      adjusted: projected.adjusted,
      typicalError: METRICS.batter.testMae,
      metrics: METRICS.batter,
      inputs: {
        sent: Object.keys(item.built.features),
        filled: builder.filledInputs(expected.batter, item.built.features),
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      generatedAt: new Date().toISOString(),
      innings,
      batters: batterResults,
      notes: [
        "Innings errors are pooled across formats at completed overs. Mid-over predictions and missing recent stats were not separately evaluated.",
        "These are model estimates, not match facts.",
        "The batter model ignores the match format, team, venue and the batter's name (identical predictions were observed when they changed). It uses the score state and career-history inputs.",
        "The batter's career history is not available from the live provider, so those inputs are 0. Strong batters are probably underestimated.",
        "The typical error is the average miss on the test set. It is not a confidence interval.",
      ],
    },
  });
}

module.exports = { getMatchPrediction };
