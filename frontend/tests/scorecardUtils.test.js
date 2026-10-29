import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanInningsLabel,
  findInningsTotal,
  formatInningsTotal,
  resolveInningsTeams,
} from "../src/utils/scorecardUtils.js";

const CANADA_NEPAL_SCORES = [
  { runs: 256, wickets: 10, overs: "50", innings: "canada Inning 1" },
  { runs: 216, wickets: 7, overs: "44.1", innings: "Canada,Nepal Inning 1" },
];

test("totals come from the provider match score, matched by label", () => {
  const first = findInningsTotal({ innings: "canada Inning 1", totals: { runs: null } }, CANADA_NEPAL_SCORES);
  const second = findInningsTotal({ innings: "Canada,Nepal Inning 1", totals: { runs: null } }, CANADA_NEPAL_SCORES);

  assert.equal(formatInningsTotal(first), "256/10 (50 ov)");
  assert.equal(formatInningsTotal(second), "216/7 (44.1 ov)");
});

test("provider innings totals are preferred when present", () => {
  const total = findInningsTotal(
    { innings: "canada Inning 1", totals: { runs: 300, wickets: 5, overs: "40" } },
    CANADA_NEPAL_SCORES
  );
  assert.equal(formatInningsTotal(total), "300/5 (40 ov)");
});

test("a missing total is never calculated from batting rows", () => {
  const innings = {
    innings: "unknown Inning 1",
    totals: { runs: null },
    batting: [{ runs: 40 }, { runs: 36 }, { runs: 14 }],
  };

  assert.equal(findInningsTotal(innings, CANADA_NEPAL_SCORES), null);
  assert.equal(findInningsTotal(innings, []), null);
  assert.equal(formatInningsTotal(null), "");
});

test("a total without overs omits the overs part", () => {
  assert.equal(formatInningsTotal({ runs: 100, wickets: 3, overs: "" }), "100/3");
});

test("Canada v Nepal: the garbled second innings is given to Nepal, marked inferred", () => {
  const resolved = resolveInningsTeams(
    [{ innings: "canada Inning 1" }, { innings: "Canada,Nepal Inning 1" }],
    ["Canada", "Nepal"],
    "odi"
  );

  assert.deepEqual(resolved[0], { name: "Canada", inferred: false, number: 1 });
  assert.deepEqual(resolved[1], { name: "Nepal", inferred: true, number: 1 });
});

test("Test match: both combined innings go to the team with no clean label", () => {
  const resolved = resolveInningsTeams(
    [
      { innings: "australia Inning 1" },
      { innings: "South Africa,Australia Inning 1" },
      { innings: "australia Inning 2" },
      { innings: "South Africa,Australia Inning 2" },
    ],
    ["South Africa", "Australia"],
    "test"
  );

  assert.deepEqual(resolved.map((r) => r.name), [
    "Australia",
    "South Africa",
    "Australia",
    "South Africa",
  ]);
  assert.deepEqual(resolved.map((r) => r.inferred), [false, true, false, true]);
});

test("ambiguous labels are not guessed", () => {
  const resolved = resolveInningsTeams(
    [{ innings: "A,B Inning 1" }, { innings: "A,B Inning 2" }],
    ["A", "B"],
    "odi"
  );

  assert.equal(resolved[0].inferred, false);
  assert.equal(resolved[0].name, "A,B");
});

test("label cleaning removes only the innings suffix", () => {
  assert.equal(cleanInningsLabel("canada Inning 1"), "canada");
  assert.equal(cleanInningsLabel("Canada,Nepal Inning 2"), "Canada,Nepal");
});