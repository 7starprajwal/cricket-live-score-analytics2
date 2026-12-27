const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const { parse } = require("csv-parse");

require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
  quiet: true,
});

const Competition = require("../models/Competition");
const Statistics = require("../models/CompetitionStatistics");

// ============================================================
// CONFIGURATION
// ============================================================

const ROOT = String.raw`D:\Final_project_cricket_data\statistics\competition`;

const CSV_FILE = path.join(
  ROOT,
  "candidate_20261221_175300_111725",
  "competition_v2.csv"
);

const MAP_FILE = path.join(
  ROOT,
  "competition_match_map.json"
);

const MODE = process.argv[2] || "--dry-run";

const BATCH_SIZE = 500;

const IPL_ID = "indian-premier-league-2025-t20";

const EXPECTED = {
  competitions: 1949,
  records: 99123,
  players: 12375,

  runs: 6944753,
  wickets: 265048,

  ballsFaced: 8852469,
  ballsBowled: 8807063,

  catches: 166215,
  stumpings: 7826,

  hundreds: 6483,
  fifties: 31841,

  fours: 700258,
  sixes: 150750,

  combined: 54445,

  mdmCompetitions: 43,

  formats: {
    t20: 60122,
    odi: 24925,
    test: 7306,
    mdm: 6770,
  },
};

const REQUIRED_COLUMNS = [
  "competitionId",
  "competitionName",
  "season",
  "format",
  "playerId",
  "player",
  "team",
  "matches",
  "battingInnings",
  "runs",
  "balls",
  "outs",
  "highestScore",
  "average",
  "strikeRate",
  "hundreds",
  "fifties",
  "fours",
  "sixes",
  "bowlingInnings",
  "wickets",
  "runsConceded",
  "ballsBowled",
  "economy",
  "bowlingAverage",
  "bowlingStrikeRate",
  "fiveWickets",
  "catches",
  "stumpings",
];

// ============================================================
// HELPER FUNCTIONS
// ============================================================

function heading(title) {
  console.log("=".repeat(65));
  console.log(title);
  console.log("=".repeat(65));
}

