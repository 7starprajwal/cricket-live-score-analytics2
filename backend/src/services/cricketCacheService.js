const NodeCache = require("node-cache");

/*
 * In-memory cache for cricket API responses.
 *
 * This is intentionally kept simple for the first working version.
 * Later, we can move high-volume/live caching to Redis.
 *
 * TTL values:
 * - Live matches: 30 seconds
 * - Match info: 2 minutes
 * - Scorecard: 30 seconds
 * - Squad: 30 minutes
 * - Series list: 30 minutes
 * - Series info: 15 minutes
 * - Player info: 24 hours
 */

const cache = new NodeCache({
  stdTTL: 60,
  checkperiod: 30,
  useClones: false,
});

/* =========================================================
   TTL CONFIGURATION
========================================================= */

const TTL = {
  CURRENT_MATCHES: 30,

  MATCH_INFO: 120,

  MATCH_SCORECARD: 30,

  MATCH_SQUAD: 1800,

  SERIES: 1800,

  SERIES_INFO: 900,

  PLAYER_INFO: 86400,
};

/* =========================================================
   KEY GENERATORS
========================================================= */

function currentMatchesKey() {
  return "cricket:current-matches";
}

function seriesKey(offset = 0) {
  return `cricket:series:${offset}`;
}

function seriesInfoKey(seriesId) {
  return `cricket:series-info:${seriesId}`;
}

function matchInfoKey(matchId) {
  return `cricket:match-info:${matchId}`;
}

function matchScorecardKey(matchId) {
  return `cricket:scorecard:${matchId}`;
}

function matchSquadKey(matchId) {
  return `cricket:squad:${matchId}`;
}

function playerInfoKey(playerId) {
  return `cricket:player:${playerId}`;
}

/* =========================================================
   GENERIC CACHE FUNCTIONS
========================================================= */

function get(key) {
  return cache.get(key);
}

function set(key, value, ttl) {
  return cache.set(key, value, ttl);
}

function del(key) {
  return cache.del(key);
}

function has(key) {
  return cache.has(key);
}

function flush() {
  cache.flushAll();
}

/* =========================================================
   CURRENT MATCHES
========================================================= */

function getCurrentMatches() {
  return get(currentMatchesKey());
}

function setCurrentMatches(data) {
  return set(
    currentMatchesKey(),
    data,
    TTL.CURRENT_MATCHES
  );
}

/* =========================================================
   SERIES
========================================================= */

function getSeries(offset = 0) {
  return get(seriesKey(offset));
}

function setSeries(offset, data) {
  return set(
    seriesKey(offset),
    data,
    TTL.SERIES
  );
}

/* =========================================================
   SERIES INFO
========================================================= */

function getSeriesInfo(seriesId) {
  return get(seriesInfoKey(seriesId));
}

function setSeriesInfo(seriesId, data) {
  return set(
    seriesInfoKey(seriesId),
    data,
    TTL.SERIES_INFO
  );
}

/* =========================================================
   MATCH INFO
========================================================= */

function getMatchInfo(matchId) {
  return get(matchInfoKey(matchId));
}

function setMatchInfo(matchId, data) {
  return set(
    matchInfoKey(matchId),
    data,
    TTL.MATCH_INFO
  );
}

/* =========================================================
   SCORECARD
========================================================= */

function getMatchScorecard(matchId) {
  return get(matchScorecardKey(matchId));
}

function setMatchScorecard(matchId, data) {
  return set(
    matchScorecardKey(matchId),
    data,
    TTL.MATCH_SCORECARD
  );
}

/* =========================================================
   MATCH SQUAD
========================================================= */

function getMatchSquad(matchId) {
  return get(matchSquadKey(matchId));
}

function setMatchSquad(matchId, data) {
  return set(
    matchSquadKey(matchId),
    data,
    TTL.MATCH_SQUAD
  );
}

/* =========================================================
   PLAYER INFO
========================================================= */

function getPlayerInfo(playerId) {
  return get(playerInfoKey(playerId));
}

function setPlayerInfo(playerId, data) {
  return set(
    playerInfoKey(playerId),
    data,
    TTL.PLAYER_INFO
  );
}

/* =========================================================
   CACHE STATS
========================================================= */

function getStats() {
  return cache.getStats();
}

/* =========================================================
   EXPORTS
========================================================= */

module.exports = {
  TTL,

  get,
  set,
  del,
  has,
  flush,

  getCurrentMatches,
  setCurrentMatches,

  getSeries,
  setSeries,

  getSeriesInfo,
  setSeriesInfo,

  getMatchInfo,
  setMatchInfo,

  getMatchScorecard,
  setMatchScorecard,

  getMatchSquad,
  setMatchSquad,

  getPlayerInfo,
  setPlayerInfo,

  getStats,
};