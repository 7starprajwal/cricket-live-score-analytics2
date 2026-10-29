const Series = require("../models/Series");

function safeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

async function syncSeries(seriesList = []) {
  if (!Array.isArray(seriesList)) {
    throw new Error("seriesList must be an array");
  }

  let synced = 0;

  for (const series of seriesList) {
    if (!series?.id || !series?.name) {
      continue;
    }

    await Series.findOneAndUpdate(
      {
        seriesId: series.id,
      },
      {
        $set: {
          seriesId: series.id,
          name: String(series.name).trim(),
          startDate: series.startDate || "",
          endDate: series.endDate || "",
          odi: safeNumber(series.odi),
          t20: safeNumber(series.t20),
          test: safeNumber(series.test),
          squads: safeNumber(series.squads),
          matches: safeNumber(series.matches),
          lastSyncedAt: new Date(),
          source: "cricketdata",
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );

    synced++;
  }

  return {
    synced,
  };
}

async function getStoredSeries(options = {}) {
  const {
    search,
    limit = 50,
  } = options;

  const safeLimit = Math.min(
    Math.max(Number(limit) || 50, 1),
    100
  );

  const filter = {};

  if (search) {
    filter.name = {
      $regex: search,
      $options: "i",
    };
  }

  return Series.find(filter)
    .sort({
      startDate: -1,
    })
    .limit(safeLimit)
    .lean();
}

async function getStoredSeriesById(seriesId) {
  return Series.findOne({
    seriesId,
  }).lean();
}

async function getSeriesCount() {
  return Series.countDocuments();
}

module.exports = {
  syncSeries,
  getStoredSeries,
  getStoredSeriesById,
  getSeriesCount,
};