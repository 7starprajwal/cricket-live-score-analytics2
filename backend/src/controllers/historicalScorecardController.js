const {
  getHistoricalScorecard,
} = require("../services/historical/historicalScorecardService");

async function getHistoricalScorecardController(req, res) {
  try {
    const { matchId } = req.params;

    const result = await getHistoricalScorecard(matchId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Historical match not found",
      });
    }

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Historical scorecard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate historical scorecard",
      error: error.message,
    });
  }
}

module.exports = {
  getHistoricalScorecardController,
};
