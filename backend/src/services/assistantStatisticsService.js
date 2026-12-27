"use strict";

// ============================================================
// CRICKET AI HISTORICAL STATISTICS SERVICE
// ============================================================

const Players = require("../models/PlayerStatistics");

const Events = require("../models/Competition");

const Stats = require("../models/CompetitionStatistics");

const {

  buildNamePatterns,

  surnameOnlyPattern,

  firstInitialMatches,

  escapeRegex,

} = require("../utils/playerNameMatch");

// ============================================================
// SUPPORTED STATISTICS
// ============================================================

const metrics = {

  runs: "batting",

  wickets: "bowling",

  fours: "batting",

  sixes: "batting",

  hundreds: "batting",

  fifties: "batting",

  highestScore: "batting",

  fiveWickets: "bowling",

  strikeRate: "batting",

  average: "batting",

  economy: "bowling",

  catches: "fielding",

  stumpings: "fielding",

};

// ============================================================
// STANDARD AI RESPONSE
// ============================================================

const reply = (text, rows = []) => ({

  handled: true,

  source: "historical-database",

  text,

  rows,

});

// ============================================================
// DETERMINE DATABASE AND STATISTICS SCOPE
// ============================================================

async function scope({

  series,

  year,

  format,

}) {

  const f = String(format || "")
    .toLowerCase();

  // Validate the requested format.

  if (
    f &&
    !["test", "odi", "t20", "mdm"].includes(f)
  ) {

    return reply(
      "That format is unavailable."
    );

  }

  // ----------------------------------------------------------
  // Career or format statistics
  // ----------------------------------------------------------

  if (!series && f === "mdm") {

    return reply(
      "Which multi-day competition and season should I check?"
    );

  }

  if (!series) {

    if (year) {

      return reply(
        "Which competition should I check for that year?"
      );

    }

    return {

      model: Players,

      filter: {},

      label: f.toUpperCase() || "Career",

      prefix: () =>
        f
          ? "formats." + f
          : "career",

    };

  }

  // ----------------------------------------------------------
  // Competition statistics
  // ----------------------------------------------------------

  const name = /^ipl$/i.test(series)
    ? "Indian Premier League"
    : String(series);

  const query = {
    name,
  };

  if (f) {

    query.format = f;

  }

  const events = await Events.find(query)
    .select("competitionId season format -_id")
    .lean();

  if (!events.length) {

    return reply(
      "No competition found for " + name
    );

  }

  const seasons = [

    ...new Set(
      events.map((event) => event.season)
    ),

  ].sort();

  const season = String(year || "");

  // First try an exact season match.

  let matches = events.filter(
    (event) => event.season === season
  );

  // Support seasons such as 2020/21.

  if (
    !matches.length &&
    /^\d{4}$/.test(season)
  ) {

    matches = events.filter(
      (event) =>
        event.season?.startsWith(
          season + "/"
        )
    );

  }

  // Request clarification when season is missing
  // or when multiple competitions match.

  if (!year || matches.length !== 1) {

    return reply(

      "Choose one season for " +

      name +

      ". Available seasons: " +

      seasons.join(", ")

    );

  }

  const event = matches[0];

  return {

    model: Stats,

    filter: {

      competitionId: event.competitionId,

      season: event.season,

    },

    label: name + " " + event.season,

    prefix: (metric) => metrics[metric],

  };

}

// ============================================================
// HISTORICAL LEADERBOARD
// ============================================================

async function leaderboard(options = {}) {

  const {

    metric = "runs",

    limit = 10,

  } = options;

  // ----------------------------------------------------------
  // Validate statistic
  // ----------------------------------------------------------

  if (!Object.hasOwn(metrics, metric)) {

    return reply(
      "Unsupported statistic."
    );

  }

  // Prevent excessively large database results.

  if (

    !Number.isInteger(limit) ||

    limit < 1 ||

    limit > 20

  ) {

    return reply(
      "Choose a number from 1 to 20."
    );

  }

  const s = await scope(options);

  if (s.handled) {

    return s;

  }

  const base = s.prefix(metric);

  const field = base + "." + metric;

  const filter = {

    ...s.filter,

    [field]: {

      $gt: 0,

    },

  };

  let rule = "";

  // ----------------------------------------------------------
  // Economy rate qualification
  // ----------------------------------------------------------

  if (metric === "economy") {

    filter[base + ".ballsBowled"] = {

      $gte: 120,

    };

    filter[field] = {

      $gte: 0,

    };

    rule = " (minimum 120 balls bowled)";

  }

  // ----------------------------------------------------------
  // Batting average and strike-rate qualification
  // ----------------------------------------------------------

  else if (

    metric === "strikeRate" ||

    metric === "average"

  ) {

    filter[base + ".balls"] = {

      $gte: 100,

    };

    rule = " (minimum 100 balls faced)";

  }

  // Lower economy is better.
  // Higher values are preferred for other statistics.

  const order = metric === "economy"
    ? 1
    : -1;

  // ----------------------------------------------------------
  // Read records from MongoDB
  // ----------------------------------------------------------

  const records = await s.model.find(filter)

    .select(
      "playerName " + field + " -_id"
    )

    .sort({

      [field]: order,

      playerName: 1,

    })

    .limit(limit + 1)

    .lean();

  if (!records.length) {

    return reply(
      "No qualifying data for " +
      s.label +
      "."
    );

  }

  // ----------------------------------------------------------
  // Extract nested statistics
  // ----------------------------------------------------------

  const value = (player) =>

    base
      .split(".")
      .reduce(
        (object, key) => object[key],
        player
      )[metric];

  const rows = records
    .slice(0, limit)
    .map((player) => ({

      player: player.playerName,

      value: value(player),

    }));

  // ----------------------------------------------------------
  // Detect tied rankings
  // ----------------------------------------------------------

  const tied =

    records.length > limit &&

    value(records[limit]) ===
    rows.at(-1).value;

  // ----------------------------------------------------------
  // Prepare readable AI answer
  // ----------------------------------------------------------

  const lines = rows.map(

    (row) =>

      row.player +

      " - " +

      Number(row.value.toFixed(2))

  );

  return reply(

    [

      "Cricsheet dataset | " +

      s.label +

      " | " +

      metric +

      rule,

      ...lines,

      ...(tied
        ? ["More players tied at the cutoff."]
        : []),

    ].join("\n"),

    rows

  );

}

// ============================================================
// PLAYER STATISTICS
// ============================================================

async function playerStats(

  name,

  options = {}

) {

  let clean = String(name || "")

    .trim()

    .replace(/\s+/g, " ");

  if (!clean || clean.length > 80) {

    return reply(
      "Enter a player name."
    );

  }

  const s = await scope(options);

  if (s.handled) {

    return s;

  }

  // ----------------------------------------------------------
  // Determine batting and bowling fields
  // ----------------------------------------------------------

  // ADVANCED HISTORICAL AI STATISTICS V2

  const aliases = new Map([

    ["virat kohli", "V Kohli"],

    ["king kohli", "V Kohli"],

    ["rohit sharma", "RG Sharma"],

    ["hitman", "RG Sharma"],

    ["jasprit bumrah", "JJ Bumrah"],

    ["mitchell starc", "MA Starc"],

    ["josh hazlewood", "JR Hazlewood"],

    ["msd", "MS Dhoni"],

    ["ms dhoni", "MS Dhoni"],

    ["mahendra singh dhoni", "MS Dhoni"],

    ["pr asidh krishna", "M Prasidh Krishna"],

    ["prasidh krishna", "M Prasidh Krishna"],

    ["joe root", "JE Root"],

    ["david warner", "DA Warner"],

    ["sai sudharsan", "B Sai Sudharsan"],

    ["kl rahul", "KL Rahul"],

  ]);

  clean = aliases.get(clean.toLowerCase()) || clean;

  const bat = s.prefix("runs");

  const bowl = s.prefix("wickets");

  const fields = [

    ...new Set([

      "playerName",

      "playerId",

      s.prefix("catches"),

      bat,

      bowl,

    ]),

  ].join(" ");

  // ----------------------------------------------------------
  // Database player search
  // ----------------------------------------------------------


  // ============================================================
  // AI PLAYER RESOLVER INTEGRATION 5E.3C
  // ============================================================

  let player;

  if (s.filter?.competitionId && s.filter?.season) {

    const {
      resolvePlayer
    } = require("./assistantPlayerResolverService");

    const resolution = await resolvePlayer(
      name,
      {
        competitionId: s.filter.competitionId,
        season: s.filter.season,
      }
    );

    // Ask the user when multiple players are possible.

    if (resolution.status === "clarify") {

      return {

        ...reply(resolution.message),

        type: "clarification",

        requiresClarification: true,

        options: resolution.options,

        total: resolution.total,

        matchType: resolution.matchType,

        competitionId: s.filter.competitionId,

        season: s.filter.season,

      };

    }

    // Handle missing or invalid player names.

    if (
      !resolution.matched ||
      !resolution.player?.playerId
    ) {

      return {

        ...reply(
          resolution.message ||
          "Player unavailable in " + s.label
        ),

        type: resolution.status,

        requiresClarification: false,

      };

    }

    // Retrieve the exact player using the registry ID.

    const resolvedRecords = await s.model.find({

      ...s.filter,

      playerId: resolution.player.playerId,

    })

      .select(
        [...new Set(
          (fields + " playerId playerName")
            .split(/\s+/)
            .filter(Boolean)
        )].join(" ") + " -_id"
      )

      .limit(2)

      .lean();

    if (resolvedRecords.length !== 1) {

      return reply(
        "Unable to verify a unique player record in " +
        s.label
      );

    }

    player = resolvedRecords[0];

    if (
      player.playerId !==
      resolution.player.playerId
    ) {

      return reply(
        "Player identity verification failed."
      );

    }

  } else {

    // Preserve existing career and format player searches.

    const find = (pattern) =>

      s.model.find({

        ...s.filter,

        playerName: pattern,

      })

        .select(fields + " -_id")

        .limit(12)

        .lean();

    // ----------------------------------------------------------
    // Full name and abbreviation matching
    // ----------------------------------------------------------

    const {

      exact,

      abbreviated,

    } = buildNamePatterns(clean);

    let hits = await find(exact);

    // ----------------------------------------------------------
    // Single surname search
    // ----------------------------------------------------------

    if (!clean.includes(" ")) {

      hits = await find(

        new RegExp(

          "(^| )" + escapeRegex(clean) + "$",

          "i"

        )

      );

    }

    // ----------------------------------------------------------
    // Full name and abbreviated name verification
    // ----------------------------------------------------------

    else if (

      !/^[A-Z]{1,4} /.test(clean) ||

      !hits.length

    ) {

      const broad = surnameOnlyPattern(clean);

      const candidates = broad
        ? await find(broad)
        : [];

      const short = abbreviated
        ? await find(abbreviated)
        : [];

      if (candidates.length >= 12) {

        return reply(
          "Too many possible names. Enter the exact dataset initials and surname."
        );

      }

      const possible = candidates.filter(

        (player) =>

          firstInitialMatches(
            player.playerName,
            clean
          )

      );

      const distinct = new Set(

        [

          ...hits,

          ...short,

          ...possible,

        ].map((player) => player.playerName)

      );

      // Avoid selecting the wrong player.

      if (distinct.size > 1) {

        return reply(

          "Which player? " +

          [...distinct].join(", ")

        );

      }

      if (!hits.length) {

        hits = short.length
          ? short
          : possible;

      }

    }

    if (!hits.length) {

      return reply(

        "No player found for " +

        clean +

        " in " +

        s.label

      );

    }

    // ----------------------------------------------------------
    // Multiple players found
    // ----------------------------------------------------------

    if (hits.length > 1) {

      return reply(

        "Which player? " +

        hits
          .map((player) => player.playerName)
          .join(", ")

      );

    }

    player = hits[0];

  }


  // ----------------------------------------------------------
  // Extract statistics
  // ----------------------------------------------------------

  const part = (key) =>

    key
      .split(".")
      .reduce(

        (object, field) => object?.[field],

        player

      );

  const batting = part(bat);

  const bowling = part(bowl);

  if (

    !batting?.matches &&

    !bowling?.matches &&

    !batting?.runs &&

    !bowling?.wickets

  ) {

    return reply(

      "No recorded matches for " +

      player.playerName +

      " in " +

      s.label

    );

  }

  const row = {

    player: player.playerName,

    playerId: player.playerId,

  };

  for (const key of Object.keys(metrics)) {

    row[key] = part(s.prefix(key))?.[key] ?? null;

  }

  const labels = {

    runs: "Runs",

    wickets: "Wickets",

    fours: "Fours",

    sixes: "Sixes",

    hundreds: "Centuries",

    fifties: "Half-centuries",

    highestScore: "Highest score",

    fiveWickets: "Five-wicket hauls",

    strikeRate: "Batting strike rate",

    average: "Batting average",

    economy: "Bowling economy",

    catches: "Catches",

    stumpings: "Stumpings",

  };

  const show = (key) => {

    const value = row[key];

    if (

      value === null ||

      value === undefined ||

      !Number.isFinite(value)

    ) {

      return "N/A";

    }

    return Number(value.toFixed(2));

  };

  const metric = options.metric;

  if (metric && !Object.hasOwn(metrics, metric)) {

    return reply("Unsupported statistic.");

  }

  const keys = metric

    ? [metric]

    : Object.keys(metrics);

  const details = keys.map(
    key => labels[key] + ": " + show(key)
  ).join("\n");

  return reply(

    "Cricsheet dataset | " +

    s.label +

    " | " +

    row.player +

    "\n" +

    details,

    [row]

  );
}

// ============================================================
// COMPARE TWO PLAYERS
// ============================================================

async function comparePlayers(

  first,

  second,

  options = {}

) {

  const a = await playerStats(
    first,
    options
  );

  if (!a.rows.length) {

    return a;

  }

  const b = await playerStats(
    second,
    options
  );

  if (!b.rows.length) {

    return b;

  }

  if (

    a.rows[0].player ===
    b.rows[0].player

  ) {

    return reply(
      "Choose two different players."
    );

  }

  return reply(

    a.text +

    "\n\n" +

    b.text,

    [

      ...a.rows,

      ...b.rows,

    ]

  );

}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {

  leaderboard,

  playerStats,

  comparePlayers,

};