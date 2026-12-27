const CompetitionStatistics = require("../models/CompetitionStatistics");

async function getPlayerCompetitionStats(
  playerId,
  competitionId,
  season = ""
) {
  // V2 PLAYER IDENTIFICATION SUPPORT

  if (
    typeof playerId !== "string" ||
    typeof competitionId !== "string" ||
    typeof season !== "string"
  ) {
    return null;
  }

  const identifier = playerId.trim();

  const competition = competitionId.trim();

  const selectedSeason = season.trim();

  if (
    !identifier ||
    !competition ||
    identifier.length > 512 ||
    competition.length > 300 ||
    selectedSeason.length > 40
  ) {
    return null;
  }

  const filter = {
    competitionId: competition,
  };

  if (selectedSeason) {
    filter.season = selectedSeason;
  }

  // First try the exact stored player ID.

  const directMatches = await CompetitionStatistics
    .find({
      ...filter,
      playerId: identifier,
    })
    .limit(2)
    .lean();

  if (directMatches.length === 1) {
    return directMatches[0];
  }

  if (directMatches.length > 1) {
    return null;
  }

  // Support legacy competitionId:playerName IDs.

  const legacyPrefix = competition + ":";

  let playerName = identifier;

  if (identifier.startsWith(legacyPrefix)) {

    playerName = identifier
      .slice(legacyPrefix.length)
      .trim();

  } else if (identifier.includes(":")) {

    // Reject IDs belonging to another competition.

    return null;

  }

  if (!playerName || playerName.length > 200) {

    return null;

  }

  // Exact name lookup with ambiguity protection.

  const nameMatches = await CompetitionStatistics
    .find({
      ...filter,
      playerName,
    })
    .limit(2)
    .lean();

  return nameMatches.length === 1
    ? nameMatches[0]
    : null;

}

async function getCompetitionBattingLeaderboard(
  competitionId,
  season = "",
  limit = 10
) {
  const filter = { competitionId };

  if (season) {
    filter.season = season;
  }

  return CompetitionStatistics.find(filter)
    .sort({ "batting.runs": -1 })
    .limit(Math.min(Number(limit) || 10, 100))
    .lean();
}

async function getCompetitionBowlingLeaderboard(
  competitionId,
  season = "",
  limit = 10
) {
  const filter = { competitionId };

  if (season) {
    filter.season = season;
  }

  return CompetitionStatistics.find(filter)
    .sort({ "bowling.wickets": -1 })
    .limit(Math.min(Number(limit) || 10, 100))
    .lean();
}

async function getCompetitionSixesLeaderboard(
  competitionId,
  season = "",
  limit = 10
) {
  const filter = { competitionId };

  if (season) {
    filter.season = season;
  }

  return CompetitionStatistics.find(filter)
    .sort({ "batting.sixes": -1 })
    .limit(Math.min(Number(limit) || 10, 100))
    .lean();
}

async function getCompetitionHighestScores(
  competitionId,
  season = "",
  limit = 10
) {
  const filter = { competitionId };

  if (season) {
    filter.season = season;
  }

  return CompetitionStatistics.find(filter)
    .sort({ "batting.highestScore": -1 })
    .limit(Math.min(Number(limit) || 10, 100))
    .lean();
}

async function getCompetitionCenturiesLeaderboard(
  competitionId,
  season = "",
  limit = 10
) {
  const filter = { competitionId };

  if (season) {
    filter.season = season;
  }

  return CompetitionStatistics.find(filter)
    .sort({ "batting.hundreds": -1 })
    .limit(Math.min(Number(limit) || 10, 100))
    .lean();
}

async function getCompetitionFiftiesLeaderboard(
  competitionId,
  season = "",
  limit = 10
) {
  const filter = { competitionId };

  if (season) {
    filter.season = season;
  }

  return CompetitionStatistics.find(filter)
    .sort({ "batting.fifties": -1 })
    .limit(Math.min(Number(limit) || 10, 100))
    .lean();
}

async function getCompetitionRecords(
  competitionId,
  season = ""
) {
  const filter = { competitionId };

  if (season) {
    filter.season = season;
  }

  const [
    mostRuns,
    mostWickets,
    highestScore,
    mostSixes,
    mostHundreds,
    mostFifties,
  ] = await Promise.all([
    CompetitionStatistics.findOne(filter)
      .sort({ "batting.runs": -1 })
      .lean(),

    CompetitionStatistics.findOne(filter)
      .sort({ "bowling.wickets": -1 })
      .lean(),

    CompetitionStatistics.findOne(filter)
      .sort({ "batting.highestScore": -1 })
      .lean(),

    CompetitionStatistics.findOne(filter)
      .sort({ "batting.sixes": -1 })
      .lean(),

    CompetitionStatistics.findOne(filter)
      .sort({ "batting.hundreds": -1 })
      .lean(),

    CompetitionStatistics.findOne(filter)
      .sort({ "batting.fifties": -1 })
      .lean(),
  ]);

  return {
    mostRuns,
    mostWickets,
    highestScore,
    mostSixes,
    mostHundreds,
    mostFifties,
  };
}

module.exports = {
  getPlayerCompetitionStats,
  getCompetitionBattingLeaderboard,
  getCompetitionBowlingLeaderboard,
  getCompetitionSixesLeaderboard,
  getCompetitionHighestScores,
  getCompetitionCenturiesLeaderboard,
  getCompetitionFiftiesLeaderboard,
  getCompetitionRecords,
};
