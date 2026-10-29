 
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const DATA_DIR =
  process.env.CRICKET_DATA_DIR || "D:\\Final_project_cricket_data";

const DELIVERIES_FILE = path.join(
  DATA_DIR,
  "processed",
  "deliveries.csv"
);

const CACHE_TTL_MS = 10 * 60 * 1000;

let statisticsCache = null;
let cacheCreatedAt = 0;
let loadingPromise = null;

function parseCSVLine(line) {
  const values = [];
  let value = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (char === '"') {
      if (insideQuotes && line[i + 1] === '"') {
        value += '"';
        i += 1;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === "," && !insideQuotes) {
      values.push(value);
      value = "";
    } else {
      value += char;
    }
  }

  values.push(value);
  return values;
}

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeName(value) {
  return String(value || "").trim();
}

function createBatter(name) {
  return {
    name,
    innings: new Set(),
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    dismissals: 0,
  };
}

function createBowler(name) {
  return {
    name,
    legalBalls: 0,
    runsConceded: 0,
    wickets: 0,
  };
}

function isBowlerWicket(kind) {
  const nonBowlerDismissals = new Set([
    "retired hurt",
    "retired out",
    "obstructing the field",
    "run out",
    "retired not out",
    "obstructing field",
  ]);

  return Boolean(kind) && !nonBowlerDismissals.has(
    String(kind).trim().toLowerCase()
  );
}

async function buildStatistics() {
  if (!fs.existsSync(DELIVERIES_FILE)) {
    throw new Error(
      `Historical deliveries file not found: ${DELIVERIES_FILE}`
    );
  }

  const batters = new Map();
  const bowlers = new Map();
  const matches = new Set();

  const stream = fs.createReadStream(DELIVERIES_FILE, {
    encoding: "utf8",
  });

  const reader = readline.createInterface({
    input: stream,
    crlfDelay: Infinity,
  });

  let headers = null;

  for await (const line of reader) {
    if (!line.trim()) continue;

    if (!headers) {
      headers = parseCSVLine(line).map((header) =>
        header.trim().replace(/^\uFEFF/, "")
      );
      continue;
    }

    const values = parseCSVLine(line);
    const row = {};

    headers.forEach((header, index) => {
      row[header] = values[index] ?? "";
    });

    const matchId = String(row.match_id || "").trim();
    const inningsNumber = String(row.innings || "").trim();
    const batterName = normalizeName(row.batter);
    const bowlerName = normalizeName(row.bowler);

    if (matchId) matches.add(matchId);

    const batterRuns = number(row.batterRuns);
    const extraRuns = number(row.extraRuns);
    const totalRuns = number(row.totalRuns);

    const extras = String(row.extras || "").toLowerCase();
    const isWide = /wide/.test(extras);
    const isNoBall = /noball|no.?ball/.test(extras);
    const isBye = /bye/.test(extras);
    const isLegBye = /leg.?bye/.test(extras);
    const isPenalty = /penalty/.test(extras);

    if (batterName) {
      if (!batters.has(batterName)) {
        batters.set(batterName, createBatter(batterName));
      }

      const batter = batters.get(batterName);

      if (matchId && inningsNumber) {
        batter.innings.add(`${matchId}:${inningsNumber}`);
      }

      batter.runs += batterRuns;

      // Wides do not count as balls faced. No-balls generally do.
      if (!isWide) batter.balls += 1;

      if (batterRuns === 4) batter.fours += 1;
      if (batterRuns === 6) batter.sixes += 1;

      const playerOut = normalizeName(row.playerOut);
      if (playerOut === batterName) {
        batter.dismissals += 1;
      }
    }

    if (bowlerName) {
      if (!bowlers.has(bowlerName)) {
        bowlers.set(bowlerName, createBowler(bowlerName));
      }

      const bowler = bowlers.get(bowlerName);

      // Byes and leg-byes are not charged to the bowler.
      if (!isBye && !isLegBye && !isPenalty) {
        bowler.runsConceded += totalRuns;
      }

      // Wides and no-balls do not count as legal deliveries.
      if (!isWide && !isNoBall) {
        bowler.legalBalls += 1;
      }

      const wicketKind = String(row.wicketKind || "").trim();
      const playerOut = normalizeName(row.playerOut);

      if (playerOut && isBowlerWicket(wicketKind)) {
        bowler.wickets += 1;
      }
    }
  }

  const batterResults = Array.from(batters.values())
    .map((batter) => ({
      name: batter.name,
      innings: batter.innings.size,
      runs: batter.runs,
      balls: batter.balls,
      average: batter.dismissals
        ? Number((batter.runs / batter.dismissals).toFixed(2))
        : null,
      strikeRate: batter.balls
        ? Number(((batter.runs / batter.balls) * 100).toFixed(2))
        : 0,
      fours: batter.fours,
      sixes: batter.sixes,
      dismissals: batter.dismissals,
    }))
    .sort((a, b) => b.runs - a.runs);

  const bowlerResults = Array.from(bowlers.values())
    .map((bowler) => {
      const overs = Math.floor(bowler.legalBalls / 6);
      const balls = bowler.legalBalls % 6;

      return {
        name: bowler.name,
        legalBalls: bowler.legalBalls,
        overs: `${overs}.${balls}`,
        runsConceded: bowler.runsConceded,
        wickets: bowler.wickets,
        economy: bowler.legalBalls
          ? Number(
              (
                (bowler.runsConceded * 6) /
                bowler.legalBalls
              ).toFixed(2)
            )
          : 0,
      };
    })
    .sort((a, b) => b.wickets - a.wickets || a.economy - b.economy);

  return {
    generatedAt: new Date().toISOString(),
    totalMatches: matches.size,
    totalBatters: batterResults.length,
    totalBowlers: bowlerResults.length,
    batters: batterResults,
    bowlers: bowlerResults,
  };
}

async function getStatistics() {
  const cacheIsValid =
    statisticsCache &&
    Date.now() - cacheCreatedAt < CACHE_TTL_MS;

  if (cacheIsValid) return statisticsCache;

  if (!loadingPromise) {
    loadingPromise = buildStatistics()
      .then((result) => {
        statisticsCache = result;
        cacheCreatedAt = Date.now();
        return result;
      })
      .finally(() => {
        loadingPromise = null;
      });
  }

  return loadingPromise;
}

async function getTopBatters(limit = 10) {
  const data = await getStatistics();
  return data.batters.slice(0, limit);
}

async function getTopBowlers(limit = 10) {
  const data = await getStatistics();
  return data.bowlers.slice(0, limit);
}

async function searchPlayer(name) {
  const query = normalizeName(name).toLowerCase();

  if (!query) {
    throw new Error("Player name is required");
  }

  const data = await getStatistics();

  const batter = data.batters.find(
    (player) => player.name.toLowerCase() === query
  );

  const bowler = data.bowlers.find(
    (player) => player.name.toLowerCase() === query
  );

  return {
    name: batter?.name || bowler?.name || normalizeName(name),
    batter: batter || null,
    bowler: bowler || null,
    found: Boolean(batter || bowler),
  };
}

function clearStatisticsCache() {
  statisticsCache = null;
  cacheCreatedAt = 0;
}

module.exports = {
  getStatistics,
  getTopBatters,
  getTopBowlers,
  searchPlayer,
  clearStatisticsCache,
};
