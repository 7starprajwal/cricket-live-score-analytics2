const dotenv = require("dotenv");
dotenv.config({ path: require("path").resolve(__dirname, "../../.env") });

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const Competition = require("../models/Competition");

const OUTPUT_DIR = path.resolve(
  "D:/Final_project_cricket_data/statistics/competition"
);

const OUTPUT_FILE = path.join(
  OUTPUT_DIR,
  "competition_match_map.json"
);

async function main() {
  try {
    console.log("==============================================");
    console.log("EXPORTING COMPETITION MATCH MAPPING");
    console.log("==============================================");

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected");

    const competitions = await Competition.find({})
      .select(
        "competitionId name season format teamType matchCount matches"
      )
      .lean();

    console.log(`Competitions found: ${competitions.length}`);

    const output = competitions.map((competition) => ({
      competitionId: competition.competitionId,
      name: competition.name,
      season: competition.season,
      format: competition.format,
      teamType: competition.teamType,
      matchCount: competition.matchCount || 0,
      matchIds: (competition.matches || [])
        .map((match) => String(match.matchId))
        .filter(Boolean),
    }));

    fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    fs.writeFileSync(
      OUTPUT_FILE,
      JSON.stringify(output, null, 2),
      "utf8"
    );

    const totalMatchReferences = output.reduce(
      (total, competition) =>
        total + competition.matchIds.length,
      0
    );

    const uniqueMatchIds = new Set();

    for (const competition of output) {
      for (const matchId of competition.matchIds) {
        uniqueMatchIds.add(matchId);
      }
    }

    console.log("");
    console.log("==============================================");
    console.log("EXPORT COMPLETE");
    console.log("==============================================");
    console.log(`Competitions: ${output.length}`);
    console.log(`Match references: ${totalMatchReferences}`);
    console.log(`Unique match IDs: ${uniqueMatchIds.size}`);
    console.log(`Output: ${OUTPUT_FILE}`);
    console.log("==============================================");

    await mongoose.disconnect();
  } catch (error) {
    console.error("");
    console.error("EXPORT FAILED");
    console.error(error);
    process.exit(1);
  }
}

main();
