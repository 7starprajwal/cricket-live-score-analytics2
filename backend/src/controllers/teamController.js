const teamService = require("../services/teamService");

async function getTeams(req, res) {
  try {
    const {
      country,
      type,
      search,
      limit = 50,
    } = req.query;

    const teams = await teamService.getAllTeams({
      country,
      type,
      search,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: teams,
      meta: {
        count: teams.length,
        limit: Math.min(
          Math.max(Number(limit) || 50, 1),
          100
        ),
        filters: {
          country: country || null,
          type: type || null,
          search: search || null,
        },
      },
    });
  } catch (error) {
    console.error("Get teams error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch teams",
    });
  }
}

async function getTeamById(req, res) {
  try {
    const { teamId } = req.params;

    const team = await teamService.getTeamById(teamId);

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Team not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: team,
    });
  } catch (error) {
    console.error("Get team error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch team",
    });
  }
}

async function getTeamsByCountry(req, res) {
  try {
    const { country } = req.params;
    const { limit = 50 } = req.query;

    if (!country) {
      return res.status(400).json({
        success: false,
        message: "Country is required",
      });
    }

    const teams = await teamService.getTeamsByCountry(
      country,
      limit
    );

    return res.status(200).json({
      success: true,
      data: teams,
      meta: {
        country,
        count: teams.length,
      },
    });
  } catch (error) {
    console.error("Get teams by country error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch teams by country",
    });
  }
}

async function getTeamsByType(req, res) {
  try {
    const { type } = req.params;
    const { limit = 50 } = req.query;

    if (!type) {
      return res.status(400).json({
        success: false,
        message: "Team type is required",
      });
    }

    const teams = await teamService.getTeamsByType(
      type,
      limit
    );

    return res.status(200).json({
      success: true,
      data: teams,
      meta: {
        type,
        count: teams.length,
      },
    });
  } catch (error) {
    console.error("Get teams by type error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch teams by type",
    });
  }
}

async function searchTeams(req, res) {
  try {
    const { q } = req.query;
    const { limit = 20 } = req.query;

    if (!q || !q.trim()) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const teams = await teamService.searchTeams(
      q.trim(),
      limit
    );

    return res.status(200).json({
      success: true,
      data: teams,
      meta: {
        query: q.trim(),
        count: teams.length,
      },
    });
  } catch (error) {
    console.error("Search teams error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to search teams",
    });
  }
}

async function getTeamCount(req, res) {
  try {
    const count = await teamService.getTeamCount();

    return res.status(200).json({
      success: true,
      data: {
        count,
      },
    });
  } catch (error) {
    console.error("Get team count error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch team count",
    });
  }
}

module.exports = {
  getTeams,
  getTeamById,
  getTeamsByCountry,
  getTeamsByType,
  searchTeams,
  getTeamCount,
};