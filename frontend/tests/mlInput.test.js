import test from "node:test";
import assert from "node:assert/strict";
import { buildPredictionRequest, isAtCrease } from "../src/utils/mlInput.js";

const match = {
  matchType: "odi",
  category: "international",
  venue: "Sheikh Zayed Stadium, Abu Dhabi",
  dateTimeGMT: "2026-10-17T12:00:00.000Z",
};

const teams = ["Bangladesh", "Zimbabwe"];

const innings = (overrides = {}) => ({
  title: "Zimbabwe",
  inferred: false,
  total: { runs: 57, wickets: 3, overs: "13" },
  innings: {
    batting: [
      { name: "Brian Bennett", runs: 0, balls: 6, dismissalText: "lbw b Taskin Ahmed" },
      { name: "Ben Curran", runs: 6, balls: 10, dismissalText: "batting" },
      { name: "Tafadzwa Tsiga", runs: 11, balls: 8, dismissalText: "batting" },
    ],
  },
  ...overrides,
});

test("a match that is not live gives no request", () => {
  const result = buildPredictionRequest({ match, teams, inningsInfo: [innings()], isLive: false });
  assert.equal(result.ready, false);
  assert.match(result.reason, /live/);
});

test("the latest innings and the batters at the crease are used", () => {
  const result = buildPredictionRequest({ match, teams, inningsInfo: [innings()], isLive: true });

  assert.equal(result.ready, true);
  assert.equal(result.payload.team, "Zimbabwe");
  assert.equal(result.payload.opposition, "Bangladesh");
  assert.equal(result.payload.inningsNumber, 1);
  assert.deepEqual(result.payload.state, { runs: 57, wickets: 3, overs: "13" });
  assert.deepEqual(result.payload.batters.map((b) => b.name), ["Ben Curran", "Tafadzwa Tsiga"]);
});

test("an innings whose team is unknown is not guessed", () => {
  const result = buildPredictionRequest({
    match,
    teams,
    inningsInfo: [innings({ title: "A,B" })],
    isLive: true,
  });
  assert.equal(result.ready, false);
  assert.match(result.reason, /batting team/);
});

test("missing wickets or overs stop the request", () => {
  const result = buildPredictionRequest({
    match,
    teams,
    inningsInfo: [innings({ total: { runs: 57, wickets: null, overs: "13" } })],
    isLive: true,
  });
  assert.equal(result.ready, false);
});

test("the signature changes when the score changes", () => {
  const a = buildPredictionRequest({ match, teams, inningsInfo: [innings()], isLive: true });
  const b = buildPredictionRequest({
    match,
    teams,
    inningsInfo: [innings({ total: { runs: 63, wickets: 3, overs: "14" } })],
    isLive: true,
  });
  assert.notEqual(a.signature, b.signature);
});

test("only the provider's 'batting' text marks a batter at the crease", () => {
  assert.equal(isAtCrease({ dismissalText: "batting" }), true);
  assert.equal(isAtCrease({ dismissalText: "c X b Y" }), false);
  assert.equal(isAtCrease({}), false);
});