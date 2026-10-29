import test from "node:test";
import assert from "node:assert/strict";
import {
  annotateMatches,
  countMatches,
  extractMatches,
  filterMatches,
  formatScore,
  getCategory,
  getLiveState,
  getTeams,
  getTeamScoreText,
  getTeamScores,
  groupBySeries,
  mergeMatches,
  sortMatches,
} from "../src/utils/matchUtils.js";

const NOW = Date.parse("2026-10-13T11:30:00.000Z");
const FRESH = "2026-10-13T11:20:00.000Z";

const make = (overrides = {}) => ({
  id: "m1",
  name: "A vs B",
  matchType: "test",
  status: "",
  matchStarted: false,
  matchEnded: false,
  teams: ["A", "B"],
  score: [],
  category: "other",
  dateTimeGMT: FRESH,
  lastSeenAt: FRESH,
  ...overrides,
});

const sc = (runs, wickets, overs, innings) => ({ runs, wickets, overs, innings });

const stateOf = (overrides) => getLiveState(make(overrides), { now: NOW });

test("multi-day Test on Day 5 is live although it did not start today", () => {
  const result = stateOf({
    status: "Day 5: 2nd Session - South Africa need 220 runs",
    matchStarted: true,
    dateTimeGMT: "2026-10-09T02:00:00.000Z",
  });
  assert.equal(result.state, "live");
  assert.equal(result.conflicting, false);
});

test("a break between days is still live", () => {
  assert.equal(
    stateOf({
      status: "Day 4: Stumps - South Africa need 319 runs",
      matchStarted: true,
      dateTimeGMT: "2026-10-09T02:00:00.000Z",
    }).state,
    "live"
  );
});

test("an innings break is still live", () => {
  assert.equal(
    stateOf({
      matchType: "t20",
      status: "Innings Break",
      matchStarted: true,
      dateTimeGMT: "2026-10-13T09:00:00.000Z",
    }).state,
    "live"
  );
});

test("a scheduled date of today does not make a match live", () => {
  assert.equal(
    stateOf({ matchStarted: false, dateTimeGMT: "2026-10-13T14:00:00.000Z" })
      .state,
    "upcoming"
  );

  assert.equal(
    stateOf({
      matchStarted: undefined,
      matchEnded: undefined,
      dateTimeGMT: "2026-10-13T08:00:00.000Z",
    }).state,
    "unknown"
  );
});

test("result text means completed", () => {
  assert.equal(
    stateOf({
      status: "Pakistan won by 82 runs",
      matchStarted: true,
      matchEnded: true,
    }).state,
    "completed"
  );
});

test("ended flag with in-progress text is live and marked conflicting", () => {
  const result = stateOf({
    status: "Day 2: Stumps - Andhra lead by 57 runs",
    matchStarted: true,
    matchEnded: true,
    dateTimeGMT: "2026-10-10T22:30:00.000Z",
  });
  assert.equal(result.state, "live");
  assert.equal(result.conflicting, true);
});

test("data not refreshed recently is stale, not live", () => {
  const result = stateOf({
    status: "Day 2: Stumps",
    matchStarted: true,
    dateTimeGMT: "2026-10-12T22:30:00.000Z",
    lastSeenAt: "2026-10-13T06:00:00.000Z",
  });
  assert.equal(result.state, "stale");
});

test("a Test older than its maximum length is stale", () => {
  assert.equal(
    stateOf({
      status: "Day 2: Stumps",
      matchStarted: true,
      dateTimeGMT: "2026-10-01T04:00:00.000Z",
    }).state,
    "stale"
  );
});

test("a T20 flagged live for days is stale", () => {
  assert.equal(
    stateOf({
      matchType: "t20",
      status: "Innings Break",
      matchStarted: true,
      dateTimeGMT: "2026-10-10T10:00:00.000Z",
    }).state,
    "stale"
  );
});

test("a past scheduled start that never began is unverified", () => {
  assert.equal(
    stateOf({ matchStarted: false, dateTimeGMT: "2026-10-13T01:00:00.000Z" })
      .state,
    "unknown"
  );
});

test("category falls back to other", () => {
  assert.equal(getCategory({ category: "international" }), "international");
  assert.equal(getCategory({}), "other");
  assert.equal(getCategory(null), "other");
});

test("mergeMatches prefers provider data and stamps freshness", () => {
  const merged = mergeMatches(
    [
      { id: "a", status: "old", lastSyncedAt: "2026-10-13T03:00:00.000Z" },
      { id: "b", status: "stored only", lastSyncedAt: "2026-10-13T03:00:00.000Z" },
    ],
    [{ id: "a", status: "new" }],
    { providerFetchedAt: FRESH }
  );

  assert.equal(merged.length, 2);

  const a = merged.find((m) => m.id === "a");
  const b = merged.find((m) => m.id === "b");

  assert.equal(a.status, "new");
  assert.equal(a.lastSeenAt, FRESH);
  assert.equal(b.lastSeenAt, "2026-10-13T03:00:00.000Z");
});

test("combined-label innings go to the only team without a clean label, marked inferred", () => {
  const match = make({
    teams: ["South Africa", "Australia"],
    score: [
      sc(390, 10, "137.2", "australia Inning 1"),
      sc(284, 10, "78", "South Africa,Australia Inning 1"),
      sc(314, 6, "58", "australia Inning 2"),
      sc(201, 8, "84.5", "South Africa,Australia Inning 2"),
    ],
  });

  const parts = getTeamScores(match);
  const [southAfrica, australia] = parts.teams;

  assert.equal(parts.unassigned.length, 0);
  assert.equal(southAfrica.inferred.length, 2);
  assert.equal(australia.inferred.length, 0);
  assert.equal(
    getTeamScoreText(southAfrica, parts, "live"),
    "284/10 78 ov & 201/8 84.5 ov"
  );
  assert.equal(
    getTeamScoreText(australia, parts, "live"),
    "390/10 137.2 ov & 314/6 58 ov"
  );
});

