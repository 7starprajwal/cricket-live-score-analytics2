"use strict";

// ============================================================
// ADVANCED CRICKET AI NAVIGATION SERVICE
// ============================================================

const {
  detectIntent,
  ALL_TEAMS,
} = require("./assistantIntentService");

// ============================================================
// FRONTEND ROUTES
// ============================================================

const ROUTES = Object.freeze({

  HOME: "/",

  LIVE: "/live",

  MATCHES: "/matches",

  PLAYERS: "/players",

  PLAYER_COMPARISON: "/players/compare",

  TEAMS: "/teams",

  SERIES: "/series",

  ANALYTICS: "/analytics",

  PREDICTIONS: "/analytics/predictions",

  AI: "/ai",

  PROFILE: "/profile",

  FAVORITES: "/profile/favorites",

  NOTIFICATIONS: "/profile/notifications",

  SETTINGS: "/profile/settings",

});

// ============================================================
// STATIC NAVIGATION ACTIONS
// ============================================================

const STATIC_ACTIONS = Object.freeze({

  open_home: {
    path: ROUTES.HOME,
    title: "Home",
  },

  open_live_matches: {
    path: ROUTES.LIVE,
    title: "Live Matches",
  },

  open_matches: {
    path: ROUTES.MATCHES,
    title: "Match Center",
  },

  open_players: {
    path: ROUTES.PLAYERS,
    title: "Players",
  },

  open_teams: {
    path: ROUTES.TEAMS,
    title: "Teams",
  },

  open_series: {
    path: ROUTES.SERIES,
    title: "Series",
  },

  open_analytics: {
    path: ROUTES.ANALYTICS,
    title: "Analytics",
  },

  open_predictions: {
    path: ROUTES.PREDICTIONS,
    title: "ML Predictions",
  },

  open_ai: {
    path: ROUTES.AI,
    title: "AI Assistant",
  },

  open_profile: {
    path: ROUTES.PROFILE,
    title: "My Profile",
  },

  open_favorites: {
    path: ROUTES.FAVORITES,
    title: "My Favorites",
  },

  open_notifications: {
    path: ROUTES.NOTIFICATIONS,
    title: "Notifications",
  },

  open_settings: {
    path: ROUTES.SETTINGS,
    title: "Settings",
  },

});

// ============================================================
// TEXT NORMALIZATION
// ============================================================

function normalizeText(value) {

  return String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}\p{M}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

}

// ============================================================
// NORMALIZE TEAM NAME
// ============================================================

function normalizeTeamName(value) {

  const name = normalizeText(value);

  if (!name) {
    return "";
  }

  for (const [officialName, aliases] of Object.entries(
    ALL_TEAMS
  )) {

    if (
      normalizeText(officialName) === name
    ) {
      return normalizeText(officialName);
    }

    const matched = aliases.some(
      (alias) => normalizeText(alias) === name
    );

    if (matched) {

      return normalizeText(officialName);

    }
  }

  return name;

}

// ============================================================
// NORMALIZE MATCH FORMAT
// ============================================================

function normalizeFormat(value) {

  const format = normalizeText(value);

  if (
    /\b(t20|t20i|twenty20|twenty twenty)\b/.test(
      format
    )
  ) {
    return "T20";
  }

  if (
    /\b(odi|one day|one day international)\b/.test(
      format
    )
  ) {
    return "ODI";
  }

  if (
    /\b(test|test match|test cricket)\b/.test(
      format
    )
  ) {
    return "Test";
  }

  if (/\bt10\b/.test(format)) {
    return "T10";
  }

  return format.toUpperCase();

}

// ============================================================
// SAFE MATCH ID
// ============================================================

function getMatchId(match) {

  const id = String(
    match?.id ||
    match?.matchId ||
    ""
  ).trim();

  if (
    !id ||
    id.length > 120 ||
    !/^[a-zA-Z0-9_-]+$/.test(id)
  ) {
    return null;
  }

  return id;

}

