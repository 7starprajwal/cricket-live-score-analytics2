import test from "node:test";
import assert from "node:assert/strict";
import {
  describeToss,
  parseMatchTitle,
  playersFromScorecard,
} from "../src/utils/matchInfoUtils.js";

test("title gives stage and series", () => {
  assert.deepEqual(
    parseMatchTitle("Bangladesh vs Zimbabwe, 1st Match, ODI Tri-Nation Series in UAE, 2026"),
    { stage: "1st Match", series: "ODI Tri-Nation Series in UAE, 2026" }
  );
  assert.deepEqual(
    parseMatchTitle("Andhra vs Karnataka, Elite Group B, Ranji Trophy Elite 2026-27"),
    { stage: "Elite Group B", series: "Ranji Trophy Elite 2026-27" }
  );
});

test("a comma inside Hong Kong, China does not break the title", () => {
  assert.deepEqual(
    parseMatchTitle("Hong Kong, China vs Nepal, 19th Match, Group A, ACC Mens Premier Cup, 2026"),
    { stage: "19th Match, Group A", series: "ACC Mens Premier Cup, 2026" }
  );
});

test("a title without enough parts gives nothing", () => {
  assert.deepEqual(parseMatchTitle("A vs B, 1st Match"), { stage: "", series: "" });
  assert.deepEqual(parseMatchTitle(""), { stage: "", series: "" });
});

test("toss: winner matched to the team name, batting first known", () => {
  const toss = describeToss(
    { tossWinner: "zimbabwe", tossChoice: "bat" },
    ["Bangladesh", "Zimbabwe"]
  );

  assert.equal(toss.available, true);
  assert.equal(toss.winner, "Zimbabwe");
  assert.equal(toss.decision, "bat");
  assert.equal(toss.battingFirst, "Zimbabwe");
  assert.equal(toss.text, "Zimbabwe won the toss and chose to bat");
});

test("toss: choosing to bowl means the other team bats first", () => {
  const toss = describeToss(
    { tossWinner: "Nepal", tossChoice: "bowl" },
    ["Canada", "Nepal"]
  );
  assert.equal(toss.battingFirst, "Canada");
});

test("toss: unknown winner or missing toss is not guessed", () => {
  assert.equal(describeToss({}, ["A", "B"]).available, false);

  const odd = describeToss({ tossWinner: "Somebody", tossChoice: "bowl" }, ["A", "B"]);
  assert.equal(odd.winner, "Somebody");
  assert.equal(odd.battingFirst, "");
});

test("scorecard players are grouped by team with the batters at the crease", () => {
  const scorecard = [
    {
      innings: "zimbabwe Inning 1",
      batting: [
        { id: "z1", name: "Brian Bennett", dismissalText: "lbw b Taskin Ahmed" },
        { id: "z2", name: "Ben Curran", dismissalText: "batting" },
      ],
      bowling: [{ id: "b1", name: "Taskin Ahmed" }],
    },
  ];

  const groups = playersFromScorecard(scorecard, ["Bangladesh", "Zimbabwe"], "odi");
  const bangladesh = groups.find((g) => g.name === "Bangladesh");
  const zimbabwe = groups.find((g) => g.name === "Zimbabwe");

  assert.deepEqual(bangladesh.players.map((p) => p.name), ["Taskin Ahmed"]);
  assert.equal(bangladesh.players[0].bowled, true);
  assert.deepEqual(zimbabwe.players.map((p) => p.name), ["Brian Bennett", "Ben Curran"]);
  assert.equal(zimbabwe.players[0].atCrease, false);
  assert.equal(zimbabwe.players[1].atCrease, true);
  assert.equal(zimbabwe.players[1].id, "z2");
});

test("an innings whose team is uncertain adds no players", () => {
  const groups = playersFromScorecard(
    [{ innings: "A,B Inning 1", batting: [{ id: "x", name: "X" }], bowling: [] },
     { innings: "A,B Inning 2", batting: [{ id: "y", name: "Y" }], bowling: [] }],
    ["A", "B"],
    "odi"
  );
  assert.equal(groups.every((g) => g.players.length === 0), true);
});

test("fewer than two teams gives no groups", () => {
  assert.deepEqual(playersFromScorecard([{ innings: "x" }], ["A"], "odi"), []);
});