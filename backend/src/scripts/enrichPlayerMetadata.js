
const path = require("path");
const mongoose = require("mongoose");

require("dotenv").config({
  path: path.join(__dirname, "..", "..", ".env"),
});

const Player = require("../models/Player");
const PlayerStatistics = require("../models/PlayerStatistics");

function normalizeName(name) {
  return String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

// Explicit mappings for known Cricsheet/player-directory differences.
const aliases = {
  "v kohli": "virat kohli",
  "rg sharma": "rohit sharma",
};

function isMissing(value) {
  if (value === null || value === undefined) return true;

  if (typeof value === "string") {
    return ["", "unknown", "n/a", "null", "undefined"].includes(
      value.trim().toLowerCase()
    );
  }

  return false;
}

function findMatchingPlayer(statPlayer, playersByName) {
  const statName = normalizeName(statPlayer.playerName);

  if (!statName) return null;

  // Explicit alias.
  const aliasName = aliases[statName];

  if (aliasName && playersByName.has(aliasName)) {
    return playersByName.get(aliasName);
  }

  // Exact normalized name.
  if (playersByName.has(statName)) {
    return playersByName.get(statName);
  }

  // Safe abbreviated-first-name match, e.g. V Kohli -> Virat Kohli.
  const parts = statName.split(" ");

  if (parts.length < 2 || parts[0].length !== 1) {
    return null;
  }

  const firstInitial = parts[0];
  const surname = parts[parts.length - 1];
  const candidates = [];

  for (const [fullName, player] of playersByName.entries()) {
    const fullParts = fullName.split(" ");

    if (fullParts.length < 2) continue;

    if (
      fullParts[0].startsWith(firstInitial) &&
      fullParts[fullParts.length - 1] === surname
    ) {
      candidates.push(player);
    }
  }

  // Ambiguous names must never be guessed.
  return candidates.length === 1 ? candidates[0] : null;
}

function addMissingField(fields, target, source, field) {
  if (isMissing(target[field]) && !isMissing(source[field])) {
    fields[field] = source[field];
  }
}

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from backend/.env");
  }

  console.log("======================================");
  console.log("PLAYER METADATA ENRICHMENT");
  console.log("======================================");

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected.");

  const [sourcePlayers, statPlayers] = await Promise.all([
    Player.find({}).lean(),
    PlayerStatistics.find({}).lean(),
  ]);

  console.log(`Source Player records: ${sourcePlayers.length}`);
  console.log(`Statistics records: ${statPlayers.length}`);

  // Index profile records by normalized name.
  // If multiple profiles share a name, mark that name as ambiguous.
  const playersByName = new Map();
  const ambiguousNames = new Set();

  for (const player of sourcePlayers) {
    const key = normalizeName(player.name);

    if (!key) continue;

    if (playersByName.has(key)) {
      ambiguousNames.add(key);
      playersByName.delete(key);
    } else if (!ambiguousNames.has(key)) {
      playersByName.set(key, player);
    }
  }

  // Explicit aliases are used only when their target is unambiguous.
  for (const [alias, target] of Object.entries(aliases)) {
    if (
      ambiguousNames.has(target) ||
      !playersByName.has(target)
    ) {
      continue;
    }

    playersByName.set(alias, playersByName.get(target));
  }

  const metadataFields = [
    "country",
    "role",
    "battingStyle",
    "bowlingStyle",
    "playerImage",
    "dateOfBirth",
    "placeOfBirth",
  ];

  let matched = 0;
  let updated = 0;
  let preserved = 0;
  let unmatched = 0;

  const operations = [];

  for (const statPlayer of statPlayers) {
    const source = findMatchingPlayer(
      statPlayer,
      playersByName
    );

    if (!source) {
      unmatched++;
      continue;
    }

    matched++;

    const fields = {};

    // Copy only fields supported by both schemas.
    // Existing values in the statistics record are preserved.
    for (const field of metadataFields) {
      if (
        field in PlayerStatistics.schema.paths &&
        field in Player.schema.paths
      ) {
        addMissingField(fields, statPlayer, source, field);
      }
    }

    if (Object.keys(fields).length === 0) {
      preserved++;
      continue;
    }

    fields.lastUpdated = new Date();

    operations.push({
      updateOne: {
        filter: { _id: statPlayer._id },
        update: { $set: fields },
      },
    });

    updated++;
  }

  const BATCH_SIZE = 500;

  for (let i = 0; i < operations.length; i += BATCH_SIZE) {
    await PlayerStatistics.bulkWrite(
      operations.slice(i, i + BATCH_SIZE),
      { ordered: false }
    );
  }

  console.log("");
  console.log("======================================");
  console.log("ENRICHMENT COMPLETE");
  console.log("======================================");
  console.log(`Matched records: ${matched}`);
  console.log(`Records updated: ${updated}`);
  console.log(`Records already populated: ${preserved}`);
  console.log(`Records without a safe match: ${unmatched}`);
  console.log("======================================");

  for (const name of ["V Kohli", "RG Sharma"]) {
    const player = await PlayerStatistics.findOne({
      playerName: name,
    })
      .select(
        "playerName country role battingStyle bowlingStyle playerImage dateOfBirth placeOfBirth"
      )
      .lean();

    console.log(`\nVerification — ${name}:`);
    console.log(player || "No matching statistics record found.");
  }
}

main()
  .catch((error) => {
    console.error("\nMETADATA ENRICHMENT FAILED:");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
