
const fs = require("fs");
const path = require("path");
const readline = require("readline");
const mongoose = require("mongoose");

require("dotenv").config({
  path: path.join(__dirname, "..", "..", ".env"),
});

const PlayerStatistics = require("../models/PlayerStatistics");

const DATA_DIR =
  process.env.CRICKET_STATISTICS_DIR ||
  "D:\\Final_project_cricket_data\\statistics";

const BATCH_SIZE = 500;

function toNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return 0;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function normalizeFormat(format) {
  const value = String(format || "").trim().toLowerCase();

  if (value === "it20" || value === "t20") return "t20";
  if (value === "odi" || value === "odm") return "odi";
  if (value === "test") return "test";

  return null;
}

function emptyFormat() {
  return {
    matches: 0,
    innings: 0,
    runs: 0,
    balls: 0,
    highestScore: 0,
    average: 0,
    strikeRate: 0,
    hundreds: 0,
    fifties: 0,
    fours: 0,
    sixes: 0,
    wickets: 0,
    runsConceded: 0,
    ballsBowled: 0,
    bowlingAverage: 0,
    economy: 0,
    bowlingStrikeRate: 0,
    fiveWickets: 0,
    tenWickets: 0,
    catches: 0,
    stumpings: 0,
  };
}

function parseCsvLine(line) {
  const result = [];
  let current = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (char === '"') {
      if (insideQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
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

  return result.map((value, index) => {
    const cleaned = value.trim();

    return index === 0
      ? cleaned.replace(/^\uFEFF/, "")
      : cleaned;
  });
}

async function readCsv(fileName, callback) {
  const filePath = path.join(DATA_DIR, fileName);

  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const stream = fs.createReadStream(filePath, {
    encoding: "utf8",
  });

  const rl = readline.createInterface({
    input: stream,
    crlfDelay: Infinity,
  });

  let headers = null;
  let count = 0;

  try {
    for await (const line of rl) {
      if (!line.trim()) continue;

      if (!headers) {
        headers = parseCsvLine(line);
        continue;
      }

      const values = parseCsvLine(line);
      const row = {};

      headers.forEach((header, index) => {
        row[header] = values[index] ?? "";
      });

      await callback(row);
      count += 1;

      if (count % 5000 === 0) {
        process.stdout.write(
          `\r${fileName}: processed ${count.toLocaleString()} rows`
        );
      }
    }
  } finally {
    rl.close();
  }

  if (!headers) {
    throw new Error(`CSV file is empty or has no header: ${filePath}`);
  }

  console.log(
    `\nFinished ${fileName}: ${count.toLocaleString()} rows`
  );

  return count;
}

function calculateDerivedStats(stats) {
  stats.average =
    stats.dismissals > 0
      ? Number((stats.runs / stats.dismissals).toFixed(2))
      : 0;

  stats.strikeRate =
    stats.balls > 0
      ? Number(((stats.runs / stats.balls) * 100).toFixed(2))
      : 0;

  stats.bowlingAverage =
    stats.wickets > 0
      ? Number((stats.runsConceded / stats.wickets).toFixed(2))
      : 0;

  stats.economy =
    stats.ballsBowled > 0
      ? Number(
          ((stats.runsConceded * 6) / stats.ballsBowled).toFixed(2)
        )
      : 0;

  stats.bowlingStrikeRate =
    stats.wickets > 0
      ? Number((stats.ballsBowled / stats.wickets).toFixed(2))
      : 0;

  delete stats.dismissals;
}

async function main() {
  console.log("==============================================");
  console.log("PLAYER STATISTICS MONGODB IMPORT");
  console.log("==============================================");
  console.log(`Statistics directory: ${DATA_DIR}`);

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected.");

  const players = new Map();

  function getPlayer(name) {
    const normalizedName = String(name || "").trim();

    if (!normalizedName) return null;

    if (!players.has(normalizedName)) {
      players.set(normalizedName, {
        playerId: normalizedName,
        playerName: normalizedName,

        formats: {
          test: emptyFormat(),
          odi: emptyFormat(),
          t20: emptyFormat(),
        },

        careerBatting: {
          ...emptyFormat(),
          dismissals: 0,
        },

        careerBowling: {
          ...emptyFormat(),
        },

        formatBatting: {
          test: { ...emptyFormat(), dismissals: 0 },
          odi: { ...emptyFormat(), dismissals: 0 },
          t20: { ...emptyFormat(), dismissals: 0 },
        },
      });
    }

    return players.get(normalizedName);
  }

  console.log("\nReading career batting...");

  await readCsv("player_career_batting.csv", async (row) => {
    const player = getPlayer(row.batter);
    if (!player) return;

    const stats = player.careerBatting;

    stats.matches = toNumber(row.matches);
    stats.innings = toNumber(row.innings);
    stats.runs = toNumber(row.runs);
    stats.balls = toNumber(row.balls);
    stats.highestScore = toNumber(row.highest_score);
    stats.average = toNumber(row.average);
    stats.strikeRate = toNumber(row.strike_rate);
    stats.hundreds = toNumber(row.hundreds);
    stats.fifties = toNumber(row.fifties);
    stats.fours = toNumber(row.fours);
    stats.sixes = toNumber(row.sixes);
  });

  console.log("\nReading career bowling...");

  await readCsv("player_career_bowling.csv", async (row) => {
    const player = getPlayer(row.bowler);
    if (!player) return;

    const stats = player.careerBowling;

    stats.matches = toNumber(row.matches);
    stats.innings = toNumber(row.innings);
    stats.wickets = toNumber(row.wickets);
    stats.runsConceded = toNumber(row.runs_conceded);
    stats.ballsBowled = toNumber(row.balls);
    stats.bowlingAverage = toNumber(row.bowling_average);
    stats.economy = toNumber(row.economy);
    stats.bowlingStrikeRate = toNumber(row.bowling_strike_rate);
  });

  console.log("\nReading format batting...");

  await readCsv("player_format_batting.csv", async (row) => {
    const format = normalizeFormat(row.match_type);
    const player = getPlayer(row.batter);

    if (!player || !format) return;

    const stats = player.formatBatting[format];

    stats.matches = toNumber(row.matches);
    stats.innings = toNumber(row.innings);
    stats.runs = toNumber(row.runs);
    stats.balls = toNumber(row.balls);
    stats.highestScore = toNumber(row.highest_score);
    stats.average = toNumber(row.average);
    stats.strikeRate = toNumber(row.strike_rate);
    stats.hundreds = toNumber(row.hundreds);
    stats.fifties = toNumber(row.fifties);
    stats.fours = toNumber(row.fours);
    stats.sixes = toNumber(row.sixes);
  });

  console.log("\nReading format bowling...");

  await readCsv("player_format_bowling.csv", async (row) => {
    const format = normalizeFormat(row.match_type);
    const player = getPlayer(row.bowler);

    if (!player || !format) return;

    const stats = player.formats[format];

    stats.matches = Math.max(stats.matches, toNumber(row.matches));
    stats.innings = Math.max(stats.innings, toNumber(row.innings));
    stats.wickets = toNumber(row.wickets);
    stats.runsConceded = toNumber(row.runs_conceded);
    stats.ballsBowled = toNumber(row.balls);
    stats.bowlingAverage = toNumber(row.bowling_average);
    stats.economy = toNumber(row.economy);
    stats.bowlingStrikeRate = toNumber(row.bowling_strike_rate);
  });

  // Restore the batting aggregates after reading both batting and bowling.
  for (const player of players.values()) {
    for (const format of ["test", "odi", "t20"]) {
      const batting = player.formatBatting[format];
      const combined = player.formats[format];

      combined.matches = Math.max(combined.matches, batting.matches);
      combined.innings = Math.max(combined.innings, batting.innings);

      combined.runs = batting.runs;
      combined.balls = batting.balls;
      combined.highestScore = batting.highestScore;
      combined.average = batting.average;
      combined.strikeRate = batting.strikeRate;
      combined.hundreds = batting.hundreds;
      combined.fifties = batting.fifties;
      combined.fours = batting.fours;
      combined.sixes = batting.sixes;
    }

    const batting = player.careerBatting;
    const bowling = player.careerBowling;

    const career = {
      ...emptyFormat(),
      matches: Math.max(batting.matches, bowling.matches),
      innings: batting.innings,
      runs: batting.runs,
      balls: batting.balls,
      highestScore: batting.highestScore,
      average: batting.average,
      strikeRate: batting.strikeRate,
      hundreds: batting.hundreds,
      fifties: batting.fifties,
      fours: batting.fours,
      sixes: batting.sixes,
      wickets: bowling.wickets,
      runsConceded: bowling.runsConceded,
      ballsBowled: bowling.ballsBowled,
      bowlingAverage: bowling.bowlingAverage,
      economy: bowling.economy,
      bowlingStrikeRate: bowling.bowlingStrikeRate,
    };

    // Career CSV values remain authoritative for derived career metrics.
    // We do not sum format totals because that may double-count matches.
    player.career = career;

    delete player.careerBatting;
    delete player.careerBowling;
    delete player.formatBatting;
  }

  console.log(
    `\nUnique players prepared: ${players.size.toLocaleString()}`
  );

  console.log("\nWriting to MongoDB...");

  const documents = Array.from(players.values());
  let imported = 0;

  for (let i = 0; i < documents.length; i += BATCH_SIZE) {
    const batch = documents.slice(i, i + BATCH_SIZE);

    const operations = batch.map((player) => ({
      updateOne: {
        filter: { playerId: player.playerId },
        update: {
          $set: {
            playerName: player.playerName,
            formats: player.formats,
            career: player.career,
            lastUpdated: new Date(),
            source: "cricsheet",
          },
          // Intentionally preserve existing country and role metadata.
          $setOnInsert: {
            country: "",
            role: "",
          },
        },
        upsert: true,
      },
    }));

    await PlayerStatistics.bulkWrite(operations, {
      ordered: false,
    });

    imported += batch.length;

    process.stdout.write(
      `\rImported ${imported.toLocaleString()} / ${documents.length.toLocaleString()}`
    );
  }

  console.log("\n");

  const total = await PlayerStatistics.countDocuments();

  console.log(
    `PlayerStatistics documents in MongoDB: ${total.toLocaleString()}`
  );

  console.log("==============================================");
  console.log("IMPORT COMPLETE");
  console.log("==============================================");
}

main()
  .catch((error) => {
    console.error("\nIMPORT FAILED:");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
