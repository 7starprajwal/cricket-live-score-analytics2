"use strict";

const Match = require("../models/Match");
const currentMatchesService = require("../services/currentMatchesService");
const { computeCategoryCounts } = require("../services/matchListUtils");

const ALLOWED_TYPES = ["test", "odi", "t20", "unknown"];
const ALLOWED_CATEGORIES = ["international", "other"];

function sendSuccess(res, data, message = "Success") {
  return res.status(200).json({ success: true, message, data });
}

function sendFailure(res, status, message) {
  return res.status(status).json({ success: false, message });
}

function ageSeconds(fetchedAt) {
  const time = Date.parse(fetchedAt);
  return Number.isFinite(time)
    ? Math.max(0, Math.round((Date.now() - time) / 1000))
    : null;
}

/* =========================================================
   GET /api/cricket/matches/current[?category=international|other]
========================================================= */
async function getCurrentMatches(req, res) {
  const category = req.query.category;

  if (category !== undefined && !ALLOWED_CATEGORIES.includes(category)) {
    return sendFailure(
      res,
      400,
      `category must be one of: ${ALLOWED_CATEGORIES.join(", ")}`
    );
  }

  const respond = (payload, overrides, message) => {
    const all = payload.matches || [];
    const visible = category
      ? all.filter((match) => match.category === category)
      : all;

    return sendSuccess(
      res,
      {
        matches: visible,
        meta: payload.meta || {},
        categoryCounts: computeCategoryCounts(all),
        fetchedAt: payload.fetchedAt || null,
        ageSeconds: ageSeconds(payload.fetchedAt),
        partial: Boolean(payload.partial),
        warning: payload.warning || "",
        stale: false,
        providerUnavailable: false,
        cached: false,
        ...overrides,
      },
      message
    );
  };

  try {
    const payload = await currentMatchesService.getCurrentMatches();

    return respond(
      payload,
      { cached: payload.cached, source: payload.source },
      payload.cached
        ? "Current matches retrieved from cache"
        : "Current matches retrieved successfully"
    );
  } catch (error) {
    console.error("Current-match provider failed:", error.message);

    const reason =
      error.code === "CRICKET_PROVIDER_COOLDOWN"
        ? error.message
        : error.code === "BUDGET_LOW"
        ? "The daily request budget for the live provider is nearly used up."
        : "The live provider could not be reached.";

    const lastGood = currentMatchesService.getLastGood();

    if (lastGood) {
      return respond(
        lastGood,
        {
          cached: true,
          source: "provider-stale-cache",
          stale: true,
          providerUnavailable: true,
          retryAfterSeconds: Number(error.retryAfter) || null,
          warning: `${reason} Showing the last successful update.`,
        },
        "Showing last known matches because the live provider is unavailable"
      );
    }

    try {
      const fallback = await currentMatchesService.getDatabaseFallback();

      return respond(
        fallback,
        {
          source: "database-fallback",
          stale: true,
          providerUnavailable: true,
          retryAfterSeconds: Number(error.retryAfter) || null,
          warning: `${reason} Showing stored matches; scores and status may be out of date.`,
        },
        "Showing stored matches because the live provider is unavailable"
      );
    } catch (dbError) {
      console.error("Current-match database fallback failed:", dbError.message);

      return sendFailure(
        res,
        error.status || 502,
        "Unable to retrieve current matches from the provider or database"
      );
    }
  }
}

/* =========================================================
   GET /api/cricket/database/matches
   Query: limit, page, type, started, ended, category, matchId
========================================================= */
async function getDatabaseMatches(req, res) {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const page = Math.max(1, Number(req.query.page) || 1);
    const skip = (page - 1) * limit;

    const base = {};

    if (req.query.type !== undefined) {
      if (!ALLOWED_TYPES.includes(req.query.type)) {
        return sendFailure(
          res,
          400,
          `type must be one of: ${ALLOWED_TYPES.join(", ")}`
        );
      }
      base.matchType = req.query.type;
    }

    if (req.query.started !== undefined) {
      base.matchStarted = req.query.started === "true";
    }

    if (req.query.ended !== undefined) {
      base.matchEnded = req.query.ended === "true";
    }

    if (
      typeof req.query.matchId === "string" &&
      req.query.matchId.trim() !== ""
    ) {
      base.matchId = req.query.matchId.trim().slice(0, 100);
    }

    const category = req.query.category;

    if (category !== undefined && !ALLOWED_CATEGORIES.includes(category)) {
      return sendFailure(
        res,
        400,
        `category must be one of: ${ALLOWED_CATEGORIES.join(", ")}`
      );
    }

    await currentMatchesService.backfillUnclassified();

    const filter = category ? { ...base, category } : base;

    const [docs, total, grouped] = await Promise.all([
      Match.find(filter)
        .sort({ dateTimeGMT: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Match.countDocuments(filter),
      Match.aggregate([
        { $match: base },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
    ]);

    const categoryCounts = {
      all: 0,
      international: 0,
      other: 0,
      unclassified: 0,
    };

    for (const row of grouped) {
      categoryCounts.all += row.count;

      if (row._id === "international") {
        categoryCounts.international += row.count;
      } else if (row._id === "other") {
        categoryCounts.other += row.count;
      } else {
        categoryCounts.unclassified += row.count;
      }
    }

    return sendSuccess(
      res,
      {
        matches: docs.map(currentMatchesService.toApiMatch),
        categoryCounts,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      "Database matches retrieved successfully"
    );
  } catch (error) {
    console.error("Failed to retrieve database matches:", error);

    return sendFailure(
      res,
      error.status || 500,
      "Failed to retrieve database matches"
    );
  }
}

module.exports = { getCurrentMatches, getDatabaseMatches };