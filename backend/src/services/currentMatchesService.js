"use strict";

const cricketApiService = require("./cricketApiService");
const cricketNormalizer = require("./cricketNormalizer");
const cache = require("./cricketCacheService");
const Match = require("../models/Match");
const { enrichMatch } = require("./matchClassifier");
const { mergeUniqueMatches } = require("./matchListUtils");

function positiveInt(value, fallback) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

const FRESH_KEY = "cricket:current-matches:v2";
const LAST_GOOD_KEY = "cricket:current-matches:last-good";

// Full refresh: ~173 rows = 7 pages = 7 provider hits.
const FRESH_TTL_SECONDS = positiveInt(
  process.env.CURRENT_MATCHES_TTL_SECONDS,
  3600
);
// Live refresh: only the pages that held live matches.
const LIVE_REFRESH_MS =
  positiveInt(process.env.LIVE_REFRESH_SECONDS, 600) * 1000;
const MAX_LIVE_PAGES = positiveInt(process.env.LIVE_REFRESH_MAX_PAGES, 2);

const LAST_GOOD_TTL_SECONDS = 24 * 60 * 60;
const MAX_PAGES = positiveInt(process.env.CURRENT_MATCHES_MAX_PAGES, 10);
const BUDGET_RESERVE = 10;
const BUDGET_MEMORY_MS = 30 * 60 * 1000;

// Marks rows whose dateTimeGMT was parsed as UTC (see Match.js).
const TIME_MODEL = 2;

let inFlight = null;
let liveInFlight = null;
let liveFailure = null;
let lastKnownBudget = { hitsToday: 0, hitsLimit: 0, at: 0 };
let backfillPromise = null;

let knownPages = [];
let nextPage = 0;

// Reserve a discovery slot for newly listed matches, even on a quiet day.
function refreshOffsets(pages, cursor, now = Date.now(), limit = MAX_LIVE_PAGES) {
  if (!pages.length) return [0];
  const due = pages.filter(p => p.matches.some(m => {
    const elapsed = now - Date.parse(m.dateTimeGMT);
    return !m.matchStarted && !m.matchEnded && elapsed >= -600000 && elapsed < 3*3600000;
  })).map(p => p.offset);
  const ranked = livePageOffsets(pages, pages.length);
  const discovery = pages[(limit === 1 ? Math.floor(cursor/2) : cursor) % pages.length].offset;
  const priority = [...new Set([...due, ...ranked])];
  if(limit === 1) return [cursor % 2 ? discovery : priority[0] ?? discovery];
  return [...new Set([...priority.slice(0,limit-1), discovery, ...priority, 0])].slice(0, limit);
}
let liveRefreshedAt = 0;
let fullFetchedAtMs = 0;

/* ---------------- provider request budget ---------------- */

function recordBudget(meta = {}) {
  lastKnownBudget = {
    hitsToday: Number(meta.hitsToday) || 0,
    hitsLimit: Number(meta.hitsLimit) || 0,
    at: Date.now(),
  };
}

function isBudgetLow(meta = {}) {
  const limit = Number(meta.hitsLimit) || 0;
  const used = Number(meta.hitsToday) || 0;
  return limit > 0 && limit - used <= BUDGET_RESERVE;
}

function budgetBlocked() {
  return (
    Date.now() - lastKnownBudget.at < BUDGET_MEMORY_MS &&
    isBudgetLow(lastKnownBudget)
  );
}

/* ---------------- paginated provider fetch ---------------- */

