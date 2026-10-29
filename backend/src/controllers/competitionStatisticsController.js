const competitionStatisticsService = require("../services/competitionStatisticsService");

function getLimit(value) {
  const limit = Number(value);
  if (!Number.isFinite(limit) || limit <= 0) {
    return 10;
  }

  return Math.min(Math.floor(limit), 100);
}

async function getPlayerCompetitionStats(req, res) {
  try {
    const { playerId, competitionId } = req.params;
    const season = req.query.season || "";

    const data =
      await competitionStatisticsService.getPlayerCompetitionStats(
        playerId,
        competitionId,
        season
      );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Competition statistics not found",
      });
    }

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("getPlayerCompetitionStats error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch player competition statistics",
    });
  }
}

async function getBattingLeaderboard(req, res) {
  try {
    const { competitionId } = req.params;
    const season = req.query.season || "";
    const limit = getLimit(req.query.limit);

    const data =
      await competitionStatisticsService.getCompetitionBattingLeaderboard(
        competitionId,
        season,
        limit
      );

    res.json({
      success: true,
      competitionId,
      season,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("getBattingLeaderboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch batting leaderboard",
    });
  }
}

async function getBowlingLeaderboard(req, res) {
  try {
    const { competitionId } = req.params;
    const season = req.query.season || "";
    const limit = getLimit(req.query.limit);

    const data =
      await competitionStatisticsService.getCompetitionBowlingLeaderboard(
        competitionId,
        season,
        limit
      );

    res.json({
      success: true,
      competitionId,
      season,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("getBowlingLeaderboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch bowling leaderboard",
    });
  }
}

async function getSixesLeaderboard(req, res) {
  try {
    const { competitionId } = req.params;
    const season = req.query.season || "";
    const limit = getLimit(req.query.limit);

    const data =
      await competitionStatisticsService.getCompetitionSixesLeaderboard(
        competitionId,
        season,
        limit
      );

    res.json({
      success: true,
      competitionId,
      season,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("getSixesLeaderboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch sixes leaderboard",
    });
  }
}

async function getHighestScores(req, res) {
  try {
    const { competitionId } = req.params;
    const season = req.query.season || "";
    const limit = getLimit(req.query.limit);

    const data =
      await competitionStatisticsService.getCompetitionHighestScores(
        competitionId,
        season,
        limit
      );

    res.json({
      success: true,
      competitionId,
      season,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("getHighestScores error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch highest scores",
    });
  }
}

async function getCenturiesLeaderboard(req, res) {
  try {
    const { competitionId } = req.params;
    const season = req.query.season || "";
    const limit = getLimit(req.query.limit);

    const data =
      await competitionStatisticsService.getCompetitionCenturiesLeaderboard(
        competitionId,
        season,
        limit
      );

    res.json({
      success: true,
      competitionId,
      season,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("getCenturiesLeaderboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch centuries leaderboard",
    });
  }
}

async function getFiftiesLeaderboard(req, res) {
  try {
    const { competitionId } = req.params;
    const season = req.query.season || "";
    const limit = getLimit(req.query.limit);

    const data =
      await competitionStatisticsService.getCompetitionFiftiesLeaderboard(
        competitionId,
        season,
        limit
      );

    res.json({
      success: true,
      competitionId,
      season,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("getFiftiesLeaderboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch fifties leaderboard",
    });
  }
}

async function getCompetitionRecords(req, res) {
  try {
    const { competitionId } = req.params;
    const season = req.query.season || "";

    const data =
      await competitionStatisticsService.getCompetitionRecords(
        competitionId,
        season
      );

    res.json({
      success: true,
      competitionId,
      season,
      data,
    });
  } catch (error) {
    console.error("getCompetitionRecords error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch competition records",
    });
  }
}

module.exports = {
  getPlayerCompetitionStats,
  getBattingLeaderboard,
  getBowlingLeaderboard,
  getSixesLeaderboard,
  getHighestScores,
  getCenturiesLeaderboard,
  getFiftiesLeaderboard,
  getCompetitionRecords,
};
