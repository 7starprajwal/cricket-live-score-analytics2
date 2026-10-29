const test = require("node:test");
const assert = require("node:assert/strict");

const {
  classifyMatch,
  parseSeriesName,
} = require("../src/services/matchClassifier");
const { normalizeMatchType } = require("../src/services/cricketNormalizer");

// Names copied from the real stored matches.
const CASES = [
  ["South Africa vs Australia, 1st Test, Australia tour of South Africa, 2026", "international"],
  ["India vs West Indies, 1st T20I, West Indies tour of India, 2026", "international"],
  ["India vs West Indies, 3rd ODI, West Indies tour of India, 2026", "international"],
  ["Pakistan vs Sri Lanka, 2nd T20I, Sri Lanka tour of Pakistan, 2026", "international"],
  ["India Women vs Bangladesh Women, Semi Final 1 (A1 v B2), Womens Asia Cup 2026", "international"],
  ["Sri Lanka Women vs Pakistan Women, Semi Final 2 (B1 v A2), Womens Asia Cup 2026", "international"],
  ["Malaysia Women vs Samoa Women, 1st Match, Malaysia Womens T20I Tri-Series 2026", "international"],
  ["Bahrain vs Bhutan, 5th Match, ICC Mens T20 World Cup Asia Sub Regional Qualifier A 2026", "international"],
  ["Kuwait vs Qatar, 3rd Match, ICC Mens T20 World Cup Asia Sub Regional Qualifier A 2026", "international"],
  ["Andhra vs Karnataka, Elite Group B, Ranji Trophy Elite 2026-27", "other"],
  ["Gujarat vs Odisha, Elite Group C, Ranji Trophy Elite 2026-27", "other"],
  ["Mizoram vs Manipur, Plate, Ranji Trophy Plate 2026-27", "other"],
  ["New South Wales vs Tasmania, 2nd Match, Sheffield Shield 2026-27", "other"],
  ["India A vs Australia A, 1st unofficial ODI, Australia A tour of India 2026", "other"],
  ["India U19 vs Australia U19, 2nd unofficial Test, Australia U19 tour of India 2026", "other"],
  ["Cricket South Africa Invitation XI vs Australia, 2 Days Warm-Up Match, Australia tour of South Africa, 2026", "other"],
];

for (const [name, expected] of CASES) {
  test(`${expected}: ${name}`, () => {
    assert.equal(classifyMatch({ name }).category, expected);
  });
}

test("provider team list is used when present", () => {
  const result = classifyMatch({
    name: "Something unusual",
    teams: ["India", "Australia"],
  });
  assert.equal(result.category, "international");
  assert.equal(result.confidence, "medium");
});

test("no deciding signal falls back to other with low confidence", () => {
  const result = classifyMatch({ name: "Foo CC vs Bar CC, Final" });
  assert.equal(result.category, "other");
  assert.equal(result.confidence, "low");
});

test("a domestic format never makes a match international", () => {
  const result = classifyMatch({
    name: "Mumbai vs Chandigarh, Elite Group D, Ranji Trophy Elite 2026-27",
    matchType: "test",
  });
  assert.equal(result.category, "other");
});

test("tour of with unlisted nations is international, medium confidence", () => {
  const result = classifyMatch({
    name: "Chile vs Argentina, 1st T20, Argentina tour of Chile, 2026",
  });
  assert.equal(result.category, "international");
  assert.equal(result.confidence, "medium");
});

test("legends league between national names is not international", () => {
  const result = classifyMatch({
    name: "India vs Pakistan, 1st Match, Legends League 2026",
  });
  assert.equal(result.category, "other");
});

test("parseSeriesName keeps a trailing year with its series", () => {
  assert.equal(
    parseSeriesName("Pakistan vs Sri Lanka, 1st T20I, Sri Lanka tour of Pakistan, 2026"),
    "Sri Lanka tour of Pakistan, 2026"
  );
  assert.equal(
    parseSeriesName("Andhra vs Karnataka, Elite Group B, Ranji Trophy Elite 2026-27"),
    "Ranji Trophy Elite 2026-27"
  );
  assert.equal(parseSeriesName("A vs B, 1st Match"), "");
});

test("normalizeMatchType does not read Odisha as ODI", () => {
  assert.equal(
    normalizeMatchType({
      name: "Gujarat vs Odisha, Elite Group C, Ranji Trophy Elite 2026-27",
      matchType: "test",
    }),
    "test"
  );
});

test("normalizeMatchType still detects real formats", () => {
  assert.equal(normalizeMatchType({ name: "A vs B, 1st Test, X tour of Y" }), "test");
  assert.equal(normalizeMatchType({ name: "A vs B, 1st T20I, X tour of Y" }), "t20");
  assert.equal(normalizeMatchType({ name: "A vs B, 3rd ODI, X tour of Y" }), "odi");
  assert.equal(normalizeMatchType({ name: "A vs B", matchType: "odi" }), "odi");
  assert.equal(normalizeMatchType({ name: "A vs B" }), "unknown");
});