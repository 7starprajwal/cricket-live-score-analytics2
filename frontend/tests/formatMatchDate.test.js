import test from "node:test";
import assert from "node:assert/strict";
import { formatIst, formatMatchDate } from "../src/utils/matchUtils.js";

// These tests do not depend on the timezone of the computer running them.

test("UTC instant is shown in IST with the IST label", () => {
  assert.equal(
    formatMatchDate({ dateTimeGMT: "2026-10-17T06:00:00.000Z" }),
    "17 Oct 2026, 11:30 AM IST"
  );
});

test("Ranji start 04:00 UTC is 9:30 AM IST", () => {
  assert.equal(
    formatMatchDate({ dateTimeGMT: "2026-10-11T04:00:00.000Z" }),
    "11 Oct 2026, 9:30 AM IST"
  );
});

test("a zone-less provider value is read as UTC, not shifted twice", () => {
  assert.equal(
    formatMatchDate({ dateTimeGMT: "2026-10-17T06:00:00" }),
    "17 Oct 2026, 11:30 AM IST"
  );
  assert.equal(
    formatMatchDate({ dateTimeGMT: "2026-10-17T06:00:00" }),
    formatMatchDate({ dateTimeGMT: "2026-10-17T06:00:00.000Z" })
  );
});

test("an explicit offset is respected", () => {
  assert.equal(
    formatMatchDate({ dateTimeGMT: "2026-10-17T11:30:00+05:30" }),
    "17 Oct 2026, 11:30 AM IST"
  );
});

test("a time that crosses midnight moves to the next IST day", () => {
  assert.equal(
    formatIst("2026-10-16T19:30:00.000Z"),
    "17 Oct 2026, 1:00 AM IST"
  );
  assert.equal(
    formatIst("2026-10-16T18:30:00.000Z"),
    "17 Oct 2026, 12:00 AM IST"
  );
  assert.equal(
    formatIst("2026-10-16T18:29:00.000Z"),
    "16 Oct 2026, 11:59 PM IST"
  );
});

test("afternoon times use PM", () => {
  assert.equal(
    formatIst("2026-10-16T07:00:00.000Z"),
    "16 Oct 2026, 12:30 PM IST"
  );
});

test("a date-only value never invents a time of day", () => {
  assert.equal(
    formatMatchDate({ date: "2026-10-17" }),
    "17 Oct 2026 (time not provided)"
  );
});

test("missing or invalid values are handled", () => {
  assert.equal(formatMatchDate({}), "Date unavailable");
  assert.equal(formatMatchDate(null), "Date unavailable");
  assert.equal(formatIst("garbage"), "");
});

test("cards and the match page show the same text for the same match", () => {
  const fromDatabase = { dateTimeGMT: "2026-10-17T06:00:00.000Z", date: "2026-10-17" };
  const fromProviderRaw = { dateTimeGMT: "2026-10-17T06:00:00", date: "2026-10-17" };

  assert.equal(formatMatchDate(fromDatabase), formatMatchDate(fromProviderRaw));
});