function check(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function requiredText(value, field) {
  const result = String(value ?? "").trim();

  check(result.length > 0, `Missing ${field}`);

  return result;
}

function integer(value, field) {
  const raw = String(value ?? "").trim();

  check(
    /^\d+$/.test(raw),
    `Invalid integer ${field}: ${raw}`
  );

  const number = Number(raw);

  check(
    Number.isSafeInteger(number) && number >= 0,
    `Invalid ${field}: ${raw}`
  );

  return number;
}

function rate(value, field, numerator, denominator) {
  const raw = String(value ?? "").trim();

  if (denominator === 0) {
    check(
      raw === "",
      `${field} must be empty when denominator is zero`
    );

    return null;
  }

  check(raw !== "", `Missing ${field}`);

  const number = Number(raw);

  check(
    Number.isFinite(number) && number >= 0,
    `Invalid ${field}: ${raw}`
  );

  const expected = numerator / denominator;

  const tolerance = Math.max(
    0.000001,
    Math.abs(expected) * 0.0000001
  );

  check(
    Math.abs(number - expected) <= tolerance,
    `${field} calculation mismatch`
  );

  return number;
}

function fileHash(file) {
  return crypto
    .createHash("sha256")
    .update(fs.readFileSync(file))
    .digest("hex");
}

// ============================================================
// LOAD VERIFIED COMPETITION MAP
// ============================================================

function loadCompetitionMap() {
  heading("LOADING COMPETITION MAP");

  check(
    fs.existsSync(MAP_FILE),
    "Competition map missing"
  );

  const content = fs
    .readFileSync(MAP_FILE, "utf8")
    .replace(/^\uFEFF/, "");

  const items = JSON.parse(content);

  check(
    Array.isArray(items),
    "Competition map must be an array"
  );

  assert.equal(
    items.length,
    EXPECTED.competitions
  );

  const map = new Map();

  let mdmCount = 0;

  for (const item of items) {
    const id = requiredText(
      item.competitionId,
      "competitionId"
    );

    check(
      !map.has(id),
      `Duplicate competition: ${id}`
    );

    const originalFormat = requiredText(
      item.format,
      "format"
    ).toLowerCase();

    check(
      ["test", "odi", "t20", "mdm", "unknown"]
        .includes(originalFormat),
      `Unsupported format: ${originalFormat}`
    );

    // This mapping is specific to the verified
    // competition map for the December 2026 candidate.

    const format =
      originalFormat === "unknown"
        ? "mdm"
        : originalFormat;

    if (originalFormat === "unknown") {
      mdmCount++;
    }

    map.set(id, {
      id,

      name: requiredText(
        item.name,
        "competitionName"
      ),

      season: requiredText(
        item.season,
        "season"
      ),

      originalFormat,
      format,
    });
  }

  assert.equal(
    mdmCount,
    EXPECTED.mdmCompetitions,
    "Unexpected number of unknown competitions"
  );

  console.log("Competitions:", map.size);

  console.log(
    "Verified unknown to MDM mappings:",
    mdmCount
  );

  return map;
}

// ============================================================
// CHECK CURRENT MONGODB COMPETITIONS
// ============================================================

async function loadDatabaseCompetitions(map) {
  heading("CHECKING EXISTING COMPETITIONS");

  const documents = await Competition
    .find({})
    .lean();

  assert.equal(
    documents.length,
    EXPECTED.competitions
  );

  const seen = new Set();

  const updated = [];

  for (const document of documents) {
    const item = map.get(
      document.competitionId
    );

    check(
      item,
      `Unmapped competition: ${document.competitionId}`
    );

    check(
      !seen.has(document.competitionId),
      "Duplicate database competition"
    );

    seen.add(document.competitionId);

    assert.equal(
      String(document.season).trim(),
      item.season,
      `Season mismatch: ${item.id}`
    );

    assert.equal(
      document.format,
      item.originalFormat,
      `Database format mismatch: ${item.id}`
    );

    const corrected = {
      ...document,
      format: item.format,
    };

    const model = new Competition(corrected);

    const error = model.validateSync();

    if (error) {
      throw error;
    }

    updated.push(corrected);
  }

  console.log(
    "Existing competitions checked:",
    updated.length
  );

  console.log(
    "MDM competitions prepared:",
    updated.filter(item => item.format === "mdm").length
  );

  return updated;
}

// ============================================================
// TRANSFORM CSV RECORD
// ============================================================

function transform(row, map) {
  const competitionId = requiredText(
    row.competitionId,
    "competitionId"
  );

  const competition = map.get(competitionId);

  check(
    competition,
    `Unknown competition: ${competitionId}`
  );

  const playerId = requiredText(
    row.playerId,
    "playerId"
  );

  check(
    !playerId.startsWith("name:"),
    `Fallback player ID: ${playerId}`
  );

  const season = requiredText(
    row.season,
    "season"
  );

  assert.equal(
    season,
    competition.season,
    `CSV season mismatch: ${competitionId}`
  );

  assert.equal(
    row.format.trim().toLowerCase(),
    competition.originalFormat,
    `CSV format mismatch: ${competitionId}`
  );

  const matches = integer(
    row.matches,
    "matches"
  );

  const battingInnings = integer(
    row.battingInnings,
    "battingInnings"
  );

  const bowlingInnings = integer(
    row.bowlingInnings,
    "bowlingInnings"
  );

  const runs = integer(row.runs, "runs");

  const balls = integer(row.balls, "balls");

  const outs = integer(row.outs, "outs");

  const wickets = integer(
    row.wickets,
    "wickets"
  );

  const conceded = integer(
    row.runsConceded,
    "runsConceded"
  );

  const ballsBowled = integer(
    row.ballsBowled,
    "ballsBowled"
  );

  check(matches > 0, "Zero matches");

  check(
    outs <= battingInnings,
    "Outs exceed batting innings"
  );

  const document = {
    playerId,

    playerName: requiredText(
      row.player,
      "player"
    ),

    competitionId,

    competitionName: requiredText(
      row.competitionName,
      "competitionName"
    ),

    season,

    format: competition.format,

    team: {
      id: "",
      name: requiredText(row.team, "team"),
      shortName: "",
    },

    batting: {
      matches,

      innings: battingInnings,

      runs,
      balls,
      outs,

      highestScore: integer(
        row.highestScore,
        "highestScore"
      ),

      average: rate(
        row.average,
        "average",
        runs,
        outs
      ),

      strikeRate: rate(
        row.strikeRate,
        "strikeRate",
        runs * 100,
        balls
      ),

      hundreds: integer(
        row.hundreds,
        "hundreds"
      ),

      fifties: integer(
        row.fifties,
        "fifties"
      ),

      fours: integer(
        row.fours,
        "fours"
      ),

      sixes: integer(
        row.sixes,
        "sixes"
      ),
    },

    bowling: {
      matches,

      innings: bowlingInnings,

      wickets,

      runsConceded: conceded,

      ballsBowled,

      bowlingAverage: rate(
        row.bowlingAverage,
        "bowlingAverage",
        conceded,
        wickets
      ),

      economy: rate(
        row.economy,
        "economy",
        conceded * 6,
        ballsBowled
      ),

      bowlingStrikeRate: rate(
        row.bowlingStrikeRate,
        "bowlingStrikeRate",
        ballsBowled,
        wickets
      ),

      fiveWickets: integer(
        row.fiveWickets,
        "fiveWickets"
      ),

      // The CSV does not provide ten-wicket hauls.
      tenWickets: null,
    },

    fielding: {
      catches: integer(
        row.catches,
        "catches"
      ),

      stumpings: integer(
        row.stumpings,
        "stumpings"
      ),
    },

    source: "cricsheet",

    lastUpdated: new Date(),
  };

  check(
    document.batting.highestScore <= runs,
    "Highest score exceeds runs"
  );

  check(
    document.batting.fours * 4 +
    document.batting.sixes * 6 <= runs,
    "Boundary runs exceed total runs"
  );

  check(
    document.batting.hundreds +
    document.batting.fifties <= battingInnings,
    "Milestones exceed batting innings"
  );

  check(
    document.bowling.fiveWickets <= bowlingInnings,
    "Five-wicket hauls exceed bowling innings"
  );

  return document;
}

// ============================================================
// CREATE CSV STREAM
// ============================================================

function createCsvStream() {
  return fs.createReadStream(CSV_FILE).pipe(
    parse({
      bom: true,

      columns(headers) {
        assert.deepEqual(
          [...headers].sort(),
          [...REQUIRED_COLUMNS].sort(),
          "CSV header mismatch"
        );

        return headers;
      },

      skip_empty_lines: true,

      relax_column_count: false,

      trim: true,
    })
  );
}

// ============================================================
// IPL 2025 VERIFICATION
// ============================================================

function verifyIPL(records) {
  heading("IPL 2025 VERIFICATION");

  assert.equal(records.length, 202);

  const wickets = records.reduce(
    (total, item) =>
      total + item.bowling.wickets,
    0
  );

  assert.equal(wickets, 830);

  console.log("[PASS] IPL records:", records.length);

  console.log("[PASS] IPL wickets:", wickets);

  const tests = [
    ["M Prasidh Krishna", "bowling", "wickets", 25],
    ["JR Hazlewood", "bowling", "wickets", 22],
    ["JJ Bumrah", "bowling", "wickets", 18],
    ["MA Starc", "bowling", "wickets", 14],
    ["V Kohli", "batting", "runs", 657],
    ["RG Sharma", "batting", "runs", 418],
    ["B Sai Sudharsan", "batting", "runs", 759],
    ["KL Rahul", "batting", "runs", 539],
  ];

  for (const [name, group, field, value] of tests) {
    const found = records.filter(
      item => item.playerName === name
    );

    assert.equal(
      found.length,
      1,
      `Unexpected player matches: ${name}`
    );

    assert.equal(
      found[0][group][field],
      value,
      `Incorrect statistic: ${name}`
    );

    console.log(
      "[PASS]",
      name,
      "|",
      field,
      "=",
      value
    );
  }
}

// ============================================================
// COMPLETE DRY-RUN VALIDATION
// ============================================================

async function validateCSV(map) {
  heading("FULL CSV AND MONGOOSE VALIDATION");

  check(
    fs.existsSync(CSV_FILE),
    "CSV file missing"
  );

  const uniqueKeys = new Set();

  const uniquePlayers = new Set();

  const competitionIds = new Set();

  const ipl = [];

  const totals = {
    records: 0,

    runs: 0,
    wickets: 0,

    ballsFaced: 0,
    ballsBowled: 0,

    catches: 0,
    stumpings: 0,

    hundreds: 0,
    fifties: 0,

    fours: 0,
    sixes: 0,

    combined: 0,

    formats: {
      t20: 0,
      odi: 0,
      test: 0,
      mdm: 0,
    },
  };

  let estimatedBytes = 0;

  for await (const row of createCsvStream()) {
    try {
      const document = transform(row, map);

      const key = JSON.stringify([
        document.playerId,
        document.competitionId,
        document.season,
      ]);

      check(
        !uniqueKeys.has(key),
        `Duplicate record: ${key}`
      );

      uniqueKeys.add(key);

      uniquePlayers.add(document.playerId);

      competitionIds.add(document.competitionId);

      const model = new Statistics(document);

      const error = model.validateSync();

      if (error) {
        throw error;
      }

      const object = model.toObject();

      estimatedBytes +=
        mongoose.mongo.BSON.calculateObjectSize(object);

      assert.equal(
        object.batting.outs,
        document.batting.outs
      );

      assert.equal(
        object.bowling.wickets,
        document.bowling.wickets
      );

      totals.records++;

      totals.runs += object.batting.runs;

      totals.wickets += object.bowling.wickets;

      totals.ballsFaced += object.batting.balls;

      totals.ballsBowled += object.bowling.ballsBowled;

      totals.catches += object.fielding.catches;

      totals.stumpings += object.fielding.stumpings;

      totals.hundreds += object.batting.hundreds;

      totals.fifties += object.batting.fifties;

      totals.fours += object.batting.fours;

      totals.sixes += object.batting.sixes;

      totals.formats[object.format]++;

      if (
        object.batting.innings > 0 &&
        object.bowling.innings > 0
      ) {
        totals.combined++;
      }

      if (object.competitionId === IPL_ID) {
        ipl.push(object);
      }

      if (totals.records % 5000 === 0) {
        console.log(
          `Validated ${totals.records.toLocaleString("en-US")}` +
          ` / ${EXPECTED.records.toLocaleString("en-US")}`
        );
      }
    } catch (error) {
      throw new Error(
        `CSV record ${totals.records + 1} | ` +
        `${row.player} | ${row.competitionId} | ` +
        error.message
      );
    }
  }

  heading("DATASET VALIDATION RESULTS");

  for (const [field, value] of Object.entries(totals)) {
    if (field === "formats") {
      continue;
    }

    assert.equal(
      value,
      EXPECTED[field],
      `Mismatch in ${field}`
    );

    console.log("[PASS]", field, "=", value);
  }

  assert.equal(
    uniquePlayers.size,
    EXPECTED.players
  );

  assert.equal(
    competitionIds.size,
    EXPECTED.competitions
  );

  assert.equal(
    uniqueKeys.size,
    EXPECTED.records
  );

  console.log(
    "[PASS] Unique players:",
    uniquePlayers.size
  );

  console.log(
    "[PASS] Unique competitions:",
    competitionIds.size
  );

  console.log("[PASS] Duplicate records: 0");

  assert.deepEqual(
    totals.formats,
    EXPECTED.formats
  );

  heading("CORRECTED FORMAT DISTRIBUTION");

  for (const [format, count] of Object.entries(
    totals.formats
  )) {
    console.log(format, "=", count);
  }

  verifyIPL(ipl);

  console.log(
    "Estimated statistics BSON size before timestamps and indexes:",
    (estimatedBytes / 1024 ** 2).toFixed(2),
    "MiB"
  );

  return totals;
}

// ============================================================
// CREATE STAGING COLLECTIONS
// ============================================================

async function stageData(map, competitions) {
  heading("CREATING ISOLATED STAGING COLLECTIONS");

  const db = mongoose.connection.db;

  const suffix =
    Date.now() + "_" + crypto.randomUUID().slice(0, 8);

  const statsName =
    "competitionstatistics_v2_stage_" + suffix;

  const competitionsName =
    "competitions_v2_stage_" + suffix;

  console.log("Statistics staging:", statsName);

  console.log("Competitions staging:", competitionsName);

  const statsCollection =
    await db.createCollection(statsName);

  const competitionCollection =
    await db.createCollection(competitionsName);

  await statsCollection.createIndex(
    {
      playerId: 1,
      competitionId: 1,
      season: 1,
    },
    {
      unique: true,
    }
  );

  await competitionCollection.createIndex(
    {
      competitionId: 1,
    },
    {
      unique: true,
    }
  );

  for (
    let i = 0;
    i < competitions.length;
    i += BATCH_SIZE
  ) {
    await competitionCollection.insertMany(
      competitions.slice(i, i + BATCH_SIZE),
      {
        ordered: true,
      }
    );
  }

  console.log(
    "[PASS] Staged competitions:",
    competitions.length
  );

  let batch = [];

  let inserted = 0;

  async function flush() {
    if (batch.length === 0) {
      return;
    }

    const result = await statsCollection.insertMany(
      batch,
      {
        ordered: true,
      }
    );

    inserted += result.insertedCount;

    batch = [];

    if (
      inserted % 5000 === 0 ||
      inserted === EXPECTED.records
    ) {
      console.log(
        "Inserted:",
        inserted,
        "/",
        EXPECTED.records
      );
    }
  }

  for await (const row of createCsvStream()) {
    const document = transform(row, map);

    const model = new Statistics(document);

    const error = model.validateSync();

    if (error) {
      throw error;
    }

    const object = model.toObject();

    const now = new Date();

    object.createdAt = now;
    object.updatedAt = now;

    batch.push(object);

    if (batch.length >= BATCH_SIZE) {
      await flush();
    }
  }

  await flush();

  assert.equal(inserted, EXPECTED.records);

  heading("POST-IMPORT STAGING VERIFICATION");

  assert.equal(
    await statsCollection.countDocuments({}),
    EXPECTED.records
  );

  assert.equal(
    await competitionCollection.countDocuments({}),
    EXPECTED.competitions
  );

  assert.equal(
    await competitionCollection.countDocuments({
      format: "mdm",
    }),
    EXPECTED.mdmCompetitions
  );

  assert.equal(
    await statsCollection.countDocuments({
      format: "mdm",
    }),
    EXPECTED.formats.mdm
  );

  const [summary] = await statsCollection.aggregate([
    {
      $group: {
        _id: null,

        runs: {
          $sum: "$batting.runs",
        },

        wickets: {
          $sum: "$bowling.wickets",
        },

        catches: {
          $sum: "$fielding.catches",
        },

        stumpings: {
          $sum: "$fielding.stumpings",
        },
      },
    },
  ]).toArray();

  assert.equal(summary.runs, EXPECTED.runs);

  assert.equal(summary.wickets, EXPECTED.wickets);

  assert.equal(summary.catches, EXPECTED.catches);

  assert.equal(
    summary.stumpings,
    EXPECTED.stumpings
  );

  console.log("[PASS] Staging batting runs:", summary.runs);

  console.log("[PASS] Staging wickets:", summary.wickets);

  console.log("[PASS] Staging catches:", summary.catches);

  console.log(
    "[PASS] Staging stumpings:",
    summary.stumpings
  );

  const ipl = await statsCollection.find({
    competitionId: IPL_ID,
  }).toArray();

  verifyIPL(ipl);

  heading("STAGING IMPORT SUCCESSFUL");

  console.log("Statistics collection:", statsName);

  console.log("Competitions collection:", competitionsName);

  console.log("Original collections unchanged");

  console.log("Application has not been switched");

  console.log("Staging review required before promotion");
}

// ============================================================
// MAIN
// ============================================================

async function main() {
  heading("CRICKET COMPETITION STATISTICS V2 IMPORTER");

  check(
    ["--dry-run", "--stage"].includes(MODE) &&
    process.argv.length <= 3,
    "Use exactly --dry-run or --stage"
  );

  console.log("Mode:", MODE);

  console.log("CSV:", CSV_FILE);

  check(
    Boolean(process.env.MONGODB_URI),
    "MONGODB_URI missing"
  );

  check(
    fs.existsSync(CSV_FILE),
    "CSV file missing"
  );

  check(
    fs.existsSync(MAP_FILE),
    "Competition map missing"
  );

  const csvHash = fileHash(CSV_FILE);

  const mapHash = fileHash(MAP_FILE);

  console.log("CSV SHA256:", csvHash);

  console.log("Map SHA256:", mapHash);

  const map = loadCompetitionMap();

  await mongoose.connect(
    process.env.MONGODB_URI,
    {
      autoIndex: false,
      autoCreate: false,
      serverSelectionTimeoutMS: 15000,
    }
  );

  console.log("[PASS] MongoDB connected");

  const existingStatistics =
    await Statistics.countDocuments({});

  console.log(
    "Existing statistics:",
    existingStatistics
  );

  const competitions =
    await loadDatabaseCompetitions(map);

  await validateCSV(map);

  assert.equal(
    fileHash(CSV_FILE),
    csvHash,
    "CSV changed during validation"
  );

  assert.equal(
    fileHash(MAP_FILE),
    mapHash,
    "Competition map changed during validation"
  );

  if (MODE === "--dry-run") {
    heading("DRY RUN SUCCESSFUL");

    console.log("All CSV records validated");

    console.log("All competition mappings validated");

    console.log("All Mongoose documents validated");

    console.log("Database writes: 0");

    console.log("Existing collections unchanged");

    console.log("Ready for staging review");

    return;
  }

  await stageData(map, competitions);

  assert.equal(
    fileHash(CSV_FILE),
    csvHash,
    "CSV changed during staging. Do not promote."
  );
}

main()
  .catch(error => {
    console.error("==========================================");

    console.error("IMPORT FAILED");

    console.error(error.message);

    console.error(
      "Do not promote incomplete staging collections."
    );

    console.error("==========================================");

    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });