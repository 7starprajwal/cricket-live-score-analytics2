const dotenv = require("dotenv");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const csv = require("csv-parser");

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

const CompetitionStatistics = require("../models/CompetitionStatistics");

const INPUT = path.resolve(
  "D:/Final_project_cricket_data/statistics/competition/competition_player_statistics_real.csv"
);

const BATCH_SIZE = 1000;

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

async function main() {
  try {
    console.log("=".repeat(70));
    console.log("IMPORTING COMPETITION PLAYER STATISTICS");
    console.log("=".repeat(70));

    if (!fs.existsSync(INPUT)) {
      throw new Error(`CSV file not found: ${INPUT}`);
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected");

    let batch = [];
    let processed = 0;

    const stream = fs
      .createReadStream(INPUT)
      .pipe(csv());

    for await (const row of stream) {
      const document = {
        playerId: `${row.competitionId}:${row.player}`,
        playerName: row.player,
        competitionId: row.competitionId,
        competitionName: row.competitionName,
        season: row.season,
        format: ["test", "odi", "t20"].includes(
          String(row.format).toLowerCase()
        )
          ? String(row.format).toLowerCase()
          : "unknown",

        team: {
          id: "",
          name: row.team || "",
          shortName: "",
        },

        batting: {
          matches: number(row.matches),
          innings: row.playerRole === "batting"
            ? number(row.innings)
            : 0,
          runs: number(row.runs),
          balls: number(row.balls),
          highestScore: number(row.highestScore),
          average: number(row.average),
          strikeRate: number(row.strikeRate),
          hundreds: number(row.hundreds),
          fifties: number(row.fifties),
          fours: number(row.fours),
          sixes: number(row.sixes),
        },

        bowling: {
          matches: number(row.matches),
          innings: row.playerRole === "bowling"
            ? number(row.innings)
            : 0,
          wickets: number(row.wickets),
          runsConceded: number(row.runsConceded),
          ballsBowled: number(row.ballsBowled),
          economy: number(row.economy),
          bowlingAverage: number(row.bowlingAverage),
          bowlingStrikeRate: number(row.bowlingStrikeRate),
        },

        fielding: {
          catches: 0,
          stumpings: 0,
        },

        source: "cricsheet",
        lastUpdated: new Date(),
      };

      batch.push({
        updateOne: {
          filter: {
            playerId: document.playerId,
            competitionId: document.competitionId,
            season: document.season,
          },
          update: {
            $set: document,
          },
          upsert: true,
        },
      });

      if (batch.length >= BATCH_SIZE) {
        await CompetitionStatistics.bulkWrite(batch, {
          ordered: false,
        });

        processed += batch.length;

        console.log(
          `Imported/updated records: ${processed.toLocaleString()}`
        );

        batch = [];
      }
    }

    if (batch.length > 0) {
      await CompetitionStatistics.bulkWrite(batch, {
        ordered: false,
      });

      processed += batch.length;
    }

    const total = await CompetitionStatistics.countDocuments();

    console.log("");
    console.log("=".repeat(70));
    console.log("IMPORT COMPLETE");
    console.log("=".repeat(70));
    console.log(`Processed CSV records: ${processed.toLocaleString()}`);
    console.log(`MongoDB documents: ${total.toLocaleString()}`);
    console.log("=".repeat(70));

    await mongoose.disconnect();
  } catch (error) {
    console.error("");
    console.error("IMPORT FAILED");
    console.error(error);

    try {
      await mongoose.disconnect();
    } catch {}

    process.exit(1);
  }
}

main();
