const seriesSyncService = require("../services/seriesSyncService");

async function getSeries(req, res) {
  try {
    const {
      search,
      limit = 50,
    } = req.query;

    const series = await seriesSyncService.getStoredSeries({
      search,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: series,
      meta: {
        count: series.length,
        limit: Math.min(
          Math.max(Number(limit) || 50, 1),
          100
        ),
        search: search || null,
        source: "mongodb",
      },
    });
  } catch (error) {
    console.error("Get stored series error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch series",
    });
  }
}

async function getSeriesById(req, res) {
  try {
    const { seriesId } = req.params;

    const series =
      await seriesSyncService.getStoredSeriesById(seriesId);

    if (!series) {
      return res.status(404).json({
        success: false,
        message: "Series not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: series,
    });
  } catch (error) {
    console.error("Get stored series by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch series",
    });
  }
}

async function getSeriesCount(req, res) {
  try {
    const count = await seriesSyncService.getSeriesCount();

    return res.status(200).json({
      success: true,
      data: {
        count,
      },
    });
  } catch (error) {
    console.error("Get series count error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch series count",
    });
  }
}

module.exports = {
  getSeries,
  getSeriesById,
  getSeriesCount,
};