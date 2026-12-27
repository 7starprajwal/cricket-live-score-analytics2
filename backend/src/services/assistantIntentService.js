"use strict";

// ============================================================
// CRICKET AI ASSISTANT - INTENT DETECTION SERVICE
// ============================================================

// ============================================================
// SUPPORTED INTENTS
// ============================================================

const INTENTS = Object.freeze({

  GENERAL_CHAT: "GENERAL_CHAT",

  OPEN_HOME: "OPEN_HOME",

  GO_BACK: "GO_BACK",

  OPEN_LIVE_MATCHES: "OPEN_LIVE_MATCHES",

  GET_LIVE_MATCHES: "GET_LIVE_MATCHES",

  OPEN_MATCHES: "OPEN_MATCHES",

  TODAY_MATCHES: "TODAY_MATCHES",

  UPCOMING_MATCHES: "UPCOMING_MATCHES",

  COMPLETED_MATCHES: "COMPLETED_MATCHES",

  OPEN_MATCH: "OPEN_MATCH",

  MATCH_DETAILS: "MATCH_DETAILS",

  OPEN_SCORECARD: "OPEN_SCORECARD",

  OPEN_COMMENTARY: "OPEN_COMMENTARY",

  OPEN_PLAYER: "OPEN_PLAYER",

  OPEN_PLAYERS: "OPEN_PLAYERS",

  PLAYER_COMPARISON: "PLAYER_COMPARISON",

  PLAYER_STATISTICS: "PLAYER_STATISTICS",

  OPEN_TEAM: "OPEN_TEAM",

  OPEN_TEAMS: "OPEN_TEAMS",

  OPEN_SERIES: "OPEN_SERIES",

  SEARCH_SERIES: "SEARCH_SERIES",

  OPEN_ANALYTICS: "OPEN_ANALYTICS",

  OPEN_PREDICTIONS: "OPEN_PREDICTIONS",

  OPEN_FAVORITES: "OPEN_FAVORITES",

  OPEN_PROFILE: "OPEN_PROFILE",

  OPEN_SETTINGS: "OPEN_SETTINGS",

  OPEN_NOTIFICATIONS: "OPEN_NOTIFICATIONS",

  OPEN_AI: "OPEN_AI",

  CURRENT_SCORE: "CURRENT_SCORE",

  HIGHEST_RUN_SCORER: "HIGHEST_RUN_SCORER",

  HIGHEST_WICKET_TAKER: "HIGHEST_WICKET_TAKER",

  MOST_SIXES: "MOST_SIXES",

  MOST_FOURS: "MOST_FOURS",

  CURRENT_BATTERS: "CURRENT_BATTERS",

  CURRENT_BOWLER: "CURRENT_BOWLER",

  MATCH_VENUE: "MATCH_VENUE",

  TOSS_DETAILS: "TOSS_DETAILS",

  MATCH_RESULT: "MATCH_RESULT",

  MATCH_SUMMARY: "MATCH_SUMMARY",

  MATCH_ANALYSIS: "MATCH_ANALYSIS",

  RUN_RATE: "RUN_RATE",

  REQUIRED_RUN_RATE: "REQUIRED_RUN_RATE",

  REMAINING_RUNS: "REMAINING_RUNS",

  REMAINING_BALLS: "REMAINING_BALLS",

  WIN_PREDICTION: "WIN_PREDICTION",

  INNINGS_PREDICTION: "INNINGS_PREDICTION",

  BATTER_PREDICTION: "BATTER_PREDICTION",

  WICKET_PREDICTION: "WICKET_PREDICTION",

  BOWLER_PREDICTION: "BOWLER_PREDICTION",

  HISTORICAL_STATISTICS: "HISTORICAL_STATISTICS",

  CRICKET_RULES: "CRICKET_RULES",

  FOLLOW_UP: "FOLLOW_UP",

  CHANGE_LANGUAGE: "CHANGE_LANGUAGE",

  HELP: "HELP",

  GREETING: "GREETING",

});

// ============================================================
// INTERNATIONAL CRICKET TEAM ALIASES
// ============================================================

const TEAM_ALIASES = {

  India: [
    "india",
    "ind",
    "team india",
    "bharat",
    "india team",
    "indian cricket team",
    "ಭಾರತ",
    "भारत",
    "ఇండియా",
  ],

  "Sri Lanka": [
    "sri lanka",
    "srilanka",
    "sl",
    "sri lankan team",
    "sri lankan",
    "ಶ್ರೀಲಂಕಾ",
    "श्रीलंका",
    "శ్రీలంక",
  ],

  Australia: [
    "australia",
    "aus",
    "aussies",
    "australian team",
  ],

  Pakistan: [
    "pakistan",
    "pak",
    "pakistani team",
  ],

  England: [
    "england",
    "eng",
    "english cricket team",
  ],

  "South Africa": [
    "south africa",
    "southafrica",
    "sa",
    "rsa",
    "proteas",
  ],

  "New Zealand": [
    "new zealand",
    "newzealand",
    "nz",
    "black caps",
  ],

  Bangladesh: [
    "bangladesh",
    "ban",
    "bd",
  ],

  Afghanistan: [
    "afghanistan",
    "afg",
  ],

  "West Indies": [
    "west indies",
    "westindies",
    "wi",
    "windies",
  ],

  Zimbabwe: [
    "zimbabwe",
    "zim",
  ],

  Ireland: [
    "ireland",
    "ire",
  ],

  Netherlands: [
    "netherlands",
    "ned",
  ],

  Nepal: [
    "nepal",
    "nep",
  ],

  Scotland: [
    "scotland",
    "sco",
  ],

  "United Arab Emirates": [
    "uae",
    "united arab emirates",
  ],

  "United States of America": [
    "usa",
    "united states",
    "united states of america",
  ],

  Canada: [
    "canada",
  ],

  Oman: [
    "oman",
  ],

  Namibia: [
    "namibia",
    "nam",
  ],

};

// ============================================================
// IPL TEAM ALIASES
// ============================================================

const IPL_TEAMS = {

  "Royal Challengers Bengaluru": [
    "rcb",
    "royal challengers bengaluru",
    "royal challengers bangalore",
  ],

  "Chennai Super Kings": [
    "csk",
    "chennai super kings",
  ],

  "Mumbai Indians": [
    "mi",
    "mumbai indians",
  ],

  "Kolkata Knight Riders": [
    "kkr",
    "kolkata knight riders",
  ],

  "Sunrisers Hyderabad": [
    "srh",
    "sunrisers hyderabad",
    "sun risers hyderabad",
  ],

  "Rajasthan Royals": [
    "rr",
    "rajasthan royals",
  ],

  "Delhi Capitals": [
    "dc",
    "delhi capitals",
  ],

  "Punjab Kings": [
    "pbks",
    "punjab kings",
    "kings xi punjab",
    "kxip",
  ],

  "Gujarat Titans": [
    "gt",
    "gujarat titans",
  ],

  "Lucknow Super Giants": [
    "lsg",
    "lucknow super giants",
    "lucknow supergiants",
  ],

};

const ALL_TEAMS = {
  ...TEAM_ALIASES,
  ...IPL_TEAMS,
};

// ============================================================
// TOURNAMENT ALIASES
// ============================================================

const SERIES_ALIASES = {

  "Indian Premier League": [
    "ipl",
    "indian premier league",
  ],

  "ICC Men's T20 World Cup": [
    "t20 world cup",
    "t20 wc",
    "t20wc",
  ],

  "ICC Cricket World Cup": [
    "odi world cup",
    "cricket world cup",
    "odi wc",
    "world cup",
  ],

  "ICC Champions Trophy": [
    "champions trophy",
    "icc champions trophy",
  ],

  "Asia Cup": [
    "asia cup",
  ],

  "Big Bash League": [
    "bbl",
    "big bash",
    "big bash league",
  ],

  "Pakistan Super League": [
    "psl",
    "pakistan super league",
  ],

  "Women's Premier League": [
    "wpl",
    "women premier league",
    "womens premier league",
  ],

  "World Test Championship": [
    "wtc",
    "world test championship",
  ],

  "The Ashes": [
    "ashes",
    "the ashes",
  ],

};

// ============================================================
// SPELLING CORRECTIONS
// ============================================================

const SPELLING_CORRECTIONS = {

  opne: "open",

  oppen: "open",

  aopen: "open",

  oepn: "open",

  mach: "match",

  matche: "match",

  matchs: "matches",

  maches: "matches",

  machs: "matches",

  liv: "live",

  lve: "live",

  socre: "score",

  scrore: "score",

  scord: "score",

  scorecrad: "scorecard",

  scorcard: "scorecard",

  plyer: "player",

  palyer: "player",

  playes: "players",

  pridiction: "prediction",

  predection: "prediction",

  predication: "prediction",

  predicton: "prediction",

  predit: "predict",

  higest: "highest",

  hieshest: "highest",

  heighest: "highest",

  highst: "highest",

  hightest: "highest",

  geter: "getter",

  geater: "getter",

  gettar: "getter",

  wikets: "wickets",

  wicketes: "wickets",

  wicktes: "wickets",

  sixers: "sixes",

  sixs: "sixes",

  compair: "compare",

  compar: "compare",

  campare: "compare",

  indiaa: "india",

  indai: "india",

  srilanka: "sri lanka",

  srialank: "sri lanka",

  srilank: "sri lanka",

  srilnka: "sri lanka",

  austrlia: "australia",

  pakisthan: "pakistan",

  bangaldesh: "bangladesh",

  analyitics: "analytics",

  analitics: "analytics",

  favouites: "favorites",

};

// ============================================================
// QUESTION CLEANING
// ============================================================

function cleanQuestion(question) {

  const raw = String(question || "")
    .trim()
    .slice(0, 2000);

  const prefix = raw.match(
    /^Answer entirely in (English|Kannada|Hindi|Telugu|Tamil|Malayalam)\.[\s\S]*?\n\nUser question:\s*/i
  );

  return prefix
    ? raw.slice(prefix[0].length).trim()
    : raw;

}

// ============================================================
// NORMALIZE QUESTION
// ============================================================

function normalizeQuestion(question) {

  let text = cleanQuestion(question)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[?!.,:;()[\]"]/g, " ")
    .replace(/[-_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  text = text
    .split(" ")
    .map((word) =>
      Object.hasOwn(SPELLING_CORRECTIONS, word)
        ? SPELLING_CORRECTIONS[word]
        : word
    )
    .join(" ");

  text = text
    .replace(/\bversus\b/g, "vs")
    .replace(/\bvs\b/g, "vs")
    .replace(/\bv\b/g, "vs")
    .replace(/\bbetween\b/g, "between")
    .replace(/\bscore card\b/g, "scorecard")
    .replace(/\bhome page\b/g, "homepage")
    .replace(/\bनमस्ते\b/g, "hello")
    .replace(/\s+/g, " ")
    .trim();

  return text;

}

// ============================================================
// CHECK EXACT WORD OR PHRASE
// ============================================================

function containsPhrase(text, phrase) {

  const normalizedText = ` ${text} `;

  const normalizedPhrase = ` ${phrase} `;

  return normalizedText.includes(
    normalizedPhrase
  );

}

// ============================================================
// EXTRACT TEAM NAMES
// ============================================================

function extractTeams(question) {

  const text = normalizeQuestion(question);

  const results = [];

  for (const [team, aliases] of Object.entries(ALL_TEAMS)) {

    let position = Infinity;

    for (const alias of aliases) {

      if (containsPhrase(text, alias)) {

        const index = (` ${text} `).indexOf(
          ` ${alias} `
        );

        position = Math.min(position, index);
      }
    }

    if (position !== Infinity) {

      results.push({
        name: team,
        position,
      });
    }
  }

  return results
    .sort((a, b) => a.position - b.position)
    .map((item) => item.name);

}

// ============================================================
// EXTRACT SERIES
// ============================================================

function extractSeries(question) {

  const text = normalizeQuestion(question);

  for (const [series, aliases] of Object.entries(
    SERIES_ALIASES
  )) {

    for (const alias of aliases) {

      if (containsPhrase(text, alias)) {
        return series;
      }
    }
  }

  return null;

}

// ============================================================
// EXTRACT CRICKET FORMAT
// ============================================================

function extractFormat(question) {

  const text = normalizeQuestion(question);

  if (
    /\b(t20|t20i|twenty20|twenty twenty)\b/.test(text)
  ) {
    return "T20";
  }

  if (
    /\b(odi|one day|one day international)\b/.test(text)
  ) {
    return "ODI";
  }

  if (
    /\b(test match|test cricket|test series)\b/.test(text)
  ) {
    return "Test";
  }

  if (/\bt10\b/.test(text)) {
    return "T10";
  }

  return null;

}

// ============================================================
// EXTRACT DATE FILTER
// ============================================================

function extractDateFilter(question) {


  // FILE 6L - SCORECARD EXACT MATCH DATE

  const raw=String(question||"").toLowerCase();

  const iso=raw.match(

    /\b(20\d\d)-(\d\d)-(\d\d)\b/

  );

  if(iso){

    return iso[0];

  }

  const months=[

    "january",

    "february",

    "march",

    "april",

    "may",

    "june",

    "july",

    "august",

    "september",

    "october",

    "november",

    "december"

  ];

  const natural=raw.match(

    /\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+),?\s+(20\d\d)\b/

  );

  if(

    natural&&

    months.includes(natural[2])

  ){

    const year=natural[3];

    const month=String(

      months.indexOf(natural[2])+1

    ).padStart(2,"0");

    const day=String(

      natural[1]

    ).padStart(2,"0");

    return year+"-"+month+"-"+day;

  }

  const american=raw.match(

    /\b([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)\b/

  );

  if(

    american&&

    months.includes(american[1])

  ){

    return american[3]+"-"+

      String(months.indexOf(american[1])+1)

        .padStart(2,"0")+"-"+

      String(american[2]).padStart(2,"0");

  }



  const text = normalizeQuestion(question);

  if (/\b(today|todays)\b/.test(text)) {
    return "today";
  }

  if (/\btomorrow\b/.test(text)) {
    return "tomorrow";
  }

  if (/\byesterday\b/.test(text)) {
    return "yesterday";
  }

  return null;

}

// ============================================================
// EXTRACT YEAR
// ============================================================

function extractYear(question) {

  const match = String(question || "")
    .match(/\b(19|20)\d{2}\b/);

  return match
    ? Number(match[0])
    : null;

}

// ============================================================
// CLEAN PLAYER NAME
// ============================================================

function cleanPlayerName(name) {

  return String(name || "")
    .replace(
      /\b(profile|statistics|stats|details|performance|player|career|records)\b/gi,
      ""
    )
    .replace(/[’']s\b/gi, "")
    .replace(/[?.!,]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

}

// ============================================================
// EXTRACT PLAYER NAME
// ============================================================

function extractPlayerName(question) {

  const text = cleanQuestion(question);

  const patterns = [

    /^(?:please\s+)?(?:open|show|find|search|get|view)\s+(?:me\s+)?(?:the\s+)?(?:profile\s+of\s+)?(.+?)\s+(?:profile|stats|statistics|details|records)[?.!]*$/i,

    /^(?:please\s+)?(?:open|show|find|search|get|view)\s+(?:me\s+)?(?:the\s+)?(?:player|profile)\s+(?:of\s+)?(.+?)[?.!]*$/i,

    /^(?:please\s+)?(?:show|give|get|tell)\s+(?:me\s+)?(?:the\s+)?(?:stats|statistics|records|performance)\s+of\s+(.+?)[?.!]*$/i,

    /^(.+?)(?:'s|’s)?\s+(?:career stats|career statistics|player profile)[?.!]*$/i,

  ];

  for (const pattern of patterns) {

    const match = text.match(pattern);

    if (match?.[1]) {

      const name = cleanPlayerName(match[1]);

      if (
        name &&
        !/^(my|current|this|all|the|match)$/i.test(name)
      ) {
        return name;
      }
    }
  }

  return null;

}

// ============================================================
// EXTRACT PLAYER COMPARISON
// ============================================================

function extractComparison(question) {

  const text = cleanQuestion(question)
    .replace(/[?!.,]/g, "")
    .trim();

  const patterns = [

    /^(?:please\s+)?(?:compare|compair|compar|campare)\s+(.+?)\s+(?:and|with|vs|versus|against)\s+(.+)$/i,

    /^(?:show\s+)?(?:me\s+)?(?:the\s+)?comparison\s+between\s+(.+?)\s+and\s+(.+)$/i,

  ];

  for (const pattern of patterns) {

    const match = text.match(pattern);

    if (match?.[1] && match?.[2]) {

      const first = cleanPlayerName(match[1]);

      const second = cleanPlayerName(match[2]);

      if (first && second) {

        return [first, second];

      }
    }
  }

  return [];

}

// ============================================================
// DETECT NAVIGATION REQUESTS
// ============================================================

function isNavigationRequest(question) {

  const q = normalizeQuestion(question);

  return (
    /^(please )?(open|show|display|visit|navigate to|take me to|go to|go back to|bring up|load|view)\b/.test(q) ||

    /^(can you|could you|would you) (please )?(open|show|display|take me to|go to)\b/.test(q) ||

    /ತೆರೆ|ತೆರೆಯಿರಿ|खोलो|खोलिए|తెరువు|திறக்கவும்/.test(q)
  );

}

// ============================================================
// DETECT LANGUAGE CHANGE
// ============================================================

function extractLanguage(question) {

  const q = normalizeQuestion(question);

  const languages = {

    English: ["english"],

    Kannada: ["kannada", "ಕನ್ನಡ"],

    Telugu: ["telugu", "తెలుగు"],

    Hindi: ["hindi", "हिंदी", "हिन्दी"],

    Tamil: ["tamil", "தமிழ்"],

    Malayalam: ["malayalam", "മലയാളം"],

    Bengali: ["bengali", "bangla"],

    Marathi: ["marathi"],

    Gujarati: ["gujarati"],

    Punjabi: ["punjabi"],

  };

  for (const [language, aliases] of Object.entries(
    languages
  )) {

    for (const alias of aliases) {

      if (q.includes(alias)) {
        return language;
      }
    }
  }

  return null;

}

// ============================================================
// MAIN INTENT DETECTION
// ============================================================

function detectIntent(question, context = {}) {

  const raw = cleanQuestion(question);

  const q = normalizeQuestion(raw);

  const teams = extractTeams(raw);

  const series = extractSeries(raw);

  const format = extractFormat(raw);

  const date = extractDateFilter(raw);

  const year = extractYear(raw);

  const navigation = isNavigationRequest(raw);

  const playerName = extractPlayerName(raw);

  const comparison = extractComparison(raw);

  const language = extractLanguage(raw);

  const entities = {

    teams,

    series,

    format,

    date,

    year,

    playerName,

    players: comparison,

    language,

    matchId: context?.matchId ||
      context?.match?.matchId ||
      null,

  };

  function result(intent, category, action = null) {

    return {

      intent,

      category,

      action,

      entities,

      originalQuestion: raw,

      normalizedQuestion: q,

    };

  }

  // ----------------------------------------------------------
  // EMPTY QUESTION
  // ----------------------------------------------------------

  if (!q) {

    return result(
      INTENTS.GENERAL_CHAT,
      "general"
    );

  }

  // ----------------------------------------------------------
  // GREETINGS
  // ----------------------------------------------------------

  if (
    /^(hello|hi|hey|good morning|good afternoon|good evening|namaste|ನಮಸ್ಕಾರ|नमस्ते|హలో)$/.test(q)
  ) {

    return result(
      INTENTS.GREETING,
      "general"
    );

  }

  // ----------------------------------------------------------
  // HELP
  // ----------------------------------------------------------

  if (
    /^(help|what can you do|how can you help me|your features|commands)$/.test(q)
  ) {

    return result(
      INTENTS.HELP,
      "general"
    );

  }

  // ----------------------------------------------------------
  // LANGUAGE CHANGE
  // ----------------------------------------------------------

  if (
    language &&
    /^(speak|reply|answer|talk|change language|switch language|respond)\s+(in |to )?\S+$/.test(q)
  ) {

    return result(
      INTENTS.CHANGE_LANGUAGE,
      "language"
    );

  }

  // ----------------------------------------------------------
  // PLAYER COMPARISON
  // ----------------------------------------------------------

  if (
    comparison.length === 2 &&
    teams.length < 2
  ) {

    return result(
      INTENTS.PLAYER_COMPARISON,
      "navigation",
      "compare_players"
    );

  }

  // ----------------------------------------------------------
  // PREDICTION QUESTIONS
  // ----------------------------------------------------------

  if (
    /who will win|winning probability|win probability|winning chance|win chance|predict winner|likely to win|who is going to win/.test(q)
  ) {

    return result(
      INTENTS.WIN_PREDICTION,
      "prediction"
    );

  }

  if (
    /final score|final total|predicted score|expected score|predict innings|innings prediction|projected score/.test(q)
  ) {

    return result(
      INTENTS.INNINGS_PREDICTION,
      "prediction"
    );

  }

  if (
    /wicket risk|next wicket|will .* get out|chance of dismissal|wicket prediction/.test(q)
  ) {

    return result(
      INTENTS.WICKET_PREDICTION,
      "prediction"
    );

  }

  if (
    /bowler prediction|bowling prediction|will .* take wickets|predict bowling/.test(q)
  ) {

    return result(
      INTENTS.BOWLER_PREDICTION,
      "prediction"
    );

  }

  if (
    /how many runs will|batter prediction|batsman prediction|predict player performance|predict batter/.test(q)
  ) {

    return result(
      INTENTS.BATTER_PREDICTION,
      "prediction"
    );

  }

  // ----------------------------------------------------------
  // HISTORICAL STATISTICS
  // ----------------------------------------------------------

  if (
    (
      year ||
      series ||
      /\b(history|career|all time|season|tournament|ever|last year)\b/.test(q)
    ) &&
    /\b(runs?|scorer|getter|wickets?|statistics|stats|records|sixes|fours|highest|most|average|strike rate)\b/.test(q)
  ) {

    return result(
      INTENTS.HISTORICAL_STATISTICS,
      "statistics"
    );

  }

  // ----------------------------------------------------------
  // SCORECARD STATISTICS
  // ----------------------------------------------------------

  const ranking =
    /\b(highest|most|top|leading|maximum)\b/.test(q);

  if (
    ranking &&
    /\b(runs?|scorer|getter|rungetter)\b/.test(q)
  ) {

    return result(
      INTENTS.HIGHEST_RUN_SCORER,
      "scorecard"
    );

  }

  if (
    ranking &&
    /\b(wickets?|wicketaker)\b/.test(q)
  ) {

    return result(
      INTENTS.HIGHEST_WICKET_TAKER,
      "scorecard"
    );

  }

  if (
    ranking &&
    /\b(sixes|six|6s)\b/.test(q)
  ) {

    return result(
      INTENTS.MOST_SIXES,
      "scorecard"
    );

  }

  if (
    ranking &&
    /\b(fours|four|4s)\b/.test(q)
  ) {

    return result(
      INTENTS.MOST_FOURS,
      "scorecard"
    );

  }

  // ----------------------------------------------------------
  // BASIC NAVIGATION
  // ----------------------------------------------------------

  if (
    /^(go back|back|previous page|take me back)$/.test(q)
  ) {

    return result(
      INTENTS.GO_BACK,
      "navigation",
      "go_back"
    );

  }

  if (
    /^(home|homepage)$/.test(q) ||
    (
      navigation &&
      /\b(home|homepage|dashboard)\b/.test(q)
    )
  ) {

    return result(
      INTENTS.OPEN_HOME,
      "navigation",
      "open_home"
    );

  }

  if (
    navigation &&
    /\b(favorites|favourites|favorite matches|saved matches)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_FAVORITES,
      "navigation",
      "open_favorites"
    );

  }

  if (
    navigation &&
    /\b(my profile|my account|account profile)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_PROFILE,
      "navigation",
      "open_profile"
    );

  }

  if (
    navigation &&
    /\b(settings|preferences)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_SETTINGS,
      "navigation",
      "open_settings"
    );

  }

  if (
    navigation &&
    /\b(notifications|alerts)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_NOTIFICATIONS,
      "navigation",
      "open_notifications"
    );

  }

  if (
    navigation &&
    /\b(ai assistant|ai chat|chatbot)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_AI,
      "navigation",
      "open_ai"
    );

  }

  // ----------------------------------------------------------
  // SCORECARD AND COMMENTARY NAVIGATION
  // ----------------------------------------------------------

  if (
    navigation &&
    /\b(scorecard|full scorecard)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_SCORECARD,
      "navigation",
      "open_scorecard"
    );

  }

  if (
    navigation &&
    /\b(commentary|ball by ball)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_COMMENTARY,
      "navigation",
      "open_commentary"
    );

  }

  // ----------------------------------------------------------
  // MATCH NAVIGATION
  // ----------------------------------------------------------

  if (
    teams.length >= 2 &&
    (
      navigation ||
      /\bvs\b/.test(q)
    ) &&
    !/\b(who|what|when|where|why|how|compare|won|win|score|result)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_MATCH,
      "navigation",
      "open_match"
    );

  }

  // ----------------------------------------------------------
  // SERIES NAVIGATION
  // ----------------------------------------------------------

  if (
    series &&
    (
      navigation ||
      /\b(matches|fixtures|schedule)\b/.test(q)
    )
  ) {

    return result(
      INTENTS.SEARCH_SERIES,
      "navigation",
      "search_series"
    );

  }

  // ----------------------------------------------------------
  // LIVE MATCHES
  // ----------------------------------------------------------

  if (
    /\b(live matches|live match|current matches|ongoing matches|matches live|matches are live|playing now)\b/.test(q) ||
    /ಲೈವ್ ಪಂದ್ಯ|लाइव मैच|లైవ్ మ్యాచ్/.test(q)
  ) {

    if (navigation) {

      return result(
        INTENTS.OPEN_LIVE_MATCHES,
        "navigation",
        "open_live_matches"
      );

    }

    return result(
      INTENTS.GET_LIVE_MATCHES,
      "live_data"
    );

  }

  // ----------------------------------------------------------
  // DATE BASED MATCHES
  // ----------------------------------------------------------

  if (
    date &&
    /\b(matches|match|schedule|fixtures|games)\b/.test(q)
  ) {

    if (date === "today") {

      return result(
        INTENTS.TODAY_MATCHES,
        "matches",
        navigation ? "today_matches" : null
      );

    }

    if (date === "tomorrow") {

      return result(
        INTENTS.UPCOMING_MATCHES,
        "matches",
        navigation ? "upcoming_matches" : null
      );

    }

    if (date === "yesterday") {

      return result(
        INTENTS.COMPLETED_MATCHES,
        "matches",
        navigation ? "completed_matches" : null
      );

    }

  }

  if (
    /\b(upcoming matches|future matches|next matches|upcoming fixtures)\b/.test(q)
  ) {

    return result(
      INTENTS.UPCOMING_MATCHES,
      "matches",
      navigation ? "upcoming_matches" : null
    );

  }

  if (
    /\b(completed matches|finished matches|previous matches|recent results)\b/.test(q)
  ) {

    return result(
      INTENTS.COMPLETED_MATCHES,
      "matches",
      navigation ? "completed_matches" : null
    );

  }

  // ----------------------------------------------------------
  // PLAYER PROFILE
  // ----------------------------------------------------------

  if (
    playerName &&
    teams.length === 0 &&
    !series
  ) {

    if (navigation) {

      return result(
        INTENTS.OPEN_PLAYER,
        "navigation",
        "open_player"
      );

    }

    return result(
      INTENTS.PLAYER_STATISTICS,
      "statistics"
    );

  }

  if (
    navigation &&
    /\b(players|all players|player list)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_PLAYERS,
      "navigation",
      "open_players"
    );

  }

  // ----------------------------------------------------------
  // TEAMS
  // ----------------------------------------------------------

  if (
    navigation &&
    teams.length === 1 &&
    !/\b(matches|match|score|player|players|squad)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_TEAM,
      "navigation",
      "open_team"
    );

  }

  if (
    navigation &&
    /\b(teams|all teams|team list)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_TEAMS,
      "navigation",
      "open_teams"
    );

  }

  // ----------------------------------------------------------
  // OTHER PAGE NAVIGATION
  // ----------------------------------------------------------

  if (
    navigation &&
    /\b(analytics|analysis page|statistics dashboard)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_ANALYTICS,
      "navigation",
      "open_analytics"
    );

  }

  if (
    navigation &&
    /\b(predictions|prediction page|ml predictions|match predictions)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_PREDICTIONS,
      "navigation",
      "open_predictions"
    );

  }

  if (
    navigation &&
    /\b(series|tournaments)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_SERIES,
      "navigation",
      "open_series"
    );

  }

  if (
    navigation &&
    /\b(matches|fixtures|all matches)\b/.test(q)
  ) {

    return result(
      INTENTS.OPEN_MATCHES,
      "navigation",
      "open_matches"
    );

  }

  // ----------------------------------------------------------
  // LIVE SCORE QUESTIONS
  // ----------------------------------------------------------

  if (
    /\b(current score|live score|score now|match score|score update)\b/.test(q) ||
    /ಈಗಿನ ಸ್ಕೋರ್|अभी का स्कोर|ప్రస్తుత స్కోరు/.test(q)
  ) {

    return result(
      INTENTS.CURRENT_SCORE,
      "scorecard"
    );

  }

  if (
    /who is batting|current batsman|current batter|batting now|at the crease/.test(q)
  ) {

    return result(
      INTENTS.CURRENT_BATTERS,
      "scorecard"
    );

  }

  if (
    /who is bowling|current bowler|bowling now/.test(q)
  ) {

    return result(
      INTENTS.CURRENT_BOWLER,
      "scorecard"
    );

  }

  if (
    /toss|who won the toss/.test(q)
  ) {

    return result(
      INTENTS.TOSS_DETAILS,
      "scorecard"
    );

  }

  if (
    /venue|where is .* match|which stadium/.test(q)
  ) {

    return result(
      INTENTS.MATCH_VENUE,
      "scorecard"
    );

  }

  if (
    /who won|match result|winning team/.test(q)
  ) {

    return result(
      INTENTS.MATCH_RESULT,
      "scorecard"
    );

  }

  // ----------------------------------------------------------
  // RUN RATE AND CHASE CONDITIONS
  // ----------------------------------------------------------

  if (
    /required run rate|required rate|asking rate/.test(q)
  ) {

    return result(
      INTENTS.REQUIRED_RUN_RATE,
      "scorecard"
    );

  }

  if (
    /current run rate|run rate|crr/.test(q)
  ) {

    return result(
      INTENTS.RUN_RATE,
      "scorecard"
    );

  }

  if (
    /runs needed|runs required|runs remaining|how many runs .*need|how many runs .*required/.test(q)
  ) {

    return result(
      INTENTS.REMAINING_RUNS,
      "scorecard"
    );

  }

  if (
    /balls left|balls remaining|remaining balls|how many balls .*left/.test(q)
  ) {

    return result(
      INTENTS.REMAINING_BALLS,
      "scorecard"
    );

  }

  // ----------------------------------------------------------
  // AI MATCH ANALYSIS
  // ----------------------------------------------------------

  if (
    /match summary|summarize|summarise|summary of .*match/.test(q)
  ) {

    return result(
      INTENTS.MATCH_SUMMARY,
      "analysis"
    );

  }

  if (
    /match analysis|analyse .*match|analyze .*match|turning point|match momentum/.test(q)
  ) {

    return result(
      INTENTS.MATCH_ANALYSIS,
      "analysis"
    );

  }

  // ----------------------------------------------------------
  // CRICKET RULES
  // ----------------------------------------------------------

  if (
    /\b(lbw|dls|powerplay|free hit|no ball|wide ball|duckworth lewis|super over|follow on|impact player|drs)\b/.test(q)
  ) {

    return result(
      INTENTS.CRICKET_RULES,
      "knowledge"
    );

  }

  // ----------------------------------------------------------
  // FOLLOW-UP QUESTIONS
  // ----------------------------------------------------------

  if (
    /\b(he|she|him|her|his|their|they|that player|same player)\b/.test(q) &&
    (
      context?.matchId ||
      context?.match ||
      context?.playerName ||
      context?.history?.length
    )
  ) {

    return result(
      INTENTS.FOLLOW_UP,
      "conversation"
    );

  }

  // ----------------------------------------------------------
  // GENERAL MATCH DETAILS
  // ----------------------------------------------------------

  if (
    teams.length >= 2 &&
    /\b(match|vs|score|details|playing)\b/.test(q)
  ) {

    return result(
      INTENTS.MATCH_DETAILS,
      "live_data"
    );

  }

  // ----------------------------------------------------------
  // GENERAL AI FALLBACK
  // ----------------------------------------------------------

  return result(
    INTENTS.GENERAL_CHAT,
    "general"
  );

}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {

  INTENTS,

  TEAM_ALIASES,

  IPL_TEAMS,

  SERIES_ALIASES,

  ALL_TEAMS,

  cleanQuestion,

  normalizeQuestion,

  extractTeams,

  extractSeries,

  extractFormat,

  extractDateFilter,

  extractYear,

  extractPlayerName,

  extractComparison,

  extractLanguage,

  isNavigationRequest,

  detectRanking: (question) => {
    const detected = detectIntent(question);

    return detected.category === "scorecard"
      ? detected.intent
      : null;
  },

  detectIntent,

};