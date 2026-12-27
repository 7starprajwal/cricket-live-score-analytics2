
const axios = require("axios");
const { trainingFormat } = require("../services/matchPredictionBuilder");

const cricketApiService = require("../services/cricketApiService");
const cricketNormalizer = require("../services/cricketNormalizer");
const cricketCacheService = require("../services/cricketCacheService");

const ML_SERVICE_URL =
  process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

/* =========================================================
   HELPERS
========================================================= */

function toNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function toString(value, fallback = "Unknown") {
  if (value === null || value === undefined) return fallback;

  const text = String(value).trim();
  return text || fallback;
}

function firstDefined(...values) {
  return values.find(
    (value) => value !== undefined && value !== null && value !== ""
  );
}

function isKnownName(value) {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    value.trim().toLowerCase() !== "unknown"
  );
}

function extractPrediction(result) {
  if (!result?.success) return null;

  const value = result.value;

  if (typeof value === "number") return value;

  if (value && value.prediction !== undefined) {
    const prediction = Number(value.prediction);
    return Number.isFinite(prediction) ? prediction : null;
  }

  return null;
}

function extractProbability(result) {
  if (!result?.success || !result.value) return null;

  if (typeof result.value.probability_percent === "number") {
    return result.value.probability_percent;
  }

  if (typeof result.value.probability === "number") {
    return result.value.probability * 100;
  }

  return null;
}

function clampPercentage(value) {
  if (value === null || value === undefined) return null;

  const number = Number(value);
  if (!Number.isFinite(number)) return null;

  return Math.max(0, Math.min(100, number));
}

function parseOvers(overs) {
  if (overs === null || overs === undefined || overs === "") {
    return 0;
  }

  const text = String(overs).trim();
  const match = text.match(/^(\d+)(?:\.(\d+))?$/);

  if (!match) return 0;

  const completedOvers = Number(match[1]);
  const balls = Number(match[2] || 0);

  // Cricket notation permits only 0-5 after the decimal point.
  if (balls < 0 || balls > 5) return completedOvers * 6;

  return completedOvers * 6 + balls;
}

function normalizeTeamName(value) {
  return toString(value, "")
    .toLowerCase()
    .replace(/\b(inning|innings)\b/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

function inningsTeamName(inningsLabel, teams = []) {
  const label = normalizeTeamName(inningsLabel);
  if (!label) return null;

  const candidates = [...teams].sort(
    (a, b) => normalizeTeamName(b).length - normalizeTeamName(a).length
  );

  return (
    candidates.find((team) => {
      const normalized = normalizeTeamName(team);
      return normalized && label.includes(normalized);
    }) || null
  );
}

function inningsNumberFromLabel(label, fallback = 1) {
  const text = toString(label, "").toLowerCase();

  const match = text.match(/\b(?:inning|innings)\s*(\d+)\b/);

  return match ? Number(match[1]) : fallback;
}

function validOvers(value) {
  const text = String(value ?? "").trim();
  return /^\d+(?:\.[0-5])?$/.test(text);
}

/* =========================================================
   ML SERVICE
========================================================= */

async function predictModel(modelName, features) {
  try {
    const response = await axios.post(
      `${ML_SERVICE_URL}/predict/${modelName}`,
      features,
      {
        timeout: 15000,
        headers: { "Content-Type": "application/json" },
      }
    );

    return {
      success: true,
      value: response.data,
    };
  } catch (error) {
    const message =
      error.response?.data ||
      error.message ||
      "ML prediction failed";

    console.error(`ML prediction failed [${modelName}]:`, message);

    return {
      success: false,
      error:
        typeof message === "string"
          ? message
          : JSON.stringify(message),
    };
  }
}

/* =========================================================
   LOAD MATCH INFORMATION
========================================================= */

async function loadMatchInfo(matchId) {
  const cached = cricketCacheService.getMatchInfo(matchId);

  if (cached?.match) return cached;

  const response = await cricketApiService.getMatchInfo(matchId);
  const normalized = cricketNormalizer.normalizeMatchInfo(response);

  if (!normalized?.match) {
    throw new Error(
      "Match information was not returned by the cricket API."
    );
  }

  cricketCacheService.setMatchInfo(matchId, normalized);

  return normalized;
}

async function loadMatchScorecard(matchId) {
  const cached = cricketCacheService.getMatchScorecard(matchId);

  if (cached?.scorecard) return cached;

  const response = await cricketApiService.getMatchScorecard(matchId);

  const normalized =
    cricketNormalizer.normalizeMatchScorecard(response);

  if (normalized) {
    cricketCacheService.setMatchScorecard(matchId, normalized);
  }

  return normalized;
}

/* =========================================================
   MATCH STATE
========================================================= */

function deriveMatchState(match, scorecard, suppliedState = {}) {
  const teams = Array.isArray(match?.teams) ? match.teams : [];
  const scores = Array.isArray(match?.score) ? match.score : [];
  const inningsList = Array.isArray(scorecard?.scorecard)
    ? scorecard.scorecard
    : [];

  const latestInnings = inningsList[inningsList.length - 1] || {};
  const inningsLabel = latestInnings.innings || "";

  // Identify the score entry corresponding to the latest innings
  // when its label identifies a team.
  const battingTeamFromInnings = inningsTeamName(inningsLabel, teams);

  const matchingScore =
    scores.find((score) => {
      const scoreTeam = inningsTeamName(score.innings, teams);

      return (
        battingTeamFromInnings &&
        scoreTeam &&
        normalizeTeamName(scoreTeam) ===
          normalizeTeamName(battingTeamFromInnings)
      );
    }) || null;

  // Prefer the score matching the active innings. If no match is
  // possible, use the latest match score rather than empty totals.
  const latestScore =
    matchingScore || scores[scores.length - 1] || {};

  const totals = latestInnings.totals || {};

  // Match score values are more reliable than empty or incomplete
  // scorecard totals in the API response.
  const runs = toNumber(
    firstDefined(
      latestScore.runs,
      totals.runs,
      totals.totalRuns,
      totals.total
    ),
    0
  );

  const wickets = toNumber(
    firstDefined(
      latestScore.wickets,
      totals.wickets,
      totals.totalWickets
    ),
    0
  );

  const overs = firstDefined(
    latestScore.overs,
    totals.overs
  );

  const parsedBalls = validOvers(overs) ? parseOvers(overs) : 0;

  // Do not accept an accidental suppliedState.balls = 0 when the
  // match API contains a valid overs value.
  const balls =
    parsedBalls > 0
      ? parsedBalls
      : toNumber(suppliedState.balls, 0);

  const runRate =
    balls > 0
      ? (runs / balls) * 6
      : toNumber(suppliedState.runRate, 0);

  return {
    runs,
    wickets,
    balls,
    overs: validOvers(overs) ? String(overs) : "",
    runRate,
    recentRuns: toNumber(suppliedState.recentRuns, 0),
    recentWickets: toNumber(suppliedState.recentWickets, 0),
    battingTeam: battingTeamFromInnings,
    inningsLabel,
    latestInnings,
    scoreSource: matchingScore
      ? "matching_match_score"
      : scores.length
        ? "latest_match_score"
        : "scorecard_fallback",
  };
}

/* =========================================================
   MAIN CONTROLLER
========================================================= */

async function getLivePrediction(req, res) {
  try {
    const body = req.body || {};
    const matchId = body.matchId;

    if (!matchId && !body.match) {
      return res.status(400).json({
        success: false,
        message: "Provide matchId or match context.",
      });
    }

    let match = body.match || {};
    let scorecard = null;

    if (matchId) {
      try {
        const info = await loadMatchInfo(matchId);

        match = {
          ...match,
          ...(info.match || {}),
        };

        try {
          scorecard = await loadMatchScorecard(matchId);
        } catch (scorecardError) {
          console.warn(
            "Scorecard unavailable:",
            scorecardError.message
          );
        }
      } 
catch (matchError) {

        if(
          matchError.code === "CRICKET_PROVIDER_COOLDOWN" &&
          matchError.retryAfter
        ){

          res.set(
            "Retry-After",
            String(matchError.retryAfter)
          );

          return res.status(503).json({

            success: false,

            code: "CRICKET_PROVIDER_COOLDOWN",

            message: matchError.message,

            retryAfter: matchError.retryAfter,

            predictionAvailable: false

          });

        }

        return res.status(502).json({
          success: false,
          message: "Unable to retrieve match information.",
          details: matchError.message,
        });
      }
    }

    const suppliedState = body.currentState || {};
    const suppliedBatter = body.batter || {};
    const suppliedBowler = body.bowler || {};

    const teams = Array.isArray(match.teams) ? match.teams : [];

    const matchType = toString(match.matchType, "t20").toLowerCase();

    const currentState = deriveMatchState(
      match,
      scorecard,
      suppliedState
    );

    // Determine the batting team from the actual innings label first.
    // The first team in match.teams is not necessarily batting.
    const team =
      currentState.battingTeam ||
      (teams.includes(match.team) ? match.team : null) ||
      toString(match.team, "Unknown");

    const opposition =
      teams.find(
        (name) => normalizeTeamName(name) !== normalizeTeamName(team)
      ) ||
      (match.opposition && match.opposition !== team
        ? match.opposition
        : "Unknown");

    const inningsNumber = inningsNumberFromLabel(
      currentState.inningsLabel,
      toNumber(match.inningsNumber, 1)
    );

    const runs = currentState.runs;
    const wickets = currentState.wickets;
    const balls = currentState.balls;
    const runRate = currentState.runRate;

    const innings = currentState.latestInnings || {};

    const battingEntries = Array.isArray(innings.batting)
      ? innings.batting
      : [];

    const bowlingEntries = Array.isArray(innings.bowling)
      ? innings.bowling
      : [];

    // Use only a valid supplied name or a valid scorecard name.
    // Do not treat the first scorecard batter as the current striker.
    const requestedBatterName =
      typeof suppliedBatter === "string"
        ? suppliedBatter
        : suppliedBatter.name;

    const batterEntry = isKnownName(requestedBatterName)
      ? battingEntries.find(
          (entry) =>
            normalizeTeamName(entry.name) ===
            normalizeTeamName(requestedBatterName)
        )
      : null;

    const batterName = isKnownName(requestedBatterName)
      ? requestedBatterName.trim()
      : isKnownName(batterEntry?.name)
        ? batterEntry.name
        : "Unknown";

    const batterRuns = toNumber(
      firstDefined(batterEntry?.runs, suppliedBatter.runs),
      0
    );

    const batterBalls = toNumber(
      firstDefined(batterEntry?.balls, suppliedBatter.balls),
      0
    );

    const batterStrikeRate = toNumber(
      firstDefined(suppliedBatter.strikeRate, batterEntry?.strikeRate),
      batterBalls > 0 ? (batterRuns / batterBalls) * 100 : 0
    );

    const requestedBowlerName =
      typeof suppliedBowler === "string"
        ? suppliedBowler
        : suppliedBowler.name;

    const bowlerEntry = isKnownName(requestedBowlerName)
      ? bowlingEntries.find(
          (entry) =>
            normalizeTeamName(entry.name) ===
            normalizeTeamName(requestedBowlerName)
        )
      : null;

    const bowlerName = isKnownName(requestedBowlerName)
      ? requestedBowlerName.trim()
      : isKnownName(bowlerEntry?.name)
        ? bowlerEntry.name
        : "Unknown";

    const overNumber = Math.floor(balls / 6);
    const deliveryNumber = balls + 1;

    /* Common features */

    const commonFeatures = {
      match_type: matchType,
      season: toString(match.season, "unknown"),
      city: toString(match.city, "unknown"),
      venue: toString(match.venue, "unknown"),
      gender: toString(match.gender, "male"),
      team_type: toString(match.teamType, "international"),

      team,
      opposition,
      innings_number: inningsNumber,
      over_number: overNumber,
      delivery_number: deliveryNumber,
      actual_delivery: String(deliveryNumber),

      batter: batterName,
      bowler: bowlerName,
      non_striker: toString(suppliedBatter.nonStriker, "Unknown"),

      batter_runs_so_far: batterRuns,
      batter_balls_faced: batterBalls,
      batter_strike_rate: batterStrikeRate,

      runs_so_far: runs,
      wickets_lost: wickets,
      balls_bowled: balls,
      current_run_rate: runRate,

      recent_runs: currentState.recentRuns,
      recent_wickets: currentState.recentWickets,
    };

    /* 1. Batter wicket risk */

    const batterWicketFeatures = {
      ...commonFeatures,
      batter_runs: toNumber(
        firstDefined(currentState.batterRuns, batterRuns),
        0
      ),
      total_runs: runs,
      extra_wides: toNumber(currentState.extraWides, 0),
      extra_noballs: toNumber(currentState.extraNoballs, 0),
      extra_byes: toNumber(currentState.extraByes, 0),
      extra_legbyes: toNumber(currentState.extraLegbyes, 0),
      extra_penalty: toNumber(currentState.extraPenalty, 0),
      extra_runs: toNumber(currentState.extraRuns, 0),
      wicket: 0,
      legal_ball: 1,
    };

    /* 2. Bowler runs */

    const bowlerRunsFeatures = {
      ...commonFeatures,
      runs_conceded_so_far: toNumber(
        currentState.runsConcededByBowler,
        toNumber(bowlerEntry?.runs, 0)
      ),
      wickets_taken_so_far: toNumber(
        currentState.wicketsTakenByBowler,
        toNumber(bowlerEntry?.wickets, 0)
      ),
      current_economy: toNumber(
        currentState.bowlerEconomy,
        toNumber(bowlerEntry?.economy, 0)
      ),
      final_bowler_balls: toNumber(currentState.finalBowlerBalls, 24),
      final_bowler_wickets: toNumber(
        currentState.finalBowlerWickets,
        2
      ),
      career_bowling_innings_before: toNumber(
        currentState.careerBowlingInningsBefore,
        0
      ),
      career_runs_conceded_before: toNumber(
        currentState.careerRunsConcededBefore,
        0
      ),
      career_balls_before: toNumber(currentState.careerBallsBefore, 0),
      career_wickets_before: toNumber(
        currentState.careerWicketsBefore,
        0
      ),
      career_economy_before: toNumber(
        currentState.careerEconomyBefore,
        0
      ),
      previous_innings_runs: toNumber(
        currentState.previousBowlingRuns,
        0
      ),
      previous_innings_wickets: toNumber(
        currentState.previousBowlingWickets,
        0
      ),
      previous_3_economy: toNumber(currentState.previous3Economy, 0),
      previous_5_economy: toNumber(currentState.previous5Economy, 0),
      previous_10_economy: toNumber(currentState.previous10Economy, 0),
      previous_3_wickets: toNumber(currentState.previous3Wickets, 0),
      previous_5_wickets: toNumber(currentState.previous5Wickets, 0),
      previous_10_wickets: toNumber(currentState.previous10Wickets, 0),
      previous_5_balls: toNumber(currentState.previous5Balls, 0),
      previous_10_balls: toNumber(currentState.previous10Balls, 0),
    };

    /* 3. Bowler wicket risk */

    const bowlerWicketFeatures = {
      ...commonFeatures,
      legal_balls_before: balls,
      runs_conceded_before: toNumber(
        currentState.runsConcededByBowler,
        toNumber(bowlerEntry?.runs, 0)
      ),
      wickets_before: toNumber(
        currentState.wicketsTakenByBowler,
        toNumber(bowlerEntry?.wickets, 0)
      ),
      overs_before: balls / 6,
      economy_before: toNumber(
        currentState.bowlerEconomy,
        toNumber(bowlerEntry?.economy, 0)
      ),
      wickets_per_over_before: toNumber(
        currentState.wicketsPerOver,
        0
      ),
      recent_runs_12: toNumber(currentState.recentRuns12, 0),
      recent_wickets_12: toNumber(currentState.recentWickets12, 0),
      recent_runs_per_ball: toNumber(
        currentState.recentRunsPerBall,
        0
      ),
      recent_wicket_rate: toNumber(currentState.recentWicketRate, 0),
      recent_dot_rate: toNumber(currentState.recentDotRate, 0),
      dot_balls_before: toNumber(currentState.dotBallsBefore, 0),
      fours_conceded_before: toNumber(
        currentState.foursConcededBefore,
        0
      ),
      sixes_conceded_before: toNumber(
        currentState.sixesConcededBefore,
        0
      ),
    };

    /* 4. Batter historical features */

    const batterHistoryFeatures = {
      career_innings_before: toNumber(
        suppliedBatter.careerInningsBefore,
        0
      ),
      career_runs_before: toNumber(suppliedBatter.careerRunsBefore, 0),
      career_average_before: toNumber(
        suppliedBatter.careerAverageBefore,
        0
      ),
      previous_innings_runs: toNumber(
        suppliedBatter.previousInningsRuns,
        0
      ),
      previous_3_innings_avg: toNumber(
        suppliedBatter.previous3InningsAvg,
        0
      ),
      previous_5_innings_avg: toNumber(
        suppliedBatter.previous5InningsAvg,
        0
      ),
      previous_10_innings_avg: toNumber(
        suppliedBatter.previous10InningsAvg,
        0
      ),
      previous_5_innings_median: toNumber(
        suppliedBatter.previous5InningsMedian,
        0
      ),
      previous_10_innings_median: toNumber(
        suppliedBatter.previous10InningsMedian,
        0
      ),
      format_innings_before: toNumber(
        suppliedBatter.formatInningsBefore,
        0
      ),
      format_runs_before: toNumber(
        suppliedBatter.formatRunsBefore,
        0
      ),
      format_average_before: toNumber(
        suppliedBatter.formatAverageBefore,
        0
      ),
      format_previous_3_avg: toNumber(
        suppliedBatter.formatPrevious3Avg,
        0
      ),
      format_previous_5_avg: toNumber(
        suppliedBatter.formatPrevious5Avg,
        0
      ),
      format_previous_10_avg: toNumber(
        suppliedBatter.formatPrevious10Avg,
        0
      ),
      fifties_before: toNumber(suppliedBatter.fiftiesBefore, 0),
      hundreds_before: toNumber(suppliedBatter.hundredsBefore, 0),
      recent_form_difference: toNumber(
        suppliedBatter.recentFormDifference,
        0
      ),
    };

    /* 5. Enhanced batter score */

    const batterScoreFeatures = {
      ...commonFeatures,
      ...batterHistoryFeatures,
    };

    /* 6. Player performance */

    const playerPerformanceFeatures = {
      ...batterScoreFeatures,
      "batter.1": batterName,
    };

    /* Run eligible live models */

    const [
      inningsScoreResult,
      batterScoreResult,
      batterWicketResult,
      bowlerRunsResult,
      bowlerWicketResult,
      playerPerformanceResult,
    ] = await Promise.all([
      predictModel("innings_score", {
        match_type: trainingFormat(matchType, body.category || match.category)
          || matchType,
        team,
        opposition,
        innings_number: inningsNumber,
        over_number: overNumber,
        balls_bowled: balls,
        runs_so_far: runs,
        wickets_lost: wickets,
        current_run_rate: runRate,
        recent_runs: currentState.recentRuns,
        recent_wickets: currentState.recentWickets,
      }),

      predictModel("batter_score", batterScoreFeatures),

      predictModel("batter_wicket_risk", batterWicketFeatures),

      {
        success: false,
        skipped: true,
        reason: "Historical replay only"
      },

      predictModel("bowler_wicket_risk", bowlerWicketFeatures),

      predictModel("player_performance", playerPerformanceFeatures),
    ]);

    /* Extract model results */

    const projectedInningsScore =
      extractPrediction(inningsScoreResult);

    const projectedBatterScore =
      extractPrediction(batterScoreResult);

    const batterWicketRisk = clampPercentage(
      extractProbability(batterWicketResult)
    );

    const bowlerProjectedRuns =
      extractPrediction(bowlerRunsResult);

    const bowlerWicketProbability = clampPercentage(
      extractProbability(bowlerWicketResult)
    );

    const playerPerformanceProbability = clampPercentage(
      extractProbability(playerPerformanceResult)
    );

    const notOutProbability =
      batterWicketRisk === null
        ? null
        : Number((100 - batterWicketRisk).toFixed(2));

    const successfulModels = [
      inningsScoreResult,
      batterScoreResult,
      batterWicketResult,
      bowlerRunsResult,
      bowlerWicketResult,
      playerPerformanceResult,
    ].filter((result) => result?.success).length;

    return res.status(200).json({
      success: true,

      data: {
        match: {
          id: match.id || matchId || null,
          name: match.name || null,
          status: match.status || null,
          venue: match.venue || null,
          matchType,
          teams,
          team,
          opposition,
          inningsNumber,
          battingTeamVerified: Boolean(currentState.battingTeam),
          inningsLabel: currentState.inningsLabel || null,
        },

        currentState: {
          runs,
          wickets,
          balls,
          overs: currentState.overs || null,
          runRate: Number(runRate.toFixed(2)),
          source: matchId
            ? currentState.scoreSource
            : "request_body",
        },

        batter: {
          name: batterName,
          verified: isKnownName(batterName),
          runs: batterRuns,
          balls: batterBalls,
          strikeRate: batterStrikeRate,
          projectedScore: projectedBatterScore,
          wicketRisk: batterWicketRisk,
          notOutProbability,
        },

        bowler: {
          name: bowlerName,
          verified: isKnownName(bowlerName),
          projectedRuns: bowlerProjectedRuns,
          wicketProbability: bowlerWicketProbability,
        },

        innings: {
          projectedScore: projectedInningsScore,
        },

        playerPerformance: {
          probability: playerPerformanceProbability,
        },

        modelStatus: {
          inningsScore: inningsScoreResult,
          batterScore: batterScoreResult,
          batterWicketRisk: batterWicketResult,
          bowlerRuns: bowlerRunsResult,
          bowlerWicketRisk: bowlerWicketResult,
          playerPerformance: playerPerformanceResult,
        },

        modelSummary: {
          successful: successfulModels,
          total: 5,
          skipped: 1,
        },

        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Live prediction controller error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to generate live predictions",
    });
  }
}

module.exports = {
  getLivePrediction,
};
