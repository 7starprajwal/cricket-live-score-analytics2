const Team = require("../models/Team");

async function getAllTeams(options = {}) {
  const {
    country,
    type,
    search,
    limit = 50,
  } = options;

  const safeLimit = Math.min(
    Math.max(Number(limit) || 50, 1),
    100
  );

  const filter = {};

  if (country) {
    filter.country = {
      $regex: country,
      $options: "i",
    };
  }

  if (type) {
    filter.type = type.toLowerCase();
  }

  if (search) {
    filter.$or = [
      {
        name: {
          $regex: search,
          $options: "i",
        },
      },
      {
        shortName: {
          $regex: search,
          $options: "i",
        },
      },
    ];
  }

  const teams = await Team.find(filter)
    .sort({
      name: 1,
    })
    .limit(safeLimit)
    .lean();

  return teams;
}

async function getTeamById(teamId) {
  const team = await Team.findOne({
    teamId,
  }).lean();

  return team;
}

async function getTeamsByCountry(country, limit = 50) {
  const safeLimit = Math.min(
    Math.max(Number(limit) || 50, 1),
    100
  );

  const teams = await Team.find({
    country: {
      $regex: country,
      $options: "i",
    },
  })
    .sort({
      name: 1,
    })
    .limit(safeLimit)
    .lean();

  return teams;
}

async function getTeamsByType(type, limit = 50) {
  const safeLimit = Math.min(
    Math.max(Number(limit) || 50, 1),
    100
  );

  const teams = await Team.find({
    type: type.toLowerCase(),
  })
    .sort({
      name: 1,
    })
    .limit(safeLimit)
    .lean();

  return teams;
}

async function searchTeams(search, limit = 20) {
  const safeLimit = Math.min(
    Math.max(Number(limit) || 20, 1),
    50
  );

  const teams = await Team.find({
    $or: [
      {
        name: {
          $regex: search,
          $options: "i",
        },
      },
      {
        shortName: {
          $regex: search,
          $options: "i",
        },
      },
    ],
  })
    .sort({
      name: 1,
    })
    .limit(safeLimit)
    .lean();

  return teams;
}

async function createOrUpdateTeam(teamData) {
  const {
    teamId,
    name,
    shortName,
    image,
    country,
    type,
    matchesPlayed,
    won,
    lost,
    tied,
    noResults,
  } = teamData;

  if (!teamId || !name) {
    throw new Error("teamId and name are required");
  }

  const team = await Team.findOneAndUpdate(
    {
      teamId,
    },
    {
      $set: {
        teamId,
        name,
        shortName: shortName || "",
        image: image || "",
        country: country || "",
        type: type || "unknown",
        matchesPlayed: Number(matchesPlayed) || 0,
        won: Number(won) || 0,
        lost: Number(lost) || 0,
        tied: Number(tied) || 0,
        noResults: Number(noResults) || 0,
        lastSyncedAt: new Date(),
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
    }
  ).lean();

  return team;
}

async function deleteTeam(teamId) {
  const result = await Team.deleteOne({
    teamId,
  });

  return result.deletedCount > 0;
}

async function getTeamCount() {
  return Team.countDocuments();
}

module.exports = {
  getAllTeams,
  getTeamById,
  getTeamsByCountry,
  getTeamsByType,
  searchTeams,
  createOrUpdateTeam,
  deleteTeam,
  getTeamCount,
};