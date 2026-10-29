const test = require("node:test");
const assert = require("node:assert/strict");

const service = require("../src/services/currentMatchesService");
const {
  mergeUniqueMatches,
  computeCategoryCounts,
} = require("../src/services/matchListUtils");

function makeMatches(count, start = 0) {
  return Array.from({ length: count }, (_, i) => ({
    id: `m${start + i}`,
    name: `Team ${start + i} vs Other ${start + i}, 1st Match, Test Series 2026`,
    status: "Day 2: Stumps",
    matchStarted: true,
    matchEnded: false,
    teams: [`Team ${start + i}`, `Other ${start + i}`],
  }));
}

function page(rows, totalRows, hitsToday = 2) {
  return {
    status: "success",
    data: rows,
    info: { totalRows, hitsToday, hitsLimit: 100 },
  };
}

test("fetches every page up to totalRows", async () => {
  const offsets = [];

  const result = await service.fetchAllPages(async (offset) => {
    offsets.push(offset);
    return offset === 0
      ? page(makeMatches(25), 27)
      : page(makeMatches(2, 25), 27);
  });

  assert.deepEqual(offsets, [0, 25]);
  assert.equal(result.matches.length, 27);
  assert.equal(result.partial, false);
  assert.deepEqual(
    result.pages.map((p) => p.offset),
    [0, 25]
  );
});

test("a failed later page returns partial data, not an error", async () => {
  const result = await service.fetchAllPages(async (offset) => {
    if (offset === 0) return page(makeMatches(25), 27);
    throw new Error("timeout");
  });

  assert.equal(result.matches.length, 25);
  assert.equal(result.partial, true);
  assert.match(result.warning, /25 of 27/);
});

test("a failed first page is thrown so the controller can fall back", async () => {
  await assert.rejects(
    service.fetchAllPages(async () => {
      throw new Error("provider down");
    }),
    /provider down/
  );
});

test("low provider budget stops further pages", async () => {
  const offsets = [];

  const result = await service.fetchAllPages(async (offset) => {
    offsets.push(offset);
    return page(makeMatches(25), 27, 95);
  });

  assert.deepEqual(offsets, [0]);
  assert.equal(result.partial, true);
  assert.match(result.warning, /budget/);
});

test("duplicate matches across pages are removed", async () => {
  const result = await service.fetchAllPages(async (offset) =>
    offset === 0 ? page(makeMatches(25), 27) : page(makeMatches(2, 0), 27)
  );

  assert.equal(result.matches.length, 25);
});

test("page limit protects the request budget", async () => {
  const offsets = [];

  const result = await service.fetchAllPages(async (offset) => {
    offsets.push(offset);
    return page(makeMatches(25, offset), 100000);
  });

  assert.equal(offsets.length, service.MAX_PAGES);
  assert.equal(result.partial, true);
});

test("livePageOffsets picks the pages with the most live matches", () => {
  const done = (id) => ({ id, matchStarted: true, matchEnded: true });
  const live = (id) => ({ id, matchStarted: true, matchEnded: false });

  const offsets = service.livePageOffsets(
    [
      { offset: 0, matches: [done("a"), done("b")] },
      { offset: 25, matches: [live("c"), done("d")] },
      { offset: 50, matches: [live("e"), live("f"), live("g")] },
      { offset: 75, matches: [live("h"), done("i")] },
    ],
    2
  );

  assert.deepEqual(offsets, [50, 25]);
});

test("refreshLivePages fetches only the given offsets and merges by id", async () => {
  const payload = {
    matches: [
      { id: "a", status: "old A" },
      { id: "b", status: "old B" },
      { id: "c", status: "old C" },
    ],
    meta: { totalRows: 3, hitsToday: 10, hitsLimit: 100 },
    fetchedAt: "2026-10-13T10:00:00.000Z",
  };

  const asked = [];

  const result = await service.refreshLivePages(payload, [25], async (offset) => {
    asked.push(offset);
    return page(
      [{ id: "b", name: "B vs X, 1st Match, Series 2026", status: "new B" }],
      3,
      11
    );
  });

  assert.deepEqual(asked, [25]);
  assert.equal(result.updatedMatches.length, 1);
  assert.equal(result.payload.matches.find((m) => m.id === "b").status, "new B");
  assert.equal(result.payload.matches.find((m) => m.id === "a").status, "old A");
  assert.equal(result.payload.matches.length, 3);
  assert.equal(result.payload.meta.hitsToday, 11);
  assert.notEqual(result.payload.fetchedAt, payload.fetchedAt);
});

test("a failed live refresh leaves the payload unchanged", async () => {
  const payload = {
    matches: [{ id: "a", status: "old" }],
    meta: { hitsToday: 10, hitsLimit: 100 },
    fetchedAt: "2026-10-13T10:00:00.000Z",
  };

  const result = await service.refreshLivePages(payload, [25], async () => {
    throw new Error("timeout");
  });

  assert.equal(result.payload, payload);
  assert.equal(result.updatedMatches.length, 0);
});

test("mergeUniqueMatches keeps the first occurrence", () => {
  const merged = mergeUniqueMatches(
    [{ id: "a", status: "first" }],
    [{ id: "a", status: "second" }, { id: "b" }]
  );

  assert.equal(merged.length, 2);
  assert.equal(merged[0].status, "first");
});

test("computeCategoryCounts reflects the actual matches", () => {
  const counts = computeCategoryCounts([
    { category: "international" },
    { category: "other" },
    { category: "other" },
    {},
  ]);

  assert.deepEqual(counts, {
    all: 4,
    international: 1,
    other: 2,
    unclassified: 1,
  });
});