const express = require("express");

const {
  getSeries,
  getSeriesById,
  getSeriesCount,
} = require("../controllers/seriesController");

const router = express.Router();

router.get("/", getSeries);

router.get("/count", getSeriesCount);

router.get("/:seriesId", getSeriesById);

module.exports = router;