// ============================================================
// EXTRACT MATCH TEAM NAMES
// ============================================================

function getMatchTeams(match) {

  if (Array.isArray(match?.teams)) {

    const teams = match.teams
      .map((team) => {

        if (typeof team === "string") {
          return team.trim();
        }

        return String(
          team?.name ||
          team?.teamName ||
          ""
        ).trim();

      })
      .filter(Boolean);

    if (teams.length >= 2) {
      return teams.slice(0, 2);
    }
  }

  if (Array.isArray(match?.teamInfo)) {

    const teams = match.teamInfo
      .map((team) =>
        String(
          team?.name ||
          team?.shortname ||
          team?.shortName ||
          ""
        ).trim()
      )
      .filter(Boolean);

    if (teams.length >= 2) {
      return teams.slice(0, 2);
    }
  }

  const matchName = String(
    match?.name ||
    match?.matchName ||
    ""
  );

  const firstPart = matchName.split(",")[0];

  const parts = firstPart.split(
    /\s+(?:vs\.?|versus|v)\s+/i
  );

  if (parts.length === 2) {

    return parts
      .map((team) => team.trim())
      .filter(Boolean);

  }

  return [];

}

// ============================================================
// GET MATCH STATUS
// ============================================================

function getMatchStatus(match) {

  const status = normalizeText(
    match?.status ||
    match?.matchStatus ||
    ""
  );

  if (
    match?.matchEnded === true ||
    match?.completed === true ||
    /\b(won|completed|finished|abandoned|cancelled|canceled|drawn|tied|no result)\b/.test(
      status
    ) && !/\bwon the toss\b/.test(status)
  ) {

    return "completed";

  }

  if (
    match?.matchStarted === true &&
    match?.matchEnded !== true
  ) {

    return "live";

  }

  if (
    match?.isLive === true ||
    /\b(live|in progress|innings break|lunch|tea|stumps)\b/.test(
      status
    )
  ) {

    return "live";

  }

  if (
    match?.matchStarted === false ||
    /\b(upcoming|scheduled|not started|yet to begin)\b/.test(
      status
    )
  ) {

    return "upcoming";

  }

  return "unknown";

}

// ============================================================
// INDIA TIMEZONE DATE HANDLING
// ============================================================

function getIndiaDateKey(value) {

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const formatter = new Intl.DateTimeFormat(
    "en-CA",
    {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }
  );

  const parts = formatter.formatToParts(date);

  const year = parts.find(
    (part) => part.type === "year"
  )?.value;

  const month = parts.find(
    (part) => part.type === "month"
  )?.value;

  const day = parts.find(
    (part) => part.type === "day"
  )?.value;

  return `${year}-${month}-${day}`;

}

// ============================================================
// GET REQUESTED DATE
// ============================================================

function getRequestedDate(filter, now = new Date()) {


  // FILE 6L - SCORECARD EXACT DATE FILTER

  if(

    typeof filter==="string"&&

    /^\d{4}-\d{2}-\d{2}$/.test(filter)

  ){

    return filter;

  }



  const date = new Date(now);

  if (filter === "tomorrow") {

    date.setUTCDate(date.getUTCDate() + 1);

  }

  if (filter === "yesterday") {

    date.setUTCDate(date.getUTCDate() - 1);

  }

  return getIndiaDateKey(date);

}

// ============================================================
// GET MATCH DATE
// ============================================================

function getMatchDate(match) {

  const timestamp =
    match?.dateTimeGMT ||
    match?.startUTC ||
    match?.startTime ||
    null;

  if (timestamp) {

    let value = String(timestamp).trim();

    if (
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?$/.test(
        value
      )
    ) {

      value += "Z";

    }

    return getIndiaDateKey(value);

  }

  const dateOnly = String(
    match?.date || ""
  ).trim();

  if (
    /^\d{4}-\d{2}-\d{2}$/.test(dateOnly)
  ) {

    return dateOnly;

  }

  return null;

}

// ============================================================
// CREATE NAVIGATION RESPONSE
// ============================================================

function navigationResponse(
  title,
  path,
  entities = {}
) {

  return {

    handled: true,

    success: true,

    type: "navigation",

    message: `Opening ${title}.`,

    action: {

      type: "NAVIGATE",

      path,

      title,

    },

    entities,

  };

}

// ============================================================
// CREATE INFORMATION RESPONSE
// ============================================================

function informationResponse(message, extra = {}) {

  return {

    handled: true,

    success: true,

    type: "information",

    message,

    action: null,

    ...extra,

  };

}

// ============================================================
// CREATE CLARIFICATION RESPONSE
// ============================================================

function clarificationResponse(
  message,
  options = []
) {

  return {

    handled: true,

    success: true,

    type: "clarification",

    message,

    action: null,

    options,

  };

}

// ============================================================
// CREATE ERROR RESPONSE
// ============================================================

function errorResponse(message) {

  return {

    handled: true,

    success: false,

    type: "error",

    message,

    action: null,

  };

}

// ============================================================
// CREATE UNHANDLED RESPONSE
// ============================================================

function unhandledResponse() {

  return {

    handled: false,

    success: false,

    type: "unhandled",

    action: null,

    message: null,

  };

}

// ============================================================
// FETCH CURRENT MATCHES
// ============================================================

async function fetchAvailableMatches() {

  const currentMatchesService = require(
    "./currentMatchesService"
  );

  try {

    const result =
      await currentMatchesService.getCurrentMatches();

    if (Array.isArray(result?.matches)) {

      return {

        matches: result.matches,

        source: result.source || "provider",

        stale: Boolean(result.stale),

      };

    }

    throw new Error(
      "Invalid match response"
    );

  } catch (error) {

    console.error(
      "AI navigation match fetch failed:",
      error.message
    );

    const cached =
      currentMatchesService.getLastGood?.();

    if (Array.isArray(cached?.matches)) {

      return {

        matches: cached.matches,

        source: "cached-fallback",

        stale: true,

      };

    }

    throw new Error(
      "Current match information is unavailable."
    );

  }

}

// ============================================================
// MATCH FILTERING
// ============================================================

function findMatchingMatches(
  matches,
  entities = {},
  now = new Date()
) {

  if (!Array.isArray(matches)) {
    return [];
  }

  const requestedTeams = Array.isArray(
    entities.teams
  )
    ? entities.teams.map(normalizeTeamName)
    : [];

  const requestedFormat = entities.format
    ? normalizeFormat(entities.format)
    : null;

  const requestedDate = entities.date
    ? getRequestedDate(entities.date, now)
    : null;

  const requestedYear = entities.year
    ? String(entities.year)
    : null;

  const matchesById = new Map();

  for (const match of matches) {

    const id = getMatchId(match);

    if (!id) {
      continue;
    }

    const teams = getMatchTeams(match)
      .map(normalizeTeamName);

    if (requestedTeams.length) {

      const allTeamsFound = requestedTeams.every(
        (team) => teams.includes(team)
      );

      if (!allTeamsFound) {
        continue;
      }
    }

    if (requestedFormat) {

      const format = normalizeFormat(
        match.matchType ||
        match.format ||
        match.type ||
        ""
      );

      if (format !== requestedFormat) {
        continue;
      }
    }

    if (requestedDate || requestedYear) {

      const date = getMatchDate(match);

      if (!date) {
        continue;
      }

      if (
        requestedDate &&
        date !== requestedDate
      ) {
        continue;
      }

      if (
        requestedYear &&
        !date.startsWith(requestedYear)
      ) {
        continue;
      }
    }

    matchesById.set(id, match);

  }

  const priority = {

    live: 0,

    upcoming: 1,

    completed: 2,

    unknown: 3,

  };

  return Array.from(matchesById.values())
    .sort((a, b) => {

      const statusA = getMatchStatus(a);

      const statusB = getMatchStatus(b);

      return priority[statusA] -
        priority[statusB];

    });

}

// ============================================================
// CREATE MATCH NAVIGATION PATH
// ============================================================

function createMatchPath(
  matchId,
  action = "open_match"
) {

  const safeId = getMatchId({
    id: matchId,
  });

  if (!safeId) {
    return null;
  }

  const encodedId = encodeURIComponent(
    safeId
  );

  const base = `/matches/${encodedId}`;

  if (action === "open_scorecard") {

    return `${base}/scorecard`;

  }

  if (action === "open_commentary") {

    return `${base}/commentary`;

  }

  return base;

}

// ============================================================
// CREATE MATCH SELECTION OPTIONS
// ============================================================

function createMatchOptions(
  matches,
  action = "open_match"
) {

  return matches
    .slice(0, 10)
    .map((match) => {

      const id = getMatchId(match);

      const teams = getMatchTeams(match);

      const title = match.name ||
        teams.join(" vs ") ||
        "Cricket Match";

      return {

        id,

        title,

        teams,

        status: getMatchStatus(match),

        providerStatus: match.status || null,

        format: match.matchType || null,

        date: getMatchDate(match),

        venue: match.venue || null,

        action: {

          type: "NAVIGATE",

          path: createMatchPath(id, action),

          title,

        },

      };

    });

}

// ============================================================
// OPEN SPECIFIC MATCH
// ============================================================

async function resolveMatchNavigation(
  intent,
  context = {},
  dependencies = {}
) {

  const entities = intent.entities || {};

  const action = intent.action;

  const teams = entities.teams || [];

  const currentMatchId =
    context.matchId ||
    context.match?.matchId ||
    entities.matchId ||
    null;

  // Use currently opened match when no other
  // match has been requested.

  if (
    !teams.length &&
    currentMatchId &&
    !entities.date &&
    !entities.format &&
    !entities.year
  ) {

    const path = createMatchPath(
      currentMatchId,
      action
    );

    if (!path) {

      return errorResponse(
        "The current match ID is invalid."
      );

    }

    const title =
      action === "open_scorecard"
        ? "Match Scorecard"
        : action === "open_commentary"
          ? "Match Commentary"
          : "Match Details";

    return navigationResponse(
      title,
      path,
      entities
    );

  }

  if (!teams.length) {

    return clarificationResponse(
      "Which match would you like to open? " +
      "For example, India vs Sri Lanka."
    );

  }

  const loader =
    dependencies.fetchAvailableMatches ||
    fetchAvailableMatches;

  let result;

  try {

    result = await loader();

  } catch {

    return errorResponse(
      "I could not retrieve the match list. " +
      "Please try again shortly."
    );

  }

  let matches = findMatchingMatches(
    result.matches,
    entities,
    dependencies.now || new Date()
  );

  const question = intent.normalizedQuestion || "";

  if (/\blive\b/.test(question)) {

    if (result.stale) {

      return informationResponse(
        "Live status cannot be confirmed because " +
        "the available match data is outdated."
      );

    }

    matches = matches.filter(
      (match) => getMatchStatus(match) === "live"
    );

  }

  if (!matches.length) {

    const requested = teams.join(" vs ");

    return informationResponse(
      `I could not find ${requested} ` +
      "in the available match list. " +
      "Please check the teams, date or format.",
      {
        source: result.source,
        stale: Boolean(result.stale),
      }
    );

  }

  // One match found

  if (matches.length === 1) {

    const match = matches[0];

    const id = getMatchId(match);

    const title = match.name ||
      getMatchTeams(match).join(" vs ");

    const response = navigationResponse(
      title,
      createMatchPath(id, action),
      {
        ...entities,
        matchId: id,
      }
    );

    return {

      ...response,

      source: result.source,

      stale: Boolean(result.stale),

      message: result.stale
        ? `Opening ${title} using cached information.`
        : response.message,

    };

  }

  // Multiple matches found

  return clarificationResponse(
    `I found ${matches.length} matching games. ` +
    "Which match would you like to open?",
    createMatchOptions(matches, action)
  );

}

// ============================================================
// LIVE MATCH LIST
// ============================================================

async function resolveLiveMatches(
  intent,
  dependencies = {}
) {

  const loader =
    dependencies.fetchAvailableMatches ||
    fetchAvailableMatches;

  try {

    const result = await loader();

    if (result.stale) {

      return informationResponse(
        "The available match information is outdated. " +
        "I cannot confirm which matches are live.",
        {
          stale: true,
          source: result.source,
        }
      );

    }

    const matches = findMatchingMatches(
      result.matches,
      intent.entities,
      dependencies.now || new Date()
    );

    const liveMatches = matches.filter(
      (match) =>
        getMatchStatus(match) === "live"
    );

    if (!liveMatches.length) {

      return informationResponse(
        "No live matches were found in the " +
        "available match feed.",
        {
          source: result.source,
          matches: [],
        }
      );

    }

    const options = createMatchOptions(
      liveMatches
    );

    const names = options
      .map(
        (match, index) =>
          `${index + 1}. ${match.title}`
      )
      .join("\n");

    return informationResponse(
      `The available feed lists ` +
      `${liveMatches.length} live matches.\n\n` +
      names,
      {
        source: result.source,
        options,
        total: liveMatches.length,
      }
    );

  } catch {

    return errorResponse(
      "Live match information is currently unavailable."
    );

  }

}

// ============================================================
// DATE AND STATUS BASED MATCH SEARCH
// ============================================================

async function resolveMatchList(
  intent,
  dependencies = {}
) {

  const loader =
    dependencies.fetchAvailableMatches ||
    fetchAvailableMatches;

  try {

    const result = await loader();

    let matches = findMatchingMatches(
      result.matches,
      intent.entities,
      dependencies.now || new Date()
    );

    if (intent.intent === "UPCOMING_MATCHES") {

      matches = matches.filter(
        (match) =>
          getMatchStatus(match) === "upcoming"
      );

    }

    if (intent.intent === "COMPLETED_MATCHES") {

      matches = matches.filter(
        (match) =>
          getMatchStatus(match) === "completed"
      );

    }

    if (!matches.length) {

      return informationResponse(
        "No matching fixtures were found in " +
        "the available match feed."
      );

    }

    const options = createMatchOptions(matches);

    const names = options
      .map(
        (match, index) =>
          `${index + 1}. ${match.title}`
      )
      .join("\n");

    return informationResponse(
      `I found ${matches.length} matches.` +
      (result.stale
        ? " These results may be outdated."
        : "") +
      "\n\n" +
      names,
      {
        total: matches.length,
        options,
        stale: Boolean(result.stale),
        source: result.source,
      }
    );

  } catch {

    return errorResponse(
      "Unable to retrieve matches right now."
    );

  }

}

// ============================================================
// PLAYER NAVIGATION
// ============================================================

function resolvePlayerNavigation(intent) {

  const playerName =
    intent.entities?.playerName;

  if (!playerName) {

    return clarificationResponse(
      "Which player's profile would you like to open?"
    );

  }

  // The player search service will resolve
  // the exact player ID in a later integration.

  return navigationResponse(
    `Players — ${playerName}`,
    ROUTES.PLAYERS,
    {
      playerName,
      search: playerName,
    }
  );

}

// ============================================================
// PLAYER COMPARISON
// ============================================================

function resolvePlayerComparison(intent) {

  const players =
    intent.entities?.players || [];

  if (players.length !== 2) {

    return clarificationResponse(
      "Please provide two player names to compare."
    );

  }

  return navigationResponse(
    `Compare ${players[0]} and ${players[1]}`,
    ROUTES.PLAYER_COMPARISON,
    {
      players,
    }
  );

}

// ============================================================
// SERIES NAVIGATION
// ============================================================

function resolveSeriesNavigation(intent) {

  const series = intent.entities?.series;

  if (!series) {

    return navigationResponse(
      "Series",
      ROUTES.SERIES
    );

  }

  return navigationResponse(
    series,
    ROUTES.SERIES,
    {
      series,
      year: intent.entities.year || null,
      search: series,
    }
  );

}

// ============================================================
// TEAM NAVIGATION
// ============================================================

function resolveTeamNavigation(intent) {

  const teams = intent.entities?.teams || [];

  if (teams.length !== 1) {

    return navigationResponse(
      "Teams",
      ROUTES.TEAMS
    );

  }

  return navigationResponse(
    teams[0],
    ROUTES.TEAMS,
    {
      team: teams[0],
      search: teams[0],
    }
  );

}

// ============================================================
// MAIN NAVIGATION RESOLVER
// ============================================================

async function resolveNavigation(
  input,
  context = {},
  dependencies = {}
) {

  const intent = typeof input === "string"
    ? detectIntent(input, context)
    : input;

  if (!intent || !intent.intent) {

    return unhandledResponse();

  }

  const action = intent.action;

  const entities = intent.entities || {};

  // ----------------------------------------------------------
  // Static routes
  // ----------------------------------------------------------

  if (
    action &&
    Object.hasOwn(STATIC_ACTIONS, action)
  ) {

    const destination = STATIC_ACTIONS[action];

    return navigationResponse(
      destination.title,
      destination.path,
      entities
    );

  }

  // ----------------------------------------------------------
  // Back navigation
  // ----------------------------------------------------------

  if (action === "go_back") {

    return {

      handled: true,

      success: true,

      type: "navigation",

      message: "Going back to the previous page.",

      action: {
        type: "GO_BACK",
      },

    };

  }

  // ----------------------------------------------------------
  // Match details, scorecard and commentary
  // ----------------------------------------------------------

  if (
    [
      "open_match",
      "open_scorecard",
      "open_commentary",
    ].includes(action)
  ) {

    return resolveMatchNavigation(
      intent,
      context,
      dependencies
    );

  }

  // ----------------------------------------------------------
  // Live matches
  // ----------------------------------------------------------

  if (intent.intent === "GET_LIVE_MATCHES") {

    return resolveLiveMatches(
      intent,
      dependencies
    );

  }

  // ----------------------------------------------------------
  // Fixture search
  // ----------------------------------------------------------

  if (
    [
      "TODAY_MATCHES",
      "UPCOMING_MATCHES",
      "COMPLETED_MATCHES",
    ].includes(intent.intent)
  ) {

    return resolveMatchList(
      intent,
      dependencies
    );

  }

  // ----------------------------------------------------------
  // Player navigation
  // ----------------------------------------------------------

  if (action === "open_player") {

    return resolvePlayerNavigation(intent);

  }

  // ----------------------------------------------------------
  // Player comparison
  // ----------------------------------------------------------

  if (action === "compare_players") {

    return resolvePlayerComparison(intent);

  }

  // ----------------------------------------------------------
  // Team navigation
  // ----------------------------------------------------------

  if (action === "open_team") {

    return resolveTeamNavigation(intent);

  }

  // ----------------------------------------------------------
  // Series navigation
  // ----------------------------------------------------------

  if (action === "search_series") {

    return resolveSeriesNavigation(intent);

  }

  // ----------------------------------------------------------
  // Other questions continue to AI services
  // ----------------------------------------------------------

  return unhandledResponse();

}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {

  ROUTES,

  STATIC_ACTIONS,

  normalizeText,

  normalizeTeamName,

  normalizeFormat,

  getMatchId,

  getMatchTeams,

  getMatchStatus,

  getMatchDate,

  getIndiaDateKey,

  getRequestedDate,

  createMatchPath,

  findMatchingMatches,

  createMatchOptions,

  fetchAvailableMatches,

  resolveMatchNavigation,

  resolveLiveMatches,

  resolveMatchList,

  resolvePlayerNavigation,

  resolvePlayerComparison,

  resolveSeriesNavigation,

  resolveTeamNavigation,

  resolveNavigation,

};