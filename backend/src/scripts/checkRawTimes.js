"use strict";

// Read-only: prints the raw dateTimeGMT strings exactly as the provider sends them.
require("dotenv").config({
  path: require("path").join(__dirname, "..", "..", ".env"),
});

const api = require("../services/cricketApiService");

(async () => {
  try {
    const response = await api.getCurrentMatches(0);
    const rows = Array.isArray(response.data) ? response.data : [];

    for (const m of rows.slice(0, 8)) {
      console.log(
        JSON.stringify({
          name: String(m.name).slice(0, 45),
          date: m.date,
          dateTimeGMT: m.dateTimeGMT,
        })
      );
    }

    console.log(`hits: ${response.info?.hitsToday}/${response.info?.hitsLimit}`);
  } catch (error) {
    console.log("failed:", error.message);
  }
})();