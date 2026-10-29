const test = require("node:test");
const assert = require("node:assert/strict");

const { classifyMatch, getTeamNames } = require("../src/services/matchClassifier");

const INTERNATIONAL = [
  "Hong Kong, China vs Nepal, 19th Match, Group A, ACC Mens Premier Cup, 2026",
  "Hong Kong, China vs Oman, 3rd Place Play-off, ACC Mens Premier Cup, 2026",
  "Hong Kong, China vs United Arab Emirates, 2nd Semi-Final, ACC Mens Premier Cup, 2026",
  "China vs Hong Kong, China, 5th Match, ICC Mens T20 World Cup Asia Sub Regional Qualifier A 2026",
  "Bangladesh vs Sri Lanka, Bronze Medal Match, Asian Games 2026",
  "Pakistan vs India, Gold Medal Match, Asian Games 2026",
  "Japan vs India, One-off T20I, India tour of Japan, 2026",
  "Zimbabwe vs Australia, 3rd ODI, Australia tour of Zimbabwe, 2026",
  "Botswana vs Kenya, 18th Match, Africa Continental Cup 2026",
  "South Korea vs Indonesia, 1st T20I, Indonesia tour of South Korea, 2026",
  "Afghanistan vs Bangladesh, One-off Test, Afghanistan vs Bangladesh in UAE, 2026",
];

const OTHER = [
  "England Lions vs Sri Lanka, 1st T20, England Lions v Sri Lanka",
  "Adelaide Strikers Women vs Perth Scorchers Women, 6th Match",
  "Sydney Sixers Women vs ACT Women, 5th Match, T20 Spring",
  "Hobart Hurricanes Women vs ACT Women, 1st Match, T20 Spring",
  "Western Australia vs Queensland, 9th Match, Australia Domestic One-Day Cup 2026-27",
];

for (const name of INTERNATIONAL) {
  test(`international: ${name}`, () => {
    assert.equal(classifyMatch({ name }).category, "international");
  });
}

for (const name of OTHER) {
  test(`other: ${name}`, () => {
    assert.equal(classifyMatch({ name }).category, "other");
  });
}

test("Hong Kong, China is parsed as one team", () => {
  assert.deepEqual(
    getTeamNames({
      name: "Hong Kong, China vs Maldives, 11th Match, ICC Mens T20 World Cup Asia Sub Regional Qualifier A 2026",
    }),
    ["Hong Kong China", "Maldives"]
  );
});

test("ACC match between national sides has high confidence", () => {
  const result = classifyMatch({
    name: "Hong Kong, China vs Nepal, 19th Match, Group A, ACC Mens Premier Cup, 2026",
  });
  assert.equal(result.confidence, "high");
});

test("domestic franchise sides have high confidence", () => {
  const result = classifyMatch({
    name: "Sydney Thunder Women vs Brisbane Heat Women, 7th Match",
  });
  assert.equal(result.category, "other");
  assert.equal(result.confidence, "high");
});

test("World Championship of Legends is other with high confidence", () => {
  const result = classifyMatch({
    name: "South Africa Champions vs England Champions, 14th Match, World Championship of Legends 2026",
  });
  assert.equal(result.category, "other");
  assert.equal(result.confidence, "high");
});