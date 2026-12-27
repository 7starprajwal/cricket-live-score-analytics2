"use strict";

const cricketCache = require("./cricketCacheService");
const cricketApiService = require("./cricketApiService");
const cricketNormalizer = require("./cricketNormalizer");

const PlayerStatistics = require("../models/PlayerStatistics");

const {
  buildNamePatterns,
  surnameOnlyPattern,
  firstInitialMatches,
} = require("../utils/playerNameMatch");

// =========================================================
// GENERAL HELPERS
// =========================================================

function firstDefined(...values) {
  return values.find(
    (value) => value !== undefined && value !== null
  );
}

function numberOrNull(value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function getName(value) {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    return value.name || value.playerName || null;
  }

  return null;
}

// =========================================================
// BATTER NORMALIZATION
// =========================================================

function normalizeBatter(batter) {
  const dismissal = [

    batter?.dismissalText,

    batter?.["dismissal-text"],

    batter?.dismissal,

    batter?.outDesc,

    batter?.status,

  ]
    .map((value) => String(value ?? "").trim())
    .find(Boolean) || "";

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
      firstDefined(
        batter?.runs,
        batter?.r,
        batter?.score
      )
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
      firstDefined(
        batter?.catcher,
        batter?.fielder
      )
    ),
  };
}

// =========================================================
// BOWLER NORMALIZATION
// =========================================================

function normalizeBowler(bowler) {
  return {
    name: getName(
      firstDefined(
        bowler?.name,
        bowler?.bowler,
        bowler?.player
      )
    ),

    overs: firstDefined(
      bowler?.overs,
      bowler?.o
    ) ?? null,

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
      firstDefined(
        bowler?.economy,
        bowler?.econ,
        bowler?.eco
      )
    ),
  };
}

// =========================================================
// SCORECARD HELPERS
// =========================================================

function getScorecardInnings(card) {
  if (Array.isArray(card)) {
    return card;
  }

  if (Array.isArray(card?.scorecard)) {
    return card.scorecard;
  }

  if (Array.isArray(card?.innings)) {
    return card.innings;
  }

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

// =========================================================
// INNINGS NORMALIZATION
// =========================================================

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
      (total, batter) =>
        total + (batter.fours ?? 0),
      0
    ),

    sixes: batting.reduce(
      (total, batter) =>
        total + (batter.sixes ?? 0),
      0
    ),
  };
}

// =========================================================
// CACHE-FIRST API RETRIEVAL
// =========================================================

async function getMatchData(matchId) {
  let info = null;
  let card = null;

  // 1. Try existing match-info cache.

  try {
    info = cricketCache.getMatchInfo(matchId);
  } catch (error) {
    console.error(
      "AI match-info cache error:",
      error.message
    );
  }

  // 2. Try existing scorecard cache.

  try {
    card = cricketCache.getMatchScorecard(matchId);
  } catch (error) {
    console.error(
      "AI scorecard cache error:",
      error.message
    );
  }

  // 3. Fetch match information only if cache is empty.

  if (!info) {
    try {
      console.log(
        `AI assistant: fetching match information ${matchId}`
      );

      const response =
        await cricketApiService.getMatchInfo(matchId);

      info =
        cricketNormalizer.normalizeMatchInfo(response);

      cricketCache.setMatchInfo(matchId, info);

      console.log(
        "AI assistant: match information cached"
      );
    } catch (error) {
      console.error(
        "AI match-info API fallback failed:",
        error.message
      );
    }
  }

  // 4. Fetch scorecard only if cache is empty.

  if (!card) {
    try {
      console.log(
        `AI assistant: fetching scorecard ${matchId}`
      );

      const response =
        await cricketApiService.getMatchScorecard(matchId);

      card =
        cricketNormalizer.normalizeMatchScorecard(response);

      cricketCache.setMatchScorecard(matchId, card);

      console.log(
        "AI assistant: scorecard cached"
      );
    } catch (error) {
      console.error(
        "AI scorecard API fallback failed:",
        error.message
      );
    }
  }

  return {
    info,
    card,
  };
}

// =========================================================
// BUILD MATCH CONTEXT
// =========================================================

async function matchContext(matchId) {
  if (!matchId) {
    return null;
  }

  const { info, card } =
    await getMatchData(matchId);

  // Match information can also be included in scorecard data.

  const match =
    info?.match ||
    card?.match ||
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

  // Identify the latest available innings.

  const latest = innings.at(-1);

  // Detect completed matches and interruptions.

  const stopped = [match, card?.match].some(
    (item) =>

      item?.matchEnded === true ||

      /\b(innings break|stumps|abandoned|cancelled|canceled|completed|no result|match drawn|match tied|won by)\b/i.test(
        item?.status || ""
      )

  ) || Boolean(card?.result?.winner);

  // Confirm that the match has started.

  const started =
    match?.matchStarted === true ||
    card?.match?.matchStarted === true;

  // Check whether scorecard innings are up to date.

  const expected = Math.max(

    match?.score?.length || 0,

    card?.match?.score?.length || 0

  );

  // Only players explicitly marked as batting.

  const active = latest?.batting.filter(
    (batter) =>
      /^batting$/i.test(batter.dismissal)
  ) || [];

  // Avoid guessing currently active batters.

  const currentBatters =
    started &&
    !stopped &&
    expected <= innings.length &&
    active.length <= 2

      ? active.map((batter) => ({

          ...batter,

          innings: latest.label,

        }))

      : [];

  // Toss information may come from either endpoint.

  const toss = {

    winner:
      card?.toss?.winner ||
      match?.tossWinner ||
      null,

    choice:
      card?.toss?.choice ||
      match?.tossChoice ||
      null,

  };

  return {
    matchId,

    name:
      match?.name ||
      match?.matchName ||
      null,

    status:
      match?.status || null,

    venue:
      match?.venue || null,

    format:
      match?.matchType ||
      match?.format ||
      null,

    startUTC:
      match?.dateTimeGMT || null,

    teams:
      Array.isArray(match?.teams)
        ? match.teams
        : [],

    score:
      Array.isArray(match?.score)
        ? match.score
        : [],

    toss,

    result:
      card?.result || null,

    innings,

    batting: allBatters,

    currentBatters,

    totals: {
      fours: totalFours,
      sixes: totalSixes,
      boundaries: totalFours + totalSixes,
    },

    dataAvailability: {
      matchInfo: Boolean(info),
      scorecard: Boolean(card),
    },

    note:
      "Match information and scorecard are obtained from the backend cache or Cricket API. Provider failures may result in incomplete context. Verify the latest score before treating it as live.",
  };
}

// =========================================================
// PLAYER HISTORICAL STATISTICS
// =========================================================

async function playerContext(name) {
  const clean = String(name || "").trim();

  if (!clean) {
    return null;
  }

  const {
    exact,
    abbreviated,
  } = buildNamePatterns(clean);

  const pick = (rows) =>
    rows.length === 1 ? rows[0] : null;

  const find = (pattern, limit = 5) =>
    PlayerStatistics.find({
      playerName: pattern,
    })
      .select(
        "playerName country role career formats"
      )
      .limit(limit)
      .lean();

  let row = exact
    ? pick(await find(exact))
    : null;

  if (!row && abbreviated) {
    row = pick(await find(abbreviated));
  }

  if (!row) {
    const broad = surnameOnlyPattern(clean);

    const rows = broad
      ? (
          await find(broad, 30)
        ).filter((item) =>
          firstInitialMatches(
            item.playerName,
            clean
          )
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

// =========================================================
// BUILD COMPLETE AI CONTEXT
// =========================================================

async function buildContext({
  matchId,
  playerName,
} = {}) {
  const context = {};

  if (matchId) {
    try {
      context.match = await matchContext(
        String(matchId).slice(0, 80)
      );

      if (!context.match) {
        context.requestedMatch = true;
      }
    } catch (error) {
      console.error(
        "AI match context error:",
        error.message
      );

      context.requestedMatch = true;
    }
  }

  if (playerName) {
    try {
      context.player = await playerContext(
        String(playerName).slice(0, 100)
      );
    } catch (error) {
      console.error(
        "AI player context error:",
        error.message
      );

      context.player = {
        requested: String(playerName),
        found: false,
      };
    }
  }

  return context;
}

// =========================================================
// EXPORTS
// =========================================================

module.exports = {
  buildContext,
  matchContext,
  playerContext,
  normalizeBatter,
  normalizeInnings,
};