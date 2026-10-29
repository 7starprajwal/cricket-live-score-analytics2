const express = require("express");

const {
  getTeams,
  getTeamById,
  getTeamsByCountry,
  getTeamsByType,
  searchTeams,
  getTeamCount,
} = require("../controllers/teamController");

const router = express.Router();

router.get("/", getTeams);

router.get("/count", getTeamCount);

router.get("/search", searchTeams);

router.get("/country/:country", getTeamsByCountry);

router.get("/type/:type", getTeamsByType);

router.get("/:teamId", getTeamById);

module.exports = router;