test("Afghanistan v Bangladesh: elimination agrees with the chase arithmetic", () => {
  const match = make({
    teams: ["Afghanistan", "Bangladesh"],
    score: [
      sc(346, 10, "92.3", "bangladesh Inning 1"),
      sc(240, 10, "89.1", "Afghanistan,Bangladesh Inning 1"),
      sc(372, 7, "105.2", "bangladesh Inning 2"),
      sc(288, 7, "119.4", "Afghanistan,Bangladesh Inning 2"),
    ],
  });

  const parts = getTeamScores(match);

  assert.equal(parts.unassigned.length, 0);
  assert.equal(
    getTeamScoreText(parts.teams[0], parts, "live"),
    "240/10 89.1 ov & 288/7 119.4 ov"
  );
  // target = 346 + 372 - 240 + 1; the match status says 191 more are needed
  assert.equal(346 + 372 - 240 + 1, 288 + 191);
});

test("no inference when neither team has a clean label", () => {
  const match = make({
    teams: ["A", "B"],
    score: [sc(100, 3, "20", "A,B Inning 1"), sc(90, 2, "18", "A,B Inning 2")],
  });
  const parts = getTeamScores(match);
  assert.equal(parts.unassigned.length, 2);
  assert.equal(parts.teams[0].inferred.length, 0);
});

test("a limited-overs match never infers more than one innings", () => {
  const match = make({
    matchType: "odi",
    teams: ["A", "B"],
    score: [
      sc(250, 5, "50", "B Inning 1"),
      sc(100, 2, "20", "A,B Inning 1"),
      sc(50, 1, "10", "A,B Inning 2"),
    ],
  });
  const parts = getTeamScores(match);
  assert.equal(parts.unassigned.length, 2);
});

test("a missing second team is rebuilt from the match name", () => {
  assert.deepEqual(
    getTeams({
      name: "Hong Kong, China vs Maldives, 11th Match, ICC Mens T20 World Cup Asia Sub Regional Qualifier B 2026",
      teams: ["Hong Kong"],
    }),
    ["Hong Kong, China", "Maldives"]
  );
});

test("groupBySeries puts international series first", () => {
  const groups = groupBySeries([
    { id: "1", seriesName: "Ranji Trophy", category: "other" },
    { id: "2", seriesName: "Ranji Trophy", category: "other" },
    { id: "3", seriesName: "Test series", category: "international" },
    { id: "4", category: "other" },
  ]);

  assert.equal(groups[0].title, "Test series");
  assert.equal(groups[1].matches.length, 2);
  assert.equal(groups.at(-1).title, "Other fixtures");
});

test("a missing score is shown as a dash, never as zero", () => {
  assert.equal(formatScore({ runs: null }), "—");
  assert.equal(formatScore(undefined), "—");
  assert.equal(formatScore({ runs: 0, wickets: 0, overs: "" }), "0/0");
});

test("counts are faceted and match the filtered results", () => {
  const list = annotateMatches(
    [
      make({ id: "1", category: "international", matchStarted: true, status: "Day 2: Stumps" }),
      make({ id: "2", category: "other", matchStarted: true, status: "Day 2: Stumps" }),
      make({ id: "3", category: "international", matchStarted: true, matchEnded: true, status: "India won by 5 wkts" }),
      make({ id: "4", category: "other", matchStarted: false, dateTimeGMT: "2026-10-14T05:00:00.000Z" }),
    ],
    { now: NOW }
  );

  const all = countMatches(list, { category: "all", status: "all" });
  assert.deepEqual(all.category, { all: 4, international: 2, other: 2 });
  assert.deepEqual(all.status, { all: 4, live: 2, upcoming: 1, completed: 1, review: 0 });

  const liveOnly = countMatches(list, { category: "all", status: "live" });
  assert.deepEqual(liveOnly.category, { all: 2, international: 1, other: 1 });

  const international = countMatches(list, { category: "international", status: "all" });
  assert.deepEqual(international.status, { all: 2, live: 1, upcoming: 0, completed: 1, review: 0 });

  assert.equal(
    filterMatches(list, { category: "international", status: "live" }).length,
    international.status.live
  );
});

test("international live matches sort before other live matches", () => {
  const list = annotateMatches(
    [
      make({ id: "other", category: "other", matchStarted: true, status: "Day 2: Stumps", dateTimeGMT: "2026-10-12T22:30:00.000Z" }),
      make({ id: "intl", category: "international", matchStarted: true, status: "Day 5: 2nd Session", dateTimeGMT: "2026-10-09T02:00:00.000Z" }),
    ],
    { now: NOW }
  );

  assert.equal(sortMatches(list)[0].id, "intl");
});

test("annotateMatches does not mutate its input", () => {
  const input = make({ matchStarted: true, status: "Day 2: Stumps" });
  const copy = JSON.stringify(input);
  annotateMatches([input], { now: NOW });
  assert.equal(JSON.stringify(input), copy);
});

test("extractMatches reads the backend envelope", () => {
  assert.equal(
    extractMatches({ success: true, data: { matches: [{ id: 1 }, { id: 2 }] } })
      .length,
    2
  );
  assert.deepEqual(extractMatches(null), []);
});