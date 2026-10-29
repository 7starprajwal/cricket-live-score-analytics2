const historicalDataService = require("../services/historical/historicalDataService");

async function getHistoricalMatches(req, res) {
  try {
    const {
      q = "",
      type = "",
      season = "",
      page = 1,
      limit = 20,
    } = req.query;

    const result = historicalDataService.searchHistoricalMatches({
      query: q,
      type,
      season,
      page,
      limit,
    });

    return res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Historical matches error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load historical matches",
    });
  }
}

async function getHistoricalMatch(req, res) {
  try {
    const { matchId } = req.params;

    const match = historicalDataService.getHistoricalMatch(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Historical match not found",
      });
    }

    return res.json({
      success: true,
      data: match,
    });
  } catch (error) {
    console.error("Historical match error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load historical match",
    });
  }
}

module.exports = {
  getHistoricalMatches,
  getHistoricalMatch,
};
