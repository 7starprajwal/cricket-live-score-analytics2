const test = require("node:test");
const assert = require("node:assert/strict");

const { normalizeDate } = require("../src/services/cricketNormalizer");
const { reinterpretLocalAsUtc } = require("../src/services/currentMatchesService");

// These tests pass on a server in ANY timezone, including IST.

test("a provider value without timezone is read as UTC, not server-local", () => {
  assert.equal(normalizeDate("2026-10-17T06:00:00"), "2026-10-17T06:00:00.000Z");
  assert.equal(normalizeDate("2026-10-11T04:00:00"), "2026-10-11T04:00:00.000Z");
});

test("a space-separated value is also read as UTC", () => {
  assert.equal(normalizeDate("2026-10-17 06:00:00"), "2026-10-17T06:00:00.000Z");
});

test("a value that already has a timezone is not shifted again", () => {
  assert.equal(normalizeDate("2026-10-17T06:00:00Z"), "2026-10-17T06:00:00.000Z");
  assert.equal(normalizeDate("2026-10-17T06:00:00.000Z"), "2026-10-17T06:00:00.000Z");
  assert.equal(normalizeDate("2026-10-17T11:30:00+05:30"), "2026-10-17T06:00:00.000Z");
});

test("normalizing twice gives the same instant (no double conversion)", () => {
  const once = normalizeDate("2026-10-17T06:00:00");
  assert.equal(normalizeDate(once), once);
});

test("empty and invalid values are handled", () => {
  assert.equal(normalizeDate(""), null);
  assert.equal(normalizeDate(null), null);
  assert.equal(normalizeDate("not a date"), "not a date");
});

test("legacy correction rebuilds the original wall-clock value as UTC", () => {
  // Old code did: new Date("2026-10-17T06:00:00") -> local 06:00 instant.
  const legacy = new Date(2026, 9, 17, 6, 0, 0);
  assert.equal(
    reinterpretLocalAsUtc(legacy).toISOString(),
    "2026-10-17T06:00:00.000Z"
  );
});