const fs = require("fs");
const readline = require("readline");

const {
  DELIVERIES_FILE,
  getHistoricalMatch,
} = require("./historicalDataService");

function parseCSVLine(line) {
  const result = [];
  let current = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (insideQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === "," && !insideQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current);

  return result;
}

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/*
 * Cache the complete historical delivery data in memory.
 *
 * First request:
 *   Reads the large CSV once.
 *
 * Later requests:
 *   Read directly from memory.
 */
let deliveriesCache = null;
let deliveriesLoadingPromise = null;

async function loadHistoricalDeliveries() {
  if (deliveriesCache) {
    return deliveriesCache;
  }

  if (deliveriesLoadingPromise) {
    return deliveriesLoadingPromise;
  }

  deliveriesLoadingPromise = new Promise((resolve, reject) => {
    const stream = fs.createReadStream(DELIVERIES_FILE, {
      encoding: "utf8",
    });

    const rl = readline.createInterface({
      input: stream,
      crlfDelay: Infinity,
    });

    let headers = null;

    /*
     * Index:
     *
     * {
     *   "1000851": {
     *      "1": [...],
     *      "2": [...],
     *      "3": [...],
     *      "4": [...]
     *   }
     * }
     */
    const index = {};

    rl.on("line", (line) => {
      if (!line.trim()) {
        return;
      }

      if (!headers) {
        headers = parseCSVLine(line);
        return;
      }

      const values = parseCSVLine(line);

      const row = {};

      headers.forEach((header, index) => {
        row[header] = values[index] ?? "";
      });

      const matchId = String(row.match_id).trim();
      const inningsNumber = toNumber(row.innings_number);

      if (!index[matchId]) {
        index[matchId] = {};
      }

      if (!index[matchId][inningsNumber]) {
        index[matchId][inningsNumber] = [];
      }

      index[matchId][inningsNumber].push({
        over: toNumber(row.over_number),
        delivery: toNumber(row.delivery_number),
        actualDelivery: row.actual_delivery,

        batter: row.batter,
        bowler: row.bowler,
        nonStriker: row.non_striker,

        batterRuns: toNumber(row.batter_runs),
        extraRuns: toNumber(row.extra_runs),
        totalRuns: toNumber(row.total_runs),

        extras: {
          wides: toNumber(row.extra_wides),
          noBalls: toNumber(row.extra_noballs),
          byes: toNumber(row.extra_byes),
          legByes: toNumber(row.extra_legbyes),
          penalty: toNumber(row.extra_penalty),
        },

        wicket: row.wicket === "1",
        wicketKind: row.wicket_kind || null,
        playerOut: row.player_out || null,
      });
    });

    rl.on("close", () => {
      deliveriesCache = index;
      deliveriesLoadingPromise = null;

      console.log(
        `Historical deliveries loaded into memory: ${Object.keys(index).length} matches`
      );

      resolve(deliveriesCache);
    });

    rl.on("error", (error) => {
      deliveriesLoadingPromise = null;
      reject(error);
    });

    stream.on("error", (error) => {
      deliveriesLoadingPromise = null;
      reject(error);
    });
  });

  return deliveriesLoadingPromise;
}

async function getHistoricalBalls(matchId, inningsNumber) {
  const match = getHistoricalMatch(matchId);

  if (!match) {
    return null;
  }

  const targetInnings = Number(inningsNumber);

  if (!Number.isInteger(targetInnings) || targetInnings < 1) {
    throw new Error("Invalid innings number");
  }

  const deliveries = await loadHistoricalDeliveries();

  const matchData = deliveries[String(matchId).trim()];

  if (!matchData) {
    return {
      match,
      inningsNumber: targetInnings,
      totalBalls: 0,
      balls: [],
    };
  }

  const balls = matchData[targetInnings] || [];

  return {
    match,
    inningsNumber: targetInnings,
    totalBalls: balls.length,
    balls,
  };
}

module.exports = {
  getHistoricalBalls,
};