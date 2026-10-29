const competitionService = require("../services/competitionService");

function getPositiveNumber(value, fallback) {
  const number = Number(value);

  if (!Number.isFinite(number) || number <= 0) {
    return fallback;
  }

  return Math.floor(number);
}

async function getAllCompetitions(req, res) {
  try {
    const result = await competitionService.getAllCompetitions({
      season: req.query.season || "",
      format: req.query.format || "",
      teamType: req.query.teamType || "",
      search: req.query.search || "",
      limit: getPositiveNumber(req.query.limit, 20),
      page: getPositiveNumber(req.query.page, 1),
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("getAllCompetitions error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch competitions",
    });
  }
}

async function getCompetitionById(req, res) {
  try {
    const { competitionId } = req.params;

    const competition =
      await competitionService.getCompetitionById(competitionId);

    if (!competition) {
      return res.status(404).json({
        success: false,
        message: "Competition not found",
      });
    }

    res.status(200).json({
      success: true,
      data: competition,
    });
  } catch (error) {
    console.error("getCompetitionById error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch competition",
    });
  }
}

async function getCompetitionMatches(req, res) {
  try {
    const { competitionId } = req.params;

    const result = await competitionService.getCompetitionMatches(
      competitionId,
      getPositiveNumber(req.query.limit, 100),
      getPositiveNumber(req.query.page, 1)
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Competition not found",
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("getCompetitionMatches error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch competition matches",
    });
  }
}

async function getCompetitionsBySeason(req, res) {
  try {
    const { season } = req.params;

    const competitions =
      await competitionService.getCompetitionsBySeason(
        season,
        getPositiveNumber(req.query.limit, 100)
      );

    res.status(200).json({
      success: true,
      season,
      count: competitions.length,
      data: competitions,
    });
  } catch (error) {
    console.error("getCompetitionsBySeason error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch competitions by season",
    });
  }
}

async function getCompetitionsByFormat(req, res) {
  try {
    const { format } = req.params;

    const allowedFormats = ["test", "odi", "t20", "unknown"];

    if (!allowedFormats.includes(format.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: "Invalid format",
        allowedFormats,
      });
    }

    const competitions =
      await competitionService.getCompetitionsByFormat(
        format.toLowerCase(),
        getPositiveNumber(req.query.limit, 100)
      );

    res.status(200).json({
      success: true,
      format: format.toLowerCase(),
      count: competitions.length,
      data: competitions,
    });
  } catch (error) {
    console.error("getCompetitionsByFormat error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch competitions by format",
    });
  }
}

async function getCompetitionCount(req, res) {
  try {
    const count = await competitionService.getCompetitionCount();

    res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    console.error("getCompetitionCount error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch competition count",
    });
  }
}

module.exports = {
  getAllCompetitions,
  getCompetitionById,
  getCompetitionMatches,
  getCompetitionsBySeason,
  getCompetitionsByFormat,
  getCompetitionCount,
};
