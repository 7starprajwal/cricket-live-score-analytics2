const CompetitionStatistics = require("../models/CompetitionStatistics");

async function getPlayerCompetitionStats(
  playerId,
  competitionId,
  season = ""
) {
  const filter = {
    playerId,
    competitionId,
  };

  if (season) {
    filter.season = season;
  }

  return CompetitionStatistics.findOne(filter).lean();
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