async function fetchAllPages(fetchPage = cricketApiService.getCurrentMatches) {
  const first = cricketNormalizer.normalizeCurrentMatches(await fetchPage(0));
  recordBudget(first.meta);

  const lists = [first.matches];
  const pages = [{ offset: 0, matches: first.matches }];
  const totalRows = first.meta.totalRows;

  let loaded = first.matches.length;
  let pagesFetched = 1;
  let meta = first.meta;
  let partial = false;
  let warning = "";
  let retryAfter = 0;

  while (loaded < totalRows) {
    if (pagesFetched >= MAX_PAGES) {
      partial = true;
      warning = `Only ${loaded} of ${totalRows} matches were loaded (page limit reached).`;
      break;
    }

    if (isBudgetLow(meta)) {
      partial = true;
      warning = `Only ${loaded} of ${totalRows} matches were loaded to protect the provider's daily request budget.`;
      break;
    }

    let next;

    try {
      next = cricketNormalizer.normalizeCurrentMatches(
        await fetchPage(loaded)
      );
    } catch (error) {
      console.error("Current matches: later page failed:", error.message);
      partial = true;
      retryAfter = Number(error.retryAfter) || 300;
      warning = (error.code === "CRICKET_PROVIDER_COOLDOWN" ? error.message + " " : "") +
        `Only ${loaded} of ${totalRows} matches were received. Some matches may be missing.`;
      break;
    }

    if (next.matches.length === 0) {
      partial = true;
      warning = `Only ${loaded} of ${totalRows} matches were returned by the provider.`;
      break;
    }

    lists.push(next.matches);
    pages.push({ offset: loaded, matches: next.matches });
    loaded += next.matches.length;
    pagesFetched += 1;
    meta = next.meta;
    recordBudget(meta);
  }

  return {
    matches: mergeUniqueMatches(...lists),
    meta,
    partial,
    warning,
    retryAfter,
    pages,
  };
}

/* ---------------- live-page selection and refresh ---------------- */

const isLiveFlag = (match) =>
  match.matchStarted === true && match.matchEnded !== true;

/** Offsets of the pages holding the most live matches (max `limit`). */
function livePageOffsets(pages = [], limit = MAX_LIVE_PAGES) {
  return pages
    .map((page) => ({
      offset: page.offset,
      live: page.matches.filter(isLiveFlag).length,
    }))
    .filter((page) => page.live > 0)
    .sort((a, b) => b.live - a.live)
    .slice(0, limit)
    .map((page) => page.offset);
}

/**
 * Re-fetches only the given page offsets and merges the rows into the
 * payload by match id. Never throws; on any failure the payload is
 * returned unchanged.
 */
async function refreshLivePages(
  payload,
  offsets,
  fetchPage = cricketApiService.getCurrentMatches
) {
  const updated = new Map();
  const refreshedPages = [];
  let failure = null;
  let meta = payload.meta || {};

  for (const offset of offsets) {
    if (isBudgetLow(meta)) break;

    try {
      const page = cricketNormalizer.normalizeCurrentMatches(
        await fetchPage(offset)
      );
      recordBudget(page.meta);
      meta = {
        ...meta,
        hitsToday: page.meta.hitsToday,
        hitsLimit: page.meta.hitsLimit,
      };

      refreshedPages.push({offset, matches:page.matches});
      for (const match of page.matches.map(enrichMatch)) {
        match.lastSeenAt = new Date().toISOString();
        updated.set(String(match.id), match);
      }
    } catch (error) {
      failure = error;
      console.error("Live page refresh failed:", error.message);
      break;
    }
  }

  if (failure) return { payload, updatedMatches: [], failure };
  if (updated.size === 0) return { payload, updatedMatches: [] };

  const known = new Set();
  const matches = payload.matches.map((match) => {
    const key = String(match.id);
    known.add(key);
    return updated.get(key) || match;
  });

  for (const [key, match] of updated) {
    if (!known.has(key)) matches.push(match);
  }

  return {
    payload: {
      ...payload,
      matches,
      meta,
      fetchedAt: new Date().toISOString(),
    },
    refreshedPages,
    updatedMatches: Array.from(updated.values()),
  };
}

/* ---------------- database sync ---------------- */

async function syncToDatabase(matches) {
  const now = new Date();

  const operations = matches
    .filter((match) => match.id)
    .map((match) => {
      const parsed = match.dateTimeGMT ? new Date(match.dateTimeGMT) : null;
      const dateTimeGMT =
        parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;

      return {
        updateOne: {
          filter: { matchId: match.id },
          update: {
            $set: {
              matchId: match.id,
              name: match.name,
              matchType: match.matchType,
              status: match.status,
              venue: match.venue,
              date: match.date,
              dateTimeGMT,
              timeModel: TIME_MODEL,
              teams: match.teams,
              teamInfo: match.teamInfo,
              score: match.score,
              seriesId: match.seriesId,
              seriesName: match.seriesName,
              category: match.category,
              categoryReason: match.categoryReason,
              categoryConfidence: match.categoryConfidence,
              fantasyEnabled: match.fantasyEnabled,
              bbbEnabled: match.bbbEnabled,
              hasSquad: match.hasSquad,
              matchStarted: match.matchStarted,
              matchEnded: match.matchEnded,
              lastSyncedAt: now,
            },
          },
          upsert: true,
        },
      };
    });

  if (operations.length === 0) return;

  try {
    await Match.bulkWrite(operations, { ordered: false });
  } catch (error) {
    console.error("Current matches MongoDB sync failed:", error.message);
  }
}

/* ---------------- provider refresh ---------------- */

async function refreshFromProvider() {
  const { matches, meta, partial, warning, pages, retryAfter } = await fetchAllPages();
  const seen = new Date().toISOString();
  const enriched = matches.map(m => ({...enrichMatch(m),lastSeenAt:seen}));

  const payload = {
    matches: enriched,
    meta,
    fetchedAt: new Date().toISOString(),
    partial,
    retryPending: Boolean(retryAfter),
    warning,
  };

  await syncToDatabase(enriched);

  liveFailure = null;
  fullFetchedAtMs = Date.now();
  liveRefreshedAt = fullFetchedAtMs;
  knownPages = pages;
  nextPage = 0;

  cache.set(FRESH_KEY, payload, retryAfter || FRESH_TTL_SECONDS);

  // A partial result must not replace a complete last-known-good copy.
  if (!partial || !cache.get(LAST_GOOD_KEY)) {
    cache.set(LAST_GOOD_KEY, payload, LAST_GOOD_TTL_SECONDS);
  }

  return payload;
}

/** Runs the cheap live-page refresh when it is due. */
async function maybeRefreshLive(fresh) {
  if (liveInFlight) return liveInFlight;
  if (
    fresh.retryPending ||
    Date.now() - liveRefreshedAt < LIVE_REFRESH_MS ||
    budgetBlocked()
  ) {
    if (liveFailure) throw liveFailure;
    return fresh;
  }

  if (!liveInFlight) {
    // Set first so a failing provider is not retried on every request.
    liveRefreshedAt = Date.now();

    liveInFlight = (async () => {
      const offsets = refreshOffsets(knownPages, nextPage);
      const result = await refreshLivePages(fresh, offsets);

      if (!result.updatedMatches.length) {
        liveFailure = result.failure || new Error("No current scores received");
        liveRefreshedAt = Date.now() - LIVE_REFRESH_MS +
          Math.min(LIVE_REFRESH_MS, (liveFailure.retryAfter || 60) * 1000);
        throw liveFailure;
      }
      liveFailure = null;

      nextPage++;
      for (const page of result.refreshedPages) {
        const idx = knownPages.findIndex(p => p.offset === page.offset);
        if (idx >= 0) knownPages[idx] = page;
      }
      await syncToDatabase(result.updatedMatches);

      const remaining = Math.max(
        1,
        FRESH_TTL_SECONDS - Math.floor((Date.now() - fullFetchedAtMs) / 1000)
      );

      cache.set(FRESH_KEY, result.payload, remaining);
      if (!result.payload.partial) cache.set(LAST_GOOD_KEY, result.payload, LAST_GOOD_TTL_SECONDS);

      return result.payload;
    })().finally(() => {
      liveInFlight = null;
    });
  }

  return liveInFlight;
}

async function getCurrentMatches() {
  const fresh = cache.get(FRESH_KEY);

  if (fresh) {
    const current = await maybeRefreshLive(fresh);
    const cached = current === fresh;

    return {
      ...current,
      cached,
      source: cached ? "provider-cache" : "provider-live-refresh",
    };
  }

  if (budgetBlocked()) {
    const error = new Error("Provider daily request budget nearly exhausted");
    error.code = "BUDGET_LOW";
    throw error;
  }

  if (!inFlight) {
    inFlight = refreshFromProvider().finally(() => {
      inFlight = null;
    });
  }

  const payload = await inFlight;
  return { ...payload, cached: false, source: "provider" };
}

function getLastGood() {
  return cache.get(LAST_GOOD_KEY) || null;
}

/* ---------------- database helpers ---------------- */

function toApiMatch(doc) {
  const match = { ...doc, id: doc.matchId };
  return match.category ? match : enrichMatch(match);
}

async function getDatabaseFallback() {
  const docs = await Match.find({})
    .sort({ dateTimeGMT: -1 })
    .limit(100)
    .lean();

  const newest = docs.reduce((max, doc) => {
    const time = doc.lastSyncedAt ? new Date(doc.lastSyncedAt).getTime() : 0;
    return Math.max(max, time);
  }, 0);

  return {
    matches: docs.map(toApiMatch),
    meta: {},
    fetchedAt: newest ? new Date(newest).toISOString() : null,
    partial: false,
    warning: "",
  };
}

/**
 * Older code parsed the provider's GMT wall-clock value as SERVER-LOCAL
 * time. This rebuilds the original wall-clock value from the stored
 * instant (using the server's local fields) and reads it as UTC. It is
 * correct for any server timezone and needs no hardcoded +5:30.
 */
function reinterpretLocalAsUtc(date) {
  return new Date(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds()
    )
  );
}

/**
 * Corrects stored rows saved before the fix. Each row is touched once:
 * rows carry `timeModel: 2` afterwards, and the update filter itself
 * requires the field to be missing, so a repeat or a concurrent
 * provider sync can never apply the correction twice.
 */
async function fixLegacyTimes() {
  const docs = await Match.find({
    timeModel: { $exists: false },
    dateTimeGMT: { $ne: null },
  })
    .select("dateTimeGMT")
    .lean();

  if (docs.length === 0) return 0;

  const operations = docs.map((doc) => ({
    updateOne: {
      filter: { _id: doc._id, timeModel: { $exists: false } },
      update: {
        $set: {
          dateTimeGMT: reinterpretLocalAsUtc(new Date(doc.dateTimeGMT)),
          timeModel: TIME_MODEL,
        },
      },
    },
  }));

  await Match.bulkWrite(operations, { ordered: false });
  console.log(`Corrected start times of ${docs.length} stored matches.`);
  return docs.length;
}

/** One-time maintenance: fix legacy times, then classify unclassified rows. */
function backfillUnclassified() {
  if (!backfillPromise) {
    backfillPromise = (async () => {
      await fixLegacyTimes();

      const docs = await Match.find({ category: null })
        .select("matchId name teams")
        .lean();

      if (docs.length === 0) return 0;

      const operations = docs.map((doc) => {
        const match = enrichMatch(doc);

        return {
          updateOne: {
            filter: { _id: doc._id },
            update: {
              $set: {
                seriesName: match.seriesName,
                category: match.category,
                categoryReason: match.categoryReason,
                categoryConfidence: match.categoryConfidence,
              },
            },
          },
        };
      });

      await Match.bulkWrite(operations, { ordered: false });
      console.log(`Classified ${docs.length} stored matches.`);
      return docs.length;
    })().catch((error) => {
      console.error("Match maintenance failed:", error.message);
      backfillPromise = null;
      return 0;
    });
  }

  return backfillPromise;
}

module.exports = {
  MAX_PAGES,
  fetchAllPages,
  refreshOffsets,
  livePageOffsets,
  refreshLivePages,
  reinterpretLocalAsUtc,
  getCurrentMatches,
  getLastGood,
  getDatabaseFallback,
  toApiMatch,
  backfillUnclassified,
};