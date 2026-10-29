const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeProfile } = require("../src/services/playerProfileService");

test("provider fields are mapped and missing ones stay empty", () => {
  const p = normalizeProfile({
    data: { id: "x", name: "A B", role: "Batsman", battingStyle: "Right Handed Bat", playerImg: "https://img.test/a.png" },
  });
  assert.equal(p.name, "A B");
  assert.equal(p.battingStyle, "Right Handed Bat");
  assert.equal(p.bowlingStyle, "");
  assert.equal(p.image, "https://img.test/a.png");
});

test("a non-URL image is dropped and bad input does not throw", () => {
  assert.equal(normalizeProfile({ data: { playerImg: "javascript:alert(1)" } }).image, "");
  assert.doesNotThrow(() => normalizeProfile(null));
});