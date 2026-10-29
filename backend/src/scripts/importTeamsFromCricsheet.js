const fs = require("fs");
const path = require("path");
const readline = require("readline");

const dotenv = require("dotenv");
dotenv.config();

const connectDB = require("../config/db");
const Team = require("../models/Team");

const CSV_PATH =
  "D:\\Final_project_cricket_data\\processed\\deliveries.csv";

function normalizeTeamName(name) {
  return String(name || "")
    .trim()
    .replace(/\s+/g, " ");
}

function createTeamId(name) {
  return normalizeTeamName(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

async function importTeams() {
  console.log("");
  console.log("======================================");
  console.log("🏏 Cricsheet Team Import");
  console.log("======================================");

  if (!fs.existsSync(CSV_PATH)) {
    throw new Error(`Cricsheet CSV not found: ${CSV_PATH}`);
  }

  console.log("📂 Reading:");
  console.log(CSV_PATH);
  console.log("");

  const teams = new Set();

  const fileStream = fs.createReadStream(CSV_PATH);

  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });

  let header = null;
  let teamIndex = -1;
  let oppositionIndex = -1;

  for await (const line of rl) {
    if (!line.trim()) {
      continue;
    }

    if (!header) {
      header = line.split(",");

      teamIndex = header.indexOf("team");
      oppositionIndex = header.indexOf("opposition");

      if (teamIndex === -1 || oppositionIndex === -1) {
        throw new Error(
          "Required columns 'team' and 'opposition' were not found."
        );
      }

      continue;
    }

    const columns = line.split(",");

    const team = normalizeTeamName(columns[teamIndex]);
    const opposition = normalizeTeamName(columns[oppositionIndex]);

    if (team) {
      teams.add(team);
    }

    if (opposition) {
      teams.add(opposition);
    }
  }

  console.log(`📊 Unique teams found: ${teams.size}`);
  console.log("");

  await connectDB();

  let imported = 0;

  for (const teamName of teams) {
    const teamId = createTeamId(teamName);

    await Team.findOneAndUpdate(
      { teamId },
      {
        $set: {
          teamId,
          name: teamName,
          shortName: "",
          image: "",
          country: "",
          type: "unknown",
          lastSyncedAt: new Date(),
          source: "cricsheet",
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );

    imported++;

    if (imported % 100 === 0) {
      console.log(`Imported ${imported}/${teams.size} teams...`);
    }
  }

  const total = await Team.countDocuments();

  console.log("");
  console.log("======================================");
  console.log("✅ Team Import Completed");
  console.log("======================================");
  console.log(`Teams found: ${teams.size}`);
  console.log(`Teams imported/updated: ${imported}`);
  console.log(`Teams in MongoDB: ${total}`);
  console.log("======================================");
  console.log("");

  process.exit(0);
}

importTeams().catch((error) => {
  console.error("");
  console.error("❌ Team import failed:");
  console.error(error);
  console.error("");

  process.exit(1);
});