const {
  getHistoricalBalls,
} = require("../services/historical/historicalBallService");

async function getHistoricalBallsController(req, res) {
  try {
    const { matchId, inningsNumber } = req.params;

    const result = await getHistoricalBalls(
      matchId,
      inningsNumber
    );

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
    console.error("Historical ball-by-ball error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load historical ball-by-ball data",
      error: error.message,
    });
  }
}

module.exports = {
  getHistoricalBallsController,
};
