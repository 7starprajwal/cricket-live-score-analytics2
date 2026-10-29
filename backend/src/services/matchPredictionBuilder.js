"use strict";

/**
 * Builds model inputs for the live match page from the state the page
 * already has. Pure functions, no network, so they can be tested.
 *
 * Training data uses Cricsheet match-type codes:
 *   Test, MDM (domestic multi-day), ODI, ODM (domestic one-day),
 *   IT20 (international T20), T20 (other T20).
 * The innings model reacts to these codes, so the spelling must match.
 */

const FORMAT_CODES = {
  test: { international: "Test", other: "MDM" },
  odi: { international: "ODI", other: "ODM" },
  t20: { international: "IT20", other: "T20" },
};

// Longest legal innings in balls for limited-overs formats.
const MAX_BALLS = { t20: 120, odi: 300 };

function trainingFormat(matchType, category) {
  const row = FORMAT_CODES[String(matchType || "").toLowerCase()];
  if (!row) return null;
  if (category === "international") return row.international;
  if (category === "other") return row.other;
  return null;
}

/** "13.2" -> 80 balls. Returns null for anything that is not overs. */
function oversToBalls(value) {
  const found = String(value ?? "")
    .trim()
    .match(/^(\d+)(?:\.([0-5]))?$/);

  if (!found) return null;
  return Number(found[1]) * 6 + Number(found[2] || 0);
}

function wholeNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : null;
}

/** Over and ball of the NEXT delivery, as in training: "2.3". */
function deliveryLabel(balls) {
  return `${Math.floor(balls / 6)}.${(balls % 6) + 1}`;
}

const fail = (reason) => ({ ok: false, reason });

function checkState(input) {
  const matchType = String(input.matchType || "").toLowerCase();
  const runs = wholeNumber(input.state?.runs);
  const wickets = wholeNumber(input.state?.wickets);
  const balls = oversToBalls(input.state?.overs);
  const inningsNumber = wholeNumber(input.inningsNumber);

  if (runs === null || wickets === null || balls === null) {
    return fail("The innings score, wickets or overs are missing or not valid.");
  }

  if (wickets > 10) return fail("Wickets cannot be more than 10.");

  if (balls < 6) {
    return fail(
      "Fewer than one over has been bowled, so there is too little data for a projection."
    );
  }

  const max = MAX_BALLS[matchType];

  if (max && balls > max) {
    return fail(
      `${input.state.overs} overs is more than a ${matchType.toUpperCase()} innings allows.`
    );
  }

  if (inningsNumber === null || inningsNumber < 1) {
    return fail("The innings number is missing.");
  }

  if (matchType !== "test" && inningsNumber > 2) {
    return fail("Projections cover the first and second innings only.");
  }

  if (!input.team || !input.opposition) {
    return fail("The batting team or the opposition is not known.");
  }

  return { ok: true, runs, wickets, balls, inningsNumber, matchType };
}

function buildInningsFeatures(input) {
  const state = checkState(input);
  if (!state.ok) return state;

  const code = trainingFormat(input.matchType, input.category);

  if (!code) {
    return fail(
      "The match format or category is not known, so the training format code cannot be chosen."
    );
  }

  return {
    ok: true,
    formatCode: code,
    features: {
      match_type: code,
      team: input.team,
      opposition: input.opposition,
      innings_number: state.inningsNumber,
      over_number: Math.floor(state.balls / 6),
      balls_bowled: state.balls,
      runs_so_far: state.runs,
      wickets_lost: state.wickets,
      current_run_rate: (state.runs / state.balls) * 6,
    },
  };
}

function buildBatterFeatures(input, batter) {
  const state = checkState(input);
  if (!state.ok) return state;

  const name = typeof batter?.name === "string" ? batter.name.trim() : "";
  const batterRuns = wholeNumber(batter?.runs);
  const batterBalls = wholeNumber(batter?.balls);

  if (!name) return fail("The batter's name is missing.");

  if (batterRuns === null || batterBalls === null) {
    return fail("The batter's runs or balls are missing.");
  }

  if (batterBalls < 1) {
    return fail("The batter has not faced a ball yet.");
  }

  if (batterRuns > state.runs) {
    return fail("The batter's runs are more than the team total, so the data is inconsistent.");
  }

  const features = {
    match_type: trainingFormat(input.matchType, input.category) || "UNKNOWN",
    gender: input.gender || "male",
    team_type: input.category === "international" ? "international" : "club",
    team: input.team,
    opposition: input.opposition,
    venue: input.venue || "UNKNOWN",
    innings_number: state.inningsNumber,
    over_number: Math.floor(state.balls / 6),
    delivery_number: (state.balls % 6) + 1,
    actual_delivery: deliveryLabel(state.balls),
    batter: name,
    batter_runs_so_far: batterRuns,
    batter_balls_faced: batterBalls,
    batter_strike_rate: (batterRuns / batterBalls) * 100,
    runs_so_far: state.runs,
    wickets_lost: state.wickets,
    balls_bowled: state.balls,
    current_run_rate: (state.runs / state.balls) * 6,
  };

  if (input.season) features.season = input.season;

  return { ok: true, features, currentRuns: batterRuns, currentBalls: batterBalls };
}

/** Model inputs that were NOT supplied, so the server filled them. */
function filledInputs(expected, features) {
  return (expected || []).filter((name) => !(name in features));
}

function genderFromNames(names = []) {
  return names.some((name) => /\bwomen\b/i.test(String(name || "")))
    ? "female"
    : "male";
}

/** Training seasons look like "2026" or "2025/26"; the year is the closest value. */
function seasonFromDate(value) {
  const time = Date.parse(value);
  return Number.isNaN(time) ? "" : String(new Date(time).getUTCFullYear());
}

/** A final score cannot be below the current score. */
function floorAtCurrent(prediction, current) {
  const value = Math.max(prediction, current);

  return {
    value: Math.round(value * 10) / 10,
    adjusted: prediction < current,
  };
}

module.exports = {
  trainingFormat,
  oversToBalls,
  deliveryLabel,
  checkState,
  buildInningsFeatures,
  buildBatterFeatures,
  filledInputs,
  genderFromNames,
  seasonFromDate,
  floorAtCurrent,
};