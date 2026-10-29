const Competition = require("../models/Competition");

async function getAllCompetitions({
  season = "",
  format = "",
  teamType = "",
  search = "",
  limit = 20,
  page = 1,
} = {}) {
  const filter = {};

  if (season) {
    filter.season = season;
  }

  if (format) {
    filter.format = format;
  }

  if (teamType) {
    filter.teamType = teamType;
  }

  if (search) {
    filter.name = {
      $regex: search,
      $options: "i",
    };
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const [competitions, total] = await Promise.all([
    Competition.find(filter)
      .sort({ season: -1, name: 1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),

    Competition.countDocuments(filter),
  ]);

  return {
    competitions,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      pages: Math.ceil(total / safeLimit),
    },
  };
}

async function getCompetitionById(competitionId) {
  return Competition.findOne({
    competitionId,
  }).lean();
}

async function getCompetitionMatches(
  competitionId,
  limit = 100,
  page = 1
) {
  const competition = await Competition.findOne({
    competitionId,
  }).lean();

  if (!competition) {
    return null;
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const matches = competition.matches || [];

  return {
    competitionId,
    competitionName: competition.name,
    season: competition.season,
    total: matches.length,
    page: safePage,
    limit: safeLimit,
    matches: matches.slice(skip, skip + safeLimit),
  };
}

async function getCompetitionsBySeason(season, limit = 100) {
  return Competition.find({
    season,
  })
    .sort({ name: 1 })
    .limit(Math.min(Number(limit) || 100, 200))
    .lean();
}

async function getCompetitionsByFormat(format, limit = 100) {
  return Competition.find({
    format,
  })
    .sort({ season: -1, name: 1 })
    .limit(Math.min(Number(limit) || 100, 200))
    .lean();
}

async function getCompetitionCount() {
  return Competition.countDocuments();
}

module.exports = {
  getAllCompetitions,
  getCompetitionById,
  getCompetitionMatches,
  getCompetitionsBySeason,
  getCompetitionsByFormat,
  getCompetitionCount,
};
