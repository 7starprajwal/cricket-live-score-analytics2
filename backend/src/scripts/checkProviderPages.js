"use strict";

// Read-only diagnostic. Loads the provider pages we did NOT fetch before
// and reports whether the South Africa v Australia Test is among them.
require("dotenv").config({
  path: require("path").join(__dirname, "..", "..", ".env"),
});

const api = require("../services/cricketApiService");

async function main() {
  for (const offset of [100, 125, 150]) {
    try {
      const response = await api.getCurrentMatches(offset);
      const rows = Array.isArray(response.data) ? response.data : [];
      const found = rows.filter((m) =>
        /South Africa vs Australia/i.test(m.name || "")
      );

      console.log(
        `offset ${offset}: rows=${rows.length}, ` +
          `totalRows=${response.info?.totalRows}, ` +
          `hitsToday=${response.info?.hitsToday}/${response.info?.hitsLimit}, ` +
          `Test found=${found.length > 0}`
      );

      if (found.length) {
        console.log(
          "  ->",
          found[0].name,
          "|",
          found[0].status,
          "| started:",
          found[0].matchStarted,
          "| ended:",
          found[0].matchEnded
        );
      }

      const ranji = rows.filter((m) => /Ranji/i.test(m.name || ""));
      console.log(`  Ranji rows on this page: ${ranji.length}`);
    } catch (error) {
      console.log(`offset ${offset}: failed - ${error.message}`);
    }
  }
}

main();