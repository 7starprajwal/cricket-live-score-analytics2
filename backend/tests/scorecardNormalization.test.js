const test = require("node:test");
const assert = require("node:assert/strict");

const {
  normalizeBatsman,
  normalizeBowler,
  normalizeScorecardInnings,
} = require("../src/services/cricketNormalizer");

const OUT_BATTER = {
  batsman: {
    id: "ada3948d-c879-405d-9672-c91d4778a3b8",
    name: "Yuvraj Samra",
    cricbuzz_id: "1424075",
  },
  dismissal: "catch",
  bowler: { id: "403d0bfc-d571-48c8-b141-26823203f927", name: "Dipendra Singh Airee" },
  catcher: { id: "b49f8069-aaf5-4b28-a1f4-185dd6cf7735", name: "Karan KC" },
  "dismissal-text": "c Karan KC b Dipendra Singh Airee",
  r: 105,
  b: 117,
  "4s": 11,
  "6s": 4,
  sr: 89.74,
};

const NOT_OUT_BATTER = {
  batsman: {
    id: "6f7ed318-9b32-4c62-90f1-16e2f8c6143b",
    name: "Arjun Kumal",
    cricbuzz_id: "22706",
  },
  "dismissal-text": "batting",
  r: 76,
  b: 101,
  "4s": 3,
  "6s": 0,
  sr: 75.25,
};

const BOWLER = {
  bowler: { id: "2060f27b-2fff-4a16-a336-40be93676b81", name: "Nandan Yadav", cricbuzz_id: "12113" },
  o: 6, m: 1, r: 16, w: 0, nb: 0, wd: 1, eco: 2.7,
};

test("nested batter object gives a real name and the real player id", () => {
  const batter = normalizeBatsman(OUT_BATTER);

  assert.equal(batter.name, "Yuvraj Samra");
  assert.equal(batter.id, "ada3948d-c879-405d-9672-c91d4778a3b8");
  assert.equal(batter.cricbuzzId, "1424075");
  assert.equal(batter.runs, 105);
  assert.equal(batter.balls, 117);
  assert.equal(batter.fours, 11);
  assert.equal(batter.sixes, 4);
  assert.equal(batter.strikeRate, 89.74);
});

test("dismissal text, bowler and catcher keep their own names", () => {
  const batter = normalizeBatsman(OUT_BATTER);

  assert.equal(batter.dismissalText, "c Karan KC b Dipendra Singh Airee");
  assert.equal(batter.bowler.name, "Dipendra Singh Airee");
  assert.equal(batter.catcher.name, "Karan KC");
});

test("a batter still batting has no dismissal, only the provider's text", () => {
  const batter = normalizeBatsman(NOT_OUT_BATTER);

  assert.equal(batter.name, "Arjun Kumal");
  assert.equal(batter.dismissal, "");
  assert.equal(batter.dismissalText, "batting");
  assert.equal(batter.bowler, null);
});

test("a plain-string name still works", () => {
  assert.equal(normalizeBatsman({ batsman: "Some Player", r: 4 }).name, "Some Player");
  assert.equal(normalizeBatsman({ name: "Other Player", r: 4 }).name, "Other Player");
});

test("an object is never turned into [object Object]", () => {
  const innings = normalizeScorecardInnings({
    inning: "canada Inning 1",
    batting: [OUT_BATTER, NOT_OUT_BATTER, { batsman: { id: "x" }, r: 1 }],
    bowling: [BOWLER],
    catching: [],
  });

  for (const batter of innings.batting) {
    assert.ok(!String(batter.name).includes("[object"));
  }

  // A nested object without a name yields an empty name, not garbage.
  assert.equal(innings.batting[2].name, "");
});

test("bowler object gives name, id and figures", () => {
  const bowler = normalizeBowler(BOWLER);

  assert.equal(bowler.name, "Nandan Yadav");
  assert.equal(bowler.id, "2060f27b-2fff-4a16-a336-40be93676b81");
  assert.equal(bowler.overs, "6");
  assert.equal(bowler.maidens, 1);
  assert.equal(bowler.runs, 16);
  assert.equal(bowler.economy, 2.7);
  assert.equal(bowler.wides, 1);
});

test("empty provider totals stay missing and are never summed", () => {
  const innings = normalizeScorecardInnings({
    inning: "canada Inning 1",
    batting: [OUT_BATTER, NOT_OUT_BATTER],
    bowling: [BOWLER],
    totals: {},
    extras: {},
  });

  assert.equal(innings.totals.runs, null);
  assert.equal(innings.totals.wickets, null);
  assert.equal(innings.extras.total, null);
  assert.equal(innings.innings, "canada Inning 1");
});

test("provider totals and extras are used when they exist", () => {
  const innings = normalizeScorecardInnings({
    inning: "x Inning 1",
    totals: { runs: 256, wickets: 10, overs: 50 },
    extras: { total: 14 },
  });

  assert.equal(innings.totals.runs, 256);
  assert.equal(innings.totals.wickets, 10);
  assert.equal(innings.totals.overs, "50");
  assert.equal(innings.extras.total, 14);
  assert.equal(normalizeScorecardInnings({ extras: 9 }).extras.total, 9);
});