const fs = require("fs");
const path = require("path");
const AdmZip = require("adm-zip");

require("dotenv").config();

const connectDB = require("../config/db");
const Competition = require("../models/Competition");

const ZIP_PATH = path.resolve(
  __dirname,
  "../../../ml/data/raw/cricsheet/all_json.zip"
);

function normalizeFormat(matchType) {
  const type = String(matchType || "").toLowerCase();

  if (type === "test") return "test";
  if (type === "odi" || type === "odm") return "odi";
  if (type === "t20" || type === "it20") return "t20";

  return "unknown";
}

function createCompetitionId(name, season, format) {
  return `${String(name || "unknown")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-${String(season || "unknown")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-${format}`;
}

async function importCompetitions() {
  if (!fs.existsSync(ZIP_PATH)) {
    throw new Error(`Cricsheet ZIP not found: ${ZIP_PATH}`);
  }

  console.log("");
  console.log("======================================");
  console.log("?? Cricsheet Competition Importer");
  console.log("======================================");
  console.log(`?? Source: ${ZIP_PATH}`);
  console.log("");

  const zip = new AdmZip(ZIP_PATH);
  const entries = zip
    .getEntries()
    .filter(
      (entry) =>
        !entry.isDirectory &&
        entry.entryName.endsWith(".json")
    );

  console.log(`?? JSON files found: ${entries.length}`);
  console.log("");

  const competitions = new Map();

  let processed = 0;
  let skipped = 0;

  for (const entry of entries) {
    try {
      const data = JSON.parse(entry.getData().toString("utf8"));
      const info = data.info || {};
      const event = info.event || {};

      const competitionName = String(event.name || "").trim();

      if (!competitionName) {
        skipped++;
        continue;
      }

      const matchId = path.basename(entry.entryName, ".json");

      const season = String(info.season || "").trim();
      const format = normalizeFormat(info.match_type);
      const teamType = String(info.team_type || "").trim();

      const competitionId = createCompetitionId(
        competitionName,
        season,
        format
      );

      const matchNumber =
        Number.isFinite(Number(event.match_number))
          ? Number(event.match_number)
          : null;

      const dates = Array.isArray(info.dates)
        ? info.dates.map((date) => String(date))
        : [];

      const firstDate = dates.length > 0 ? dates[0] : "";

      const teams = Array.isArray(info.teams)
        ? info.teams.map((team) => String(team))
        : [];

      const match = {
        matchId,
        matchNumber,
        date: firstDate,
        venue: String(info.venue || ""),
        teams,
      };

      if (!competitions.has(competitionId)) {
        competitions.set(competitionId, {
          competitionId,
          name: competitionName,
          season,
          format,
          teamType,
          matches: new Map(),
        });
      }

      const competition = competitions.get(competitionId);

      competition.matches.set(matchId, match);

      processed++;

      if (processed % 1000 === 0) {
        console.log(`Processed: ${processed}/${entries.length}`);
      }
    } catch (error) {
      skipped++;
      console.error(
        `Skipped ${entry.entryName}: ${error.message}`
      );
    }
  }

  console.log("");
  console.log(`? Matches processed: ${processed}`);
  console.log(`?? Matches skipped: ${skipped}`);
  console.log(`?? Competitions found: ${competitions.size}`);
  console.log("");

  let imported = 0;

  for (const competition of competitions.values()) {
    const matches = Array.from(competition.matches.values());

    await Competition.findOneAndUpdate(
      {
        competitionId: competition.competitionId,
      },
      {
        $set: {
          name: competition.name,
          season: competition.season,
          format: competition.format,
          teamType: competition.teamType,
          matchCount: matches.length,
          matches,
          source: "cricsheet",
          lastUpdated: new Date(),
        },
      },
      {
        upsert: true,
        new: true,
      }
    );

    imported++;
  }

  console.log(`? Competitions imported/updated: ${imported}`);
  console.log("");
  console.log("======================================");
  console.log("?? Competition import completed");
  console.log("======================================");
}

async function main() {
  try {
    await connectDB();
    await importCompetitions();
    process.exit(0);
  } catch (error) {
    console.error("");
    console.error("? Competition import failed:");
    console.error(error);
    process.exit(1);
  }
}

main();
