const fs = require("fs");
const readline = require("readline");

const {
  DELIVERIES_FILE,
  getHistoricalMatch,
} = require("./historicalDataService");

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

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

function normalizeRow(headers, values) {
  const row = {};

  headers.forEach((header, index) => {
    row[header] = values[index] ?? "";
  });

  return row;
}

async function getHistoricalScorecard(matchId) {
  const match = getHistoricalMatch(matchId);

  if (!match) {
    return null;
  }

  const stream = fs.createReadStream(DELIVERIES_FILE, {
    encoding: "utf8",
  });

  const rl = readline.createInterface({
    input: stream,
    crlfDelay: Infinity,
  });

  let headers = null;
  const inningsMap = new Map();

  for await (const line of rl) {
    if (!line.trim()) continue;

    if (!headers) {
      headers = parseCSVLine(line);
      continue;
    }

    const values = parseCSVLine(line);
    const row = normalizeRow(headers, values);

    if (String(row.match_id).trim() !== String(matchId).trim()) {
      continue;
    }

    const inningsNumber = toNumber(row.innings_number, 0);

    if (!inningsMap.has(inningsNumber)) {
      inningsMap.set(inningsNumber, {
        inningsNumber,
        team: row.team,
        opposition: row.opposition,
        totalRuns: 0,
        wickets: 0,
        balls: 0,
        batting: new Map(),
        bowling: new Map(),
        extras: {
          wides: 0,
          noBalls: 0,
          byes: 0,
          legByes: 0,
          penalty: 0,
        },
      });
    }

    const innings = inningsMap.get(inningsNumber);

    const batter = row.batter;
    const bowler = row.bowler;

    const batterRuns = toNumber(row.batter_runs);
    const totalRuns = toNumber(row.total_runs);

    const isWide = toNumber(row.extra_wides) > 0;
    const isNoBall = toNumber(row.extra_noballs) > 0;
    const isLegalBall = !isWide && !isNoBall;

    innings.totalRuns += totalRuns;

    if (String(row.wicket).trim() === "1") {
      innings.wickets += 1;
    }

    if (isLegalBall) {
      innings.balls += 1;
    }

    innings.extras.wides += toNumber(row.extra_wides);
    innings.extras.noBalls += toNumber(row.extra_noballs);
    innings.extras.byes += toNumber(row.extra_byes);
    innings.extras.legByes += toNumber(row.extra_legbyes);
    innings.extras.penalty += toNumber(row.extra_penalty);

    if (!innings.batting.has(batter)) {
      innings.batting.set(batter, {
        player: batter,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        dismissed: false,
        dismissal: null,
      });
    }

    const batterStats = innings.batting.get(batter);

    batterStats.runs += batterRuns;

    if (isLegalBall) {
      batterStats.balls += 1;
    }

    if (batterRuns === 4) {
      batterStats.fours += 1;
    }

    if (batterRuns === 6) {
      batterStats.sixes += 1;
    }

    if (String(row.wicket).trim() === "1") {
      const dismissedPlayer = String(row.player_out || "").trim();

      if (dismissedPlayer && innings.batting.has(dismissedPlayer)) {
        const dismissed = innings.batting.get(dismissedPlayer);

        dismissed.dismissed = true;
        dismissed.dismissal = row.wicket_kind || null;
      }
    }

    if (!innings.bowling.has(bowler)) {
      innings.bowling.set(bowler, {
        player: bowler,
        balls: 0,
        runsConceded: 0,
        wickets: 0,
        maidens: 0,
      });
    }

    const bowlerStats = innings.bowling.get(bowler);

    if (isLegalBall) {
      bowlerStats.balls += 1;
    }

    bowlerStats.runsConceded +=
      totalRuns -
      toNumber(row.extra_byes) -
      toNumber(row.extra_legbyes) -
      toNumber(row.extra_penalty);

    if (
      String(row.wicket).trim() === "1" &&
      [
        "bowled",
        "caught",
        "caught and bowled",
        "lbw",
        "stumped",
        "hit wicket",
      ].includes(String(row.wicket_kind).trim().toLowerCase())
    ) {
      bowlerStats.wickets += 1;
    }
  }

  const innings = Array.from(inningsMap.values())
    .sort((a, b) => a.inningsNumber - b.inningsNumber)
    .map((item) => ({
      inningsNumber: item.inningsNumber,
      team: item.team,
      opposition: item.opposition,
      totalRuns: item.totalRuns,
      wickets: item.wickets,
      balls: item.balls,
      extras: item.extras,
      batting: Array.from(item.batting.values()),
      bowling: Array.from(item.bowling.values()),
    }));

  return {
    match,
    innings,
  };
}

module.exports = {
  getHistoricalScorecard,
};
