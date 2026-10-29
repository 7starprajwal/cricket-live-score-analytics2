
"use strict";

require("dotenv").config({
  path: require("path").join(__dirname, "..", "..", ".env"),
});

const api = require("../services/cricketApiService");

const matchId = process.argv[2];

if (!matchId) {
  console.log(
    "Usage: node backend/src/scripts/checkRawScorecard.js <matchId>"
  );
  process.exit(1);
}

(async () => {
  try {
    console.log("\nChecking cricket provider scorecard...\n");

    const response = await api.getMatchScorecard(matchId);
    const data = response.data || {};

    // Basic match information
    console.log("========== MATCH INFORMATION ==========");
    console.log("Match ID:", data.id ?? "Not provided");
    console.log("Match name:", data.name ?? "Not provided");
    console.log("Match type:", data.matchType ?? "Not provided");
    console.log("Match status:", data.status ?? "Not provided");
    console.log("Match started:", data.matchStarted ?? "Not provided");
    console.log("Match ended:", data.matchEnded ?? "Not provided");

    // Availability flags
    console.log("\n========== DATA AVAILABILITY ==========");
    console.log("fantasyEnabled:", data.fantasyEnabled ?? "Not provided");
    console.log("bbbEnabled:", data.bbbEnabled ?? "Not provided");

    // Score summary
    console.log("\n========== SCORE SUMMARY ==========");
    console.log("Response data keys:", Object.keys(data).join(", "));
    console.log("Score:", JSON.stringify(data.score, null, 2));

    // Innings and scorecard structure
    const innings = Array.isArray(data.scorecard) ? data.scorecard : [];

    console.log("\n========== INNINGS ==========");
    console.log("Innings count:", innings.length);

    innings.forEach((inn, index) => {
      console.log(`\n--- INNINGS ${index + 1} ---`);
      console.log("Innings name:", inn.inning ?? "Not provided");
      console.log("Innings keys:", Object.keys(inn).join(", "));
      console.log("Totals:", JSON.stringify(inn.totals ?? {}, null, 2));
      console.log("Extras:", JSON.stringify(inn.extras ?? {}, null, 2));

      console.log(
        "First batter:",
        JSON.stringify((inn.batting || [])[0] ?? null, null, 2)
      );

      console.log(
        "First bowler:",
        JSON.stringify((inn.bowling || [])[0] ?? null, null, 2)
      );

      console.log(
        "First catching record:",
        JSON.stringify((inn.catching || [])[0] ?? null, null, 2)
      );

      // Check for delivery-level data in this innings.
      const possibleDeliveryKeys = [
        "balls",
        "deliveries",
        "ballByBall",
        "commentary",
      ];

      for (const key of possibleDeliveryKeys) {
        if (inn[key] !== undefined) {
          console.log(
            `Possible delivery data (${key}):`,
            JSON.stringify(inn[key]).slice(0, 1500)
          );
        }
      }
    });

    // Check the top-level response for delivery data.
    console.log("\n========== DELIVERY DATA CHECK ==========");

    const possibleTopLevelKeys = [
      "balls",
      "deliveries",
      "ballByBall",
      "commentary",
      "ballByBallData",
    ];

    let foundDeliveryData = false;

    for (const key of possibleTopLevelKeys) {
      if (data[key] !== undefined) {
        foundDeliveryData = true;
        console.log(
          `Possible delivery data (${key}):`,
          JSON.stringify(data[key]).slice(0, 1500)
        );
      }
    }

    if (!foundDeliveryData) {
      console.log(
        "No obvious delivery-level fields found in the scorecard response."
      );
      console.log(
        "This does not rule out a separate provider endpoint for live deliveries."
      );
    }

    // Provider API usage
    console.log("\n========== API USAGE ==========");
    console.log(
      "Hits today:",
      response.info?.hitsToday ?? "Not provided"
    );
    console.log(
      "Hits limit:",
      response.info?.hitsLimit ?? "Not provided"
    );

    console.log("\nDiagnostic completed successfully.");
  } catch (error) {
    console.error("\nDiagnostic failed:", error.message);

    if (error.status) {
      console.error("HTTP/provider status:", error.status);
    }

    if (error.endpoint) {
      console.error("Endpoint:", error.endpoint);
    }

    process.exitCode = 1;
  }
})();
