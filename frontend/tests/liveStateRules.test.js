import test from "node:test";
import assert from "node:assert/strict";
import { getAnnouncedStart, getLiveState } from "../src/utils/matchUtils.js";

const assam = (overrides = {}) => ({
  id: "assam",
  name: "Assam vs Tripura, Elite Group B, Ranji Trophy Elite 2026-27",
  matchType: "test",
  status: "Match starts at Oct 18, 03:15 GMT",
  matchStarted: true,
  matchEnded: false,
  score: [],
  dateTimeGMT: "2026-10-18T00:00:00.000Z",
  lastSeenAt: "2026-10-18T03:33:43.000Z",
  ...overrides,
});

const rained = (overrides = {}) => ({
  id: "ind-wi",
  matchType: "t20",
  status: "No resultdue to rain",
  matchStarted: true,
  matchEnded: true,
  score: [],
  dateTimeGMT: "2026-10-17T13:30:00.000Z",
  lastSeenAt: "2026-10-18T03:33:00.000Z",
  ...overrides,
});

const NOW = Date.parse("2026-10-18T03:40:00.000Z");

test("pre-match status after the announced start is live, with a visible note", () => {
  const result = getLiveState(assam(), { now: NOW });

  assert.equal(result.state, "live");
  assert.equal(result.conflicting, true);
  assert.match(result.reason, /8:45 AM IST/);
});

test("the same flag before the announced start is upcoming, with a note", () => {
  const result = getLiveState(
    assam({ lastSeenAt: "2026-10-18T02:59:00.000Z" }),
    { now: Date.parse("2026-10-18T03:00:00.000Z") }
  );

  assert.equal(result.state, "upcoming");
  assert.equal(result.conflicting, true);
  assert.match(result.reason, /8:45 AM IST/);
});

test("once a score exists the pre-match rule no longer applies", () => {
  const result = getLiveState(
    assam({ score: [{ runs: 10, wickets: 0, overs: "3", innings: "assam Inning 1" }] }),
    { now: NOW }
  );

  assert.equal(result.state, "live");
  assert.equal(result.conflicting, false);
});

test("stale data on a pre-match line is not called live", () => {
  const result = getLiveState(
    assam({ lastSeenAt: "2026-10-18T00:30:00.000Z" }),
    { now: NOW }
  );

  assert.equal(result.state, "stale");
});

test("'No resultdue to rain' (missing space) is a completed result", () => {
  assert.equal(getLiveState(rained(), { now: NOW }).state, "completed");
  assert.equal(
    getLiveState(rained({ matchEnded: false }), { now: NOW }).state,
    "completed"
  );
});

test("'wonby' without a space is still a result", () => {
  assert.equal(
    getLiveState(rained({ status: "India wonby 14 runs" }), { now: NOW }).state,
    "completed"
  );
});

test("a normally spaced result and a joined team name still work", () => {
  assert.equal(
    getLiveState(rained({ status: "AustraliaChampions won by 36 runs" }), { now: NOW }).state,
    "completed"
  );
  assert.equal(
    getLiveState(rained({ status: "No result due to rain" }), { now: NOW }).state,
    "completed"
  );
});

test("a rain delay during play is still live", () => {
  const result = getLiveState(
    rained({ status: "Rain delay - play suspended", matchEnded: false, lastSeenAt: "2026-10-17T14:00:00.000Z" }),
    { now: Date.parse("2026-10-17T14:30:00.000Z") }
  );

  assert.equal(result.state, "live");
});

test("announced start is read from the status line", () => {
  assert.equal(getAnnouncedStart(assam()), Date.UTC(2026, 9, 18, 3, 15));
});

test("announced start is ignored when absent, invalid or far from the match date", () => {
  assert.equal(getAnnouncedStart(assam({ status: "Day 1: Stumps" })), null);
  assert.equal(getAnnouncedStart(assam({ status: "Match starts at Oct 18, 27:15 GMT" })), null);
  assert.equal(getAnnouncedStart(assam({ status: "Match starts at Dec 25, 03:15 GMT" })), null);
  assert.equal(getAnnouncedStart({ status: "Match starts at Oct 18, 03:15 GMT" }), null);
});