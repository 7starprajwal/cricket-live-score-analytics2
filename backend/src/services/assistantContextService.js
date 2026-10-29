
"use strict";

const cricketCache = require("./cricketCacheService");
const PlayerStatistics = require("../models/PlayerStatistics");

const {
  buildNamePatterns,
  surnameOnlyPattern,
  firstInitialMatches,
} = require("../utils/playerNameMatch");

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null);
}

function numberOrNull(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function getName(value) {
  if (typeof value === "string") return value;

  if (value && typeof value === "object") {
    return value.name || value.playerName || null;
  }

  return null;
}

function normalizeBatter(batter) {
  const dismissal = firstDefined(
    batter?.dismissalText,
    batter?.["dismissal-text"],
    batter?.dismissal,
    batter?.outDesc,
    batter?.status,
    ""
  );

  return {
    name: getName(
      firstDefined(
        batter?.name,
        batter?.batsman,
        batter?.batter,
        batter?.player
      )
    ),
    runs: numberOrNull(
      firstDefined(batter?.runs, batter?.r, batter?.score)
    ),
    balls: numberOrNull(
      firstDefined(batter?.balls, batter?.b)
    ),
    fours: numberOrNull(
      firstDefined(batter?.fours, batter?.["4s"])
    ),
    sixes: numberOrNull(
      firstDefined(batter?.sixes, batter?.["6s"])
    ),
    strikeRate: numberOrNull(
      firstDefined(batter?.strikeRate, batter?.sr)
    ),
    dismissal: String(dismissal || "").trim(),
    status: /not out|batting/i.test(String(dismissal))
      ? "not out"
      : String(dismissal).trim()
        ? "out"
        : "unknown",
    bowler: getName(batter?.bowler),
    catcher: getName(
      firstDefined(batter?.catcher, batter?.fielder)
    ),
  };
}

function normalizeBowler(bowler) {
  return {
    name: getName(
      firstDefined(bowler?.name, bowler?.bowler, bowler?.player)
    ),
    overs: firstDefined(bowler?.overs, bowler?.o) ?? null,
    maidens: numberOrNull(
      firstDefined(bowler?.maidens, bowler?.m)
    ),
    runs: numberOrNull(
      firstDefined(bowler?.runs, bowler?.r)
    ),
    wickets: numberOrNull(
      firstDefined(bowler?.wickets, bowler?.w)
    ),
    economy: numberOrNull(
      firstDefined(bowler?.economy, bowler?.econ)
    ),
  };
}

function getScorecardInnings(card) {
  if (Array.isArray(card)) return card;

  if (Array.isArray(card?.scorecard)) return card.scorecard;
  if (Array.isArray(card?.innings)) return card.innings;

  if (Array.isArray(card?.data?.scorecard)) {
    return card.data.scorecard;
  }

  if (Array.isArray(card?.data?.innings)) {
    return card.data.innings;
  }

  return [];
}

function getBattingRows(innings) {
  const rows = firstDefined(
    innings?.batting,
    innings?.batsmen,
    innings?.batters,
    innings?.batsman
  );

  return Array.isArray(rows) ? rows : [];
}

function getBowlingRows(innings) {
  const rows = firstDefined(
    innings?.bowling,
    innings?.bowlers,
    innings?.bowler
  );

  return Array.isArray(rows) ? rows : [];
}

function normalizeInnings(innings, index) {
  const batting = getBattingRows(innings)
    .map(normalizeBatter)
    .filter((batter) => batter.name);

  const bowling = getBowlingRows(innings)
    .map(normalizeBowler)
    .filter((bowler) => bowler.name);

  const extras = innings?.extras || {};

  const totalRuns = numberOrNull(
    firstDefined(
      innings?.totals?.runs,
      innings?.totalRuns,
      innings?.runs
    )
  );

  const totalWickets = numberOrNull(
    firstDefined(
      innings?.totals?.wickets,
      innings?.totalWickets,
      innings?.wickets
    )
  );

  const totalOvers = firstDefined(
    innings?.totals?.overs,
    innings?.overs,
    innings?.over
  ) ?? null;

  return {
    label:
      innings?.innings ||
      innings?.inning ||
      innings?.name ||
      `Innings ${index + 1}`,
    batting,
    bowling,
    extras,
    totalRuns,
    totalWickets,
    totalOvers,
    fours: batting.reduce(
      (total, batter) => total + (batter.fours ?? 0),
      0
    ),
    sixes: batting.reduce(
      (total, batter) => total + (batter.sixes ?? 0),
      0
    ),
  };
}

/**
 * Reads cached match data only. It never calls the cricket provider.
 */
function matchContext(matchId) {
  let info = null;
  let card = null;

  try {
    info = cricketCache.getMatchInfo(matchId);
  } catch {
    // Match information is not cached.
  }

  try {
    card = cricketCache.getMatchScorecard(matchId);
  } catch {
    // Scorecard is not cached.
  }

  const match =
    info?.match ||
    info?.data?.match ||
    info?.data ||
    null;

  const rawInnings = getScorecardInnings(card);

  if (!match && rawInnings.length === 0) {
    return null;
  }

  const innings = rawInnings.map(normalizeInnings);

  const totalFours = innings.reduce(
    (sum, item) => sum + item.fours,
    0
  );

  const totalSixes = innings.reduce(
    (sum, item) => sum + item.sixes,
    0
  );

  const allBatters = innings.flatMap((item) =>
    item.batting.map((batter) => ({
      ...batter,
      innings: item.label,
    }))
  );

  const currentBatters = allBatters.filter(
    (batter) => batter.status === "not out"
  );

  return {
    matchId,
    name: match?.name || match?.matchName || null,
    status: match?.status || null,
    venue: match?.venue || null,
    format: match?.matchType || match?.format || null,
    startUTC: match?.dateTimeGMT || null,
    teams: Array.isArray(match?.teams) ? match.teams : [],
    score: Array.isArray(match?.score)
      ? match.score
      : [],
    toss: match?.tossWinner
      ? {
          winner: match.tossWinner,
          choice: match.tossChoice || null,
        }
      : null,
    innings,
    batting: allBatters,
    currentBatters,
    totals: {
      fours: totalFours,
      sixes: totalSixes,
      boundaries: totalFours + totalSixes,
    },
    note:
      "Scorecard is from the backend cache. Its exact age is not tracked; check the latest scorecard before treating it as current.",
  };
}

async function playerContext(name) {
  const clean = String(name || "").trim();

  if (!clean) return null;

  const { exact, abbreviated } = buildNamePatterns(clean);

  const pick = (rows) => (rows.length === 1 ? rows[0] : null);

  const find = (pattern, limit = 5) =>
    PlayerStatistics.find({ playerName: pattern })
      .select("playerName country role career formats")
      .limit(limit)
      .lean();

  let row = exact ? pick(await find(exact)) : null;

  if (!row && abbreviated) {
    row = pick(await find(abbreviated));
  }

  if (!row) {
    const broad = surnameOnlyPattern(clean);

    const rows = broad
      ? (await find(broad, 30)).filter((item) =>
          firstInitialMatches(item.playerName, clean)
        )
      : [];

    row = pick(rows);
  }

  if (!row) {
    return {
      requested: clean,
      found: false,
    };
  }

  return {
    requested: clean,
    found: true,
    datasetName: row.playerName,
    country: row.country || null,
    role: row.role || null,
    career: row.career || null,
    formats: row.formats || null,
    note:
      "Historical statistics, not live match data. Player matching can be ambiguous.",
  };
}

async function buildContext({ matchId, playerName } = {}) {
  const context = {};

  if (matchId) {
    context.match = matchContext(String(matchId).slice(0, 80));

    if (!context.match) {
      context.requestedMatch = true;
    }
  }

  if (playerName) {
    context.player = await playerContext(
      String(playerName).slice(0, 100)
    );
  }

  return context;
}

module.exports = {
  buildContext,
  matchContext,
  playerContext,
  normalizeBatter,
  normalizeInnings,
};
