const test = require("node:test");
const assert = require("node:assert/strict");

const b = require("../src/services/matchPredictionBuilder");

const base = {
  matchType: "odi",
  category: "international",
  venue: "Sheikh Zayed Stadium, Abu Dhabi",
  team: "Zimbabwe",
  opposition: "Bangladesh",
  inningsNumber: 1,
  state: { runs: 57, wickets: 3, overs: "13" },
  gender: "male",
  season: "2026",
};

test("match format maps to the training codes", () => {
  assert.equal(b.trainingFormat("test", "international"), "Test");
  assert.equal(b.trainingFormat("test", "other"), "MDM");
  assert.equal(b.trainingFormat("odi", "international"), "ODI");
  assert.equal(b.trainingFormat("odi", "other"), "ODM");
  assert.equal(b.trainingFormat("t20", "international"), "IT20");
  assert.equal(b.trainingFormat("t20", "other"), "T20");
});

test("an unknown format or category gives no code", () => {
  assert.equal(b.trainingFormat("unknown", "other"), null);
  assert.equal(b.trainingFormat("odi", ""), null);
});

test("overs convert to balls and bad values are rejected", () => {
  assert.equal(b.oversToBalls("13"), 78);
  assert.equal(b.oversToBalls("13.2"), 80);
  assert.equal(b.oversToBalls("0.5"), 5);
  assert.equal(b.oversToBalls("13.6"), null);
  assert.equal(b.oversToBalls("abc"), null);
  assert.equal(b.oversToBalls(""), null);
});

test("the next delivery is labelled as in the training data", () => {
  assert.equal(b.deliveryLabel(14), "2.3");
  assert.equal(b.deliveryLabel(23), "3.6");
  assert.equal(b.deliveryLabel(78), "13.1");
});

test("innings features use real values and leave recent form out", () => {
  const result = b.buildInningsFeatures(base);

  assert.equal(result.ok, true);
  assert.equal(result.features.match_type, "ODI");
  assert.equal(result.features.balls_bowled, 78);
  assert.equal(result.features.over_number, 13);
  assert.ok(Math.abs(result.features.current_run_rate - 4.3846) < 0.001);
  assert.equal("recent_runs" in result.features, false);
  assert.equal("recent_wickets" in result.features, false);
});

test("an impossible innings is refused, not guessed", () => {
  const t20 = b.buildInningsFeatures({
    ...base,
    matchType: "t20",
    state: { runs: 180, wickets: 2, overs: "35" },
  });
  assert.equal(t20.ok, false);
  assert.match(t20.reason, /more than a T20 innings/);

  assert.equal(b.buildInningsFeatures({ ...base, state: { runs: 5, wickets: 0, overs: "0.3" } }).ok, false);
  assert.equal(b.buildInningsFeatures({ ...base, state: { runs: 5, wickets: 11, overs: "5" } }).ok, false);
  assert.equal(b.buildInningsFeatures({ ...base, inningsNumber: 3 }).ok, false);
  assert.equal(b.buildInningsFeatures({ ...base, category: "" }).ok, false);
});

test("inputs the server would fill are listed", () => {
  const { features } = b.buildInningsFeatures(base);
  const expected = [
    "match_type", "team", "opposition", "innings_number", "over_number",
    "balls_bowled", "runs_so_far", "wickets_lost", "current_run_rate",
    "recent_runs", "recent_wickets",
  ];

  assert.deepEqual(b.filledInputs(expected, features), ["recent_runs", "recent_wickets"]);
});

test("batter features carry the batter's real state", () => {
  const result = b.buildBatterFeatures(base, { name: "Ben Curran", runs: 6, balls: 10 });

  assert.equal(result.ok, true);
  assert.equal(result.features.batter_runs_so_far, 6);
  assert.equal(result.features.batter_balls_faced, 10);
  assert.equal(result.features.batter_strike_rate, 60);
  assert.equal(result.features.delivery_number, 1);
  assert.equal(result.features.actual_delivery, "13.1");
  assert.equal(result.features.season, "2026");
});

test("a batter with no balls or inconsistent runs is refused", () => {
  assert.equal(b.buildBatterFeatures(base, { name: "X", runs: 0, balls: 0 }).ok, false);
  assert.equal(b.buildBatterFeatures(base, { name: "X", runs: 80, balls: 20 }).ok, false);
  assert.equal(b.buildBatterFeatures(base, { name: "", runs: 4, balls: 5 }).ok, false);
});

test("gender and season come from the data", () => {
  assert.equal(b.genderFromNames(["India Women", "Zimbabwe Women"]), "female");
  assert.equal(b.genderFromNames(["India", "Australia"]), "male");
  assert.equal(b.seasonFromDate("2026-10-17T11:30:00.000Z"), "2026");
  assert.equal(b.seasonFromDate("garbage"), "");
});

test("a projection below the current score is raised and flagged", () => {
  assert.deepEqual(b.floorAtCurrent(60, 70), { value: 70, adjusted: true });
  assert.deepEqual(b.floorAtCurrent(70.756, 40), { value: 70.8, adjusted: false });
});