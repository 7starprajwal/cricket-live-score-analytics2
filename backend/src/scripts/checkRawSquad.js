"use strict";

// Read-only diagnostic: shape of match_squad and match_info for one match.
require("dotenv").config({
  path: require("path").join(__dirname, "..", "..", ".env"),
});

const api = require("../services/cricketApiService");

const matchId = process.argv[2];

if (!matchId) {
  console.log("Usage: node src/scripts/checkRawSquad.js <matchId>");
  process.exit(1);
}

(async () => {
  try {
    const squad = await api.getMatchSquad(matchId);
    const teams = Array.isArray(squad.data) ? squad.data : [];

    console.log("squad status:", squad.status);
    console.log("squad data is array:", Array.isArray(squad.data), "| teams:", teams.length);

    teams.forEach((team, i) => {
      const players = Array.isArray(team.players) ? team.players : [];
      const keys = new Set();
      players.forEach((p) => Object.keys(p || {}).forEach((k) => keys.add(k)));

      console.log(`--- team ${i + 1} keys:`, Object.keys(team).join(", "));
      console.log("teamName:", JSON.stringify(team.teamName), "| players:", players.length);
      console.log("player keys seen:", [...keys].join(", "));
      console.log("sample:", JSON.stringify(players.slice(0, 2)));
    });

    if (teams.length === 0) {
      console.log("raw squad data:", JSON.stringify(squad.data));
      console.log("other top-level keys:", Object.keys(squad).join(", "));
    }
  } catch (error) {
    console.log("squad failed:", error.message);
  }

  try {
    const info = await api.getMatchInfo(matchId);
    const data = info.data || {};
    console.log("match_info keys:", Object.keys(data).join(", "));
    console.log("hasSquad:", data.hasSquad, "| tossWinner:", data.tossWinner, "| tossChoice:", data.tossChoice);
    console.log(`hits: ${info.info?.hitsToday}/${info.info?.hitsLimit}`);
  } catch (error) {
    console.log("match_info failed:", error.message);
  }
})();