const cricketApiService = require("../services/cricketApiService");
const cricketNormalizer = require("../services/cricketNormalizer");
const cache = require("../services/cricketCacheService");
const Match = require("../models/Match");
const Series = require("../models/Series");
const Player = require("../models/Player");
/* =========================================================
   HELPER
========================================================= */
function sendSuccess(res, data, message = "Success") {
  return res.status(200).json({
    success: true,
    message,
    data,
  });
}
function sendError(res, error, defaultMessage) {
  console.error(defaultMessage, error);
  return res.status(error.status || 500).json({
    success: false,
    message:
      error.message || defaultMessage,
  });
}
/* =========================================================
   CURRENT MATCHES
   GET /api/cricket/matches/current
========================================================= */
async function getCurrentMatches(req, res) {
  try {
    const cached = cache.getCurrentMatches();
    if (cached) {
      return sendSuccess(
        res,
        {
          ...cached,
          cached: true,
          source: "provider-cache",
        },
        "Current matches retrieved from cache"
      );
    }
    const response = await cricketApiService.getCurrentMatches();
    const normalized =
      cricketNormalizer.normalizeCurrentMatches(response);
    // Save successfully fetched provider data to MongoDB.
    try {
      for (const match of normalized.matches || []) {
        if (!match.id) continue;
        await Match.findOneAndUpdate(
          { matchId: match.id },
          {
            $set: {
              matchId: match.id,
              name: match.name,
              matchType: match.matchType,
              status: match.status,
              venue: match.venue,
              date: match.date,
              dateTimeGMT: match.dateTimeGMT
                ? new Date(match.dateTimeGMT)
                : null,
              teams: match.teams,
              teamInfo: match.teamInfo,
              score: match.score,
              seriesId: match.seriesId,
              fantasyEnabled: match.fantasyEnabled,
              bbbEnabled: match.bbbEnabled,
              hasSquad: match.hasSquad,
              matchStarted: match.matchStarted,
              matchEnded: match.matchEnded,
              lastSyncedAt: new Date(),
            },
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );
      }
    } catch (dbError) {
      console.error(
        "Current matches MongoDB sync failed:",
        dbError.message
      );
    }
    // Cache only a successful provider response.
    cache.setCurrentMatches(normalized);
    return sendSuccess(
      res,
      {
        ...normalized,
        cached: false,
        source: "provider",
      },
      "Current matches retrieved successfully"
    );
  } catch (error) {
    console.error(
      "Current-match provider failed; using database fallback:",
      error.message
    );
    // Provider timeout or failure: serve the records we already have.
    try {
      const matches = await Match.find({})
        .sort({ dateTimeGMT: -1 })
        .limit(100)
        .lean();
      return sendSuccess(
        res,
        {
          matches,
          cached: false,
          source: "database-fallback",
          providerUnavailable: true,
        },
        "Showing stored matches because the live provider is unavailable"
      );
    } catch (dbError) {
      console.error(
        "Current-match database fallback failed:",
        dbError.message
      );
      return sendError(
        res,
        error,
        "Unable to retrieve current matches from the provider or database"
      );
    }
  }
}
/* =========================================================
   SERIES LIST
   GET /api/cricket/series
========================================================= */
async function getSeries(req, res) {
  try {
    const offset = Math.max(
      0,
      Number(req.query.offset) || 0
    );
    const cached =
      cache.getSeries(offset);
    if (cached) {
      return sendSuccess(
        res,
        {
          ...cached,
          cached: true,
        },
        "Series retrieved from cache"
      );
    }
    const response =
      await cricketApiService.getSeries(
        offset
      );
    const normalized =
      cricketNormalizer.normalizeSeriesList(
        response
      );
    cache.setSeries(
      offset,
      normalized
    );
    try {
      for (const series of normalized.series) {
        if (!series.id) continue;
        await Series.findOneAndUpdate(
          {
            seriesId: series.id,
          },
          {
            $set: {
              seriesId: series.id,
              name: series.name,
              startDate:
                series.startDate,
              endDate:
                series.endDate,
              odi: series.odi,
              t20: series.t20,
              test: series.test,
              squads: series.squads,
              matches: series.matches,
              lastSyncedAt: new Date(),
            },
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );
      }
    } catch (dbError) {
      console.error(
        "Series MongoDB sync failed:",
        dbError.message
      );
    }
    return sendSuccess(
      res,
      {
        ...normalized,
        cached: false,
      },
      "Series retrieved successfully"
    );
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to retrieve series"
    );
  }
}
/* =========================================================
   SERIES INFO
   GET /api/cricket/series/:seriesId
========================================================= */
async function getSeriesInfo(req, res) {
  try {
    const { seriesId } =
      req.params;
    if (!seriesId) {
      return res.status(400).json({
        success: false,
        message: "seriesId is required",
      });
    }
    const cached =
      cache.getSeriesInfo(
        seriesId
      );
    if (cached) {
      return sendSuccess(
        res,
        {
          ...cached,
          cached: true,
        },
        "Series information retrieved from cache"
      );
    }
    const response =
      await cricketApiService.getSeriesInfo(
        seriesId
      );
    const normalized =
      cricketNormalizer.normalizeSeriesInfo(
        response
      );
    cache.setSeriesInfo(
      seriesId,
      normalized
    );
    /*
     * Save the main series information.
     */
    try {
      if (normalized.info.id) {
        await Series.findOneAndUpdate(
          {
            seriesId:
              normalized.info.id,
          },
          {
            $set: {
              seriesId:
                normalized.info.id,
              name:
                normalized.info.name,
              startDate:
                normalized.info.startDate,
              endDate:
                normalized.info.endDate,
              odi:
                normalized.info.odi,
              t20:
                normalized.info.t20,
              test:
                normalized.info.test,
              squads:
                normalized.info.squads,
              matches:
                normalized.info.matches,
              lastSyncedAt:
                new Date(),
            },
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );
      }
    } catch (dbError) {
      console.error(
        "Series info MongoDB sync failed:",
        dbError.message
      );
    }
    return sendSuccess(
      res,
      {
        ...normalized,
        cached: false,
      },
      "Series information retrieved successfully"
    );
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to retrieve series information"
    );
  }
}
/* =========================================================
   MATCH INFO
   GET /api/cricket/matches/:matchId
========================================================= */
async function getMatchInfo(req, res) {
  try {
    const { matchId } =
      req.params;
    if (!matchId) {
      return res.status(400).json({
        success: false,
        message: "matchId is required",
      });
    }
    const cached =
      cache.getMatchInfo(
        matchId
      );
    if (cached) {
      return sendSuccess(
        res,
        {
          ...cached,
          cached: true,
        },
        "Match information retrieved from cache"
      );
    }
    const response =
      await cricketApiService.getMatchInfo(
        matchId
      );
    const normalized =
      cricketNormalizer.normalizeMatchInfo(
        response
      );
    cache.setMatchInfo(
      matchId,
      normalized
    );
    /*
     * Synchronize match with MongoDB.
     */
    try {
      const match =
        normalized.match;
      if (match.id) {
        await Match.findOneAndUpdate(
          {
            matchId: match.id,
          },
          {
            $set: {
              matchId: match.id,
              name: match.name,
              matchType:
                match.matchType,
              status: match.status,
              venue: match.venue,
              date: match.date,
              dateTimeGMT:
                match.dateTimeGMT
                  ? new Date(
                      match.dateTimeGMT
                    )
                  : null,
              teams: match.teams,
              teamInfo:
                match.teamInfo,
              score: match.score,
              seriesId:
                match.seriesId,
              fantasyEnabled:
                match.fantasyEnabled,
              bbbEnabled:
                match.bbbEnabled,
              hasSquad:
                match.hasSquad,
              matchStarted:
                match.matchStarted,
              matchEnded:
                match.matchEnded,
              lastSyncedAt:
                new Date(),
            },
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );
      }
    } catch (dbError) {
      console.error(
        "Match MongoDB sync failed:",
        dbError.message
      );
    }
    return sendSuccess(
      res,
      {
        ...normalized,
        cached: false,
      },
      "Match information retrieved successfully"
    );
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to retrieve match information"
    );
  }
}
/* =========================================================
   MATCH SCORECARD
   GET /api/cricket/matches/:matchId/scorecard
========================================================= */
async function getMatchScorecard(req, res) {
  try {
    const { matchId } =
      req.params;
    if (!matchId) {
      return res.status(400).json({
        success: false,
        message: "matchId is required",
      });
    }
    const cached =
      cache.getMatchScorecard(
        matchId
      );
    if (cached) {
      return sendSuccess(
        res,
        {
          ...cached,
          cached: true,
        },
        "Scorecard retrieved from cache"
      );
    }
    const response =
      await cricketApiService.getMatchScorecard(
        matchId
      );
    const normalized =
      cricketNormalizer.normalizeMatchScorecard(
        response
      );
    cache.setMatchScorecard(
      matchId,
      normalized
    );
    return sendSuccess(
      res,
      {
        ...normalized,
        cached: false,
      },
      "Scorecard retrieved successfully"
    );
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to retrieve scorecard"
    );
  }
}
/* =========================================================
   MATCH SQUAD
   GET /api/cricket/matches/:matchId/squad
========================================================= */
async function getMatchSquad(req, res) {
  try {
    const { matchId } =
      req.params;
    if (!matchId) {
      return res.status(400).json({
        success: false,
        message: "matchId is required",
      });
    }
    const cached =
      cache.getMatchSquad(
        matchId
      );
    if (cached) {
      return sendSuccess(
        res,
        {
          ...cached,
          cached: true,
        },
        "Match squad retrieved from cache"
      );
    }
    const response =
      await cricketApiService.getMatchSquad(
        matchId
      );
    const normalized =
      cricketNormalizer.normalizeMatchSquad(
        response
      );
    cache.setMatchSquad(
      matchId,
      normalized
    );
    /*
     * Save players from the squad into MongoDB.
     *
     * We don't need another API request for every
     * player just to create a basic player record.
     */
    try {
      for (const team of normalized.teams) {
        for (const player of team.players) {
          if (!player.id) continue;
          await Player.findOneAndUpdate(
            {
              playerId:
                player.id,
            },
            {
              $set: {
                playerId:
                  player.id,
                name:
                  player.name,
                role:
                  player.role,
                battingStyle:
                  player.battingStyle,
                bowlingStyle:
                  player.bowlingStyle,
                country:
                  player.country,
                playerImage:
                  player.playerImage,
                lastSyncedAt:
                  new Date(),
              },
              $addToSet: {
                teams: {
                  name:
                    team.teamName,
                  shortName:
                    team.shortName,
                  image:
                    team.image,
                },
              },
            },
            {
              upsert: true,
              new: true,
              setDefaultsOnInsert: true,
            }
          );
        }
      }
    } catch (dbError) {
      console.error(
        "Squad player MongoDB sync failed:",
        dbError.message
      );
    }
    return sendSuccess(
      res,
      {
        ...normalized,
        cached: false,
      },
      "Match squad retrieved successfully"
    );
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to retrieve match squad"
    );
  }
}
/* =========================================================
   PLAYER INFO
   GET /api/cricket/players/:playerId
========================================================= */
async function getPlayerInfo(req, res) {
  try {
    const { playerId } =
      req.params;
    if (!playerId) {
      return res.status(400).json({
        success: false,
        message: "playerId is required",
      });
    }
    const cached =
      cache.getPlayerInfo(
        playerId
      );
    if (cached) {
      return sendSuccess(
        res,
        {
          ...cached,
          cached: true,
        },
        "Player information retrieved from cache"
      );
    }
    const response =
      await cricketApiService.getPlayerInfo(
        playerId
      );
    const normalized =
      cricketNormalizer.normalizePlayerInfo(
        response
      );
    cache.setPlayerInfo(
      playerId,
      normalized
    );
    /*
     * Save/update complete player information.
     */
    try {
      const player =
        normalized.player;
      if (player.id) {
        await Player.findOneAndUpdate(
          {
            playerId:
              player.id,
          },
          {
            $set: {
              playerId:
                player.id,
              name:
                player.name,
              role:
                player.role,
              battingStyle:
                player.battingStyle,
              bowlingStyle:
                player.bowlingStyle,
              country:
                player.country,
              playerImage:
                player.playerImage,
              dateOfBirth:
                player.dateOfBirth,
              placeOfBirth:
                player.placeOfBirth,
              batting:
                player.batting,
              bowling:
                player.bowling,
              info:
                player.info,
              lastSyncedAt:
                new Date(),
            },
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );
      }
    } catch (dbError) {
      console.error(
        "Player MongoDB sync failed:",
        dbError.message
      );
    }
    return sendSuccess(
      res,
      {
        ...normalized,
        cached: false,
      },
      "Player information retrieved successfully"
    );
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to retrieve player information"
    );
  }
}
/* =========================================================
   DATABASE MATCHES
   GET /api/cricket/database/matches
========================================================= */
async function getDatabaseMatches(req, res) {
  try {
    const limit = Math.min(
      100,
      Math.max(
        1,
        Number(req.query.limit) || 20
      )
    );
    const page = Math.max(
      1,
      Number(req.query.page) || 1
    );
    const skip =
      (page - 1) * limit;
    const filter = {};
    if (req.query.type) {
      filter.matchType =
        req.query.type;
    }
    if (
      req.query.started !==
      undefined
    ) {
      filter.matchStarted =
        req.query.started ===
        "true";
    }
    if (
      req.query.ended !==
      undefined
    ) {
      filter.matchEnded =
        req.query.ended ===
        "true";
    }
    const [
      matches,
      total,
    ] = await Promise.all([
      Match.find(filter)
        .sort({
          dateTimeGMT: -1,
        })
        .skip(skip)
        .limit(limit)
        .lean(),
      Match.countDocuments(
        filter
      ),
    ]);
    return sendSuccess(
      res,
      {
        matches,
        pagination: {
          page,
          limit,
          total,
          totalPages:
            Math.ceil(
              total / limit
            ),
        },
      },
      "Database matches retrieved successfully"
    );
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to retrieve database matches"
    );
  }
}
/* =========================================================
   DATABASE SERIES
   GET /api/cricket/database/series
========================================================= */
async function getDatabaseSeries(req, res) {
  try {
    const limit = Math.min(
      100,
      Math.max(
        1,
        Number(req.query.limit) || 20
      )
    );
    const page = Math.max(
      1,
      Number(req.query.page) || 1
    );
    const skip =
      (page - 1) * limit;
    const search =
      String(
        req.query.search || ""
      ).trim();
    const filter = {};
    if (search) {
      filter.name = {
        $regex: search,
        $options: "i",
      };
    }
    const [
      series,
      total,
    ] = await Promise.all([
      Series.find(filter)
        .sort({
          startDate: -1,
        })
        .skip(skip)
        .limit(limit)
        .lean(),
      Series.countDocuments(
        filter
      ),
    ]);
    return sendSuccess(
      res,
      {
        series,
        pagination: {
          page,
          limit,
          total,
          totalPages:
            Math.ceil(
              total / limit
            ),
        },
      },
      "Database series retrieved successfully"
    );
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to retrieve database series"
    );
  }
}
/* =========================================================
   DATABASE PLAYERS
   GET /api/cricket/database/players
========================================================= */
async function getDatabasePlayers(req, res) {
  try {
    const limit = Math.min(
      100,
      Math.max(
        1,
        Number(req.query.limit) || 20
      )
    );
    const page = Math.max(
      1,
      Number(req.query.page) || 1
    );
    const skip =
      (page - 1) * limit;
    const filter = {};
    if (req.query.country) {
      filter.country = {
        $regex:
          String(
            req.query.country
          ).trim(),
        $options: "i",
      };
    }
    if (req.query.role) {
      filter.role = {
        $regex:
          String(
            req.query.role
          ).trim(),
        $options: "i",
      };
    }
    if (req.query.search) {
      filter.name = {
        $regex:
          String(
            req.query.search
          ).trim(),
        $options: "i",
      };
    }
    const [
      players,
      total,
    ] = await Promise.all([
      Player.find(filter)
        .sort({
          name: 1,
        })
        .skip(skip)
        .limit(limit)
        .lean(),
      Player.countDocuments(
        filter
      ),
    ]);
    return sendSuccess(
      res,
      {
        players,
        pagination: {
          page,
          limit,
          total,
          totalPages:
            Math.ceil(
              total / limit
            ),
        },
      },
      "Database players retrieved successfully"
    );
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to retrieve database players"
    );
  }
}
/* =========================================================
   EXPORTS
========================================================= */
module.exports = {
  getCurrentMatches,
  getSeries,
  getSeriesInfo,
  getMatchInfo,
  getMatchScorecard,
  getMatchSquad,
  getPlayerInfo,
  getDatabaseMatches,
  getDatabaseSeries,
  getDatabasePlayers,
};