const PlayerStatistics = require("../models/PlayerStatistics");

function safeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function calculateBattingStats(innings = []) {
  let runs = 0;
  let balls = 0;
  let highestScore = 0;
  let hundreds = 0;
  let fifties = 0;
  let fours = 0;
  let sixes = 0;

  for (const inningsData of innings) {
    const score = safeNumber(inningsData.runs);
    const faced = safeNumber(inningsData.balls);

    runs += score;
    balls += faced;

    if (score > highestScore) {
      highestScore = score;
    }

    if (score >= 100) {
      hundreds += 1;
    } else if (score >= 50) {
      fifties += 1;
    }

    fours += safeNumber(inningsData.fours);
    sixes += safeNumber(inningsData.sixes);
  }

  const dismissals = innings.filter(
    (inningsData) => inningsData.dismissed === true
  ).length;

  const average =
    dismissals > 0 ? runs / dismissals : runs;

  const strikeRate =
    balls > 0 ? (runs / balls) * 100 : 0;

  return {
    innings: innings.length,
    runs,
    balls,
    highestScore,
    average: Number(average.toFixed(2)),
    strikeRate: Number(strikeRate.toFixed(2)),
    hundreds,
    fifties,
    fours,
    sixes,
  };
}

function calculateBowlingStats(innings = []) {
  let wickets = 0;
  let runsConceded = 0;
  let ballsBowled = 0;
  let fiveWickets = 0;
  let tenWickets = 0;

  for (const inningsData of innings) {
    const inningsWickets = safeNumber(inningsData.wickets);

    wickets += inningsWickets;
    runsConceded += safeNumber(inningsData.runsConceded);
    ballsBowled += safeNumber(inningsData.balls);

    if (inningsWickets >= 10) {
      tenWickets += 1;
    } else if (inningsWickets >= 5) {
      fiveWickets += 1;
    }
  }

  const bowlingAverage =
    wickets > 0 ? runsConceded / wickets : 0;

  const economy =
    ballsBowled > 0
      ? (runsConceded / ballsBowled) * 6
      : 0;

  const bowlingStrikeRate =
    wickets > 0 ? ballsBowled / wickets : 0;

  return {
    wickets,
    runsConceded,
    ballsBowled,
    bowlingAverage: Number(bowlingAverage.toFixed(2)),
    economy: Number(economy.toFixed(2)),
    bowlingStrikeRate: Number(
      bowlingStrikeRate.toFixed(2)
    ),
    fiveWickets,
    tenWickets,
  };
}

function calculateFormScore({
  average = 0,
  strikeRate = 0,
  wickets = 0,
  economy = 0,
}) {
  const battingComponent =
    Math.min(average, 60) * 0.5 +
    Math.min(strikeRate, 180) * 0.2;

  const bowlingComponent =
    Math.min(wickets, 20) * 1.5 +
    (economy > 0
      ? Math.max(0, 10 - economy) * 1.5
      : 0);

  return Number(
    Math.min(
      100,
      battingComponent + bowlingComponent
    ).toFixed(2)
  );
}

async function savePlayerStatistics({
  playerId,
  playerName,
  country,
  role,
  formats,
  career,
  recentForm,
}) {
  if (!playerId) {
    throw new Error("playerId is required");
  }

  if (!playerName) {
    throw new Error("playerName is required");
  }

  const form = recentForm || {};

  const formScore = calculateFormScore({
    average: form.average,
    strikeRate: form.strikeRate,
    wickets: form.wickets,
    economy: form.economy,
  });

  const statistics = await PlayerStatistics.findOneAndUpdate(
    { playerId },
    {
      playerId,
      playerName,
      country: country || "",
      role: role || "",
      formats: formats || {},
      career: career || {},
      recentForm: {
        ...form,
        formScore,
      },
      lastUpdated: new Date(),
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );

  return statistics;
}

async function getPlayerStatistics(playerId) {
  const statistics = await PlayerStatistics.findOne({
    playerId,
  });

  if (!statistics) {
    throw new Error("Player statistics not found");
  }

  return statistics;
}

async function getTopPlayers({
  format = "career",
  category = "runs",
  limit = 10,
} = {}) {
  const safeLimit = Math.min(
    Math.max(Number(limit) || 10, 1),
    100
  );

  let sortField;

  if (format === "career") {
    sortField = `career.${category}`;
  } else {
    sortField = `formats.${format}.${category}`;
  }

  return PlayerStatistics.find({
    [sortField]: { $gt: 0 },
  })
    .sort({ [sortField]: -1 })
    .limit(safeLimit)
    .select(
      "playerId playerName country role formats career recentForm"
    );
}

async function getPlayerComparison(playerIds = []) {
  if (!Array.isArray(playerIds) || playerIds.length < 2) {
    throw new Error(
      "At least two player IDs are required"
    );
  }

  const uniqueIds = [...new Set(playerIds)].slice(0, 5);

  return PlayerStatistics.find({
    playerId: { $in: uniqueIds },
  }).select(
    "playerId playerName country role formats career recentForm"
  );
}

module.exports = {
  safeNumber,
  calculateBattingStats,
  calculateBowlingStats,
  calculateFormScore,
  savePlayerStatistics,
  getPlayerStatistics,
  getTopPlayers,
  getPlayerComparison,
};
