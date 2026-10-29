/**
 * Cricket API Normalizer
 *
 * Converts raw CricketData API responses into predictable,
 * application-friendly objects.
 *
 * Supports both raw CricketData fields and already-normalized
 * fields so cached or normalized responses remain compatible.
 */

function safeString(value, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value).trim() || fallback;
}

function safeNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

/** A number, or null when the provider did not send one. */
function optionalNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function firstDefined(...values) {
  return values.find(
    (value) => value !== undefined && value !== null && value !== ""
  );
}

function safeBoolean(value) {
  if (typeof value === "string") {
    return value.toLowerCase() === "true";
  }

  return Boolean(value);
}

// "2026-10-17T06:00:00" or "2026-10-17 06:00" with NO timezone suffix.
const NAIVE_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

/**
 * The provider's `dateTimeGMT` is a GMT/UTC value that arrives WITHOUT a
 * timezone suffix. JavaScript would read such a string as server-local
 * time (a 5 h 30 min error on an IST server), so it is parsed explicitly
 * as UTC. Values that already carry a timezone (Z, +05:30) are untouched.
 * The instant is stored; conversion to IST happens only when displaying.
 */
function normalizeDate(value) {
  if (!value) return null;

  const text = String(value).trim();
  const input = NAIVE_DATE_TIME.test(text)
    ? `${text.replace(" ", "T")}Z`
    : text;

  const date = new Date(input);

  return Number.isNaN(date.getTime())
    ? value
    : date.toISOString();
}

/* =========================================================
   PLAYER REFERENCES
========================================================= */

/**
 * The provider sends a player either as an object
 * ({ id, name, cricbuzz_id }) or, in older shapes, as a plain name.
 * Only a real name is ever returned; an object is never stringified.
 */
function playerRef(value) {
  if (typeof value === "string") {
    return { id: "", name: value.trim(), cricbuzzId: "" };
  }

  if (value && typeof value === "object" && !Array.isArray(value)) {
    return {
      id: safeString(value.id),
      name: typeof value.name === "string" ? value.name.trim() : "",
      cricbuzzId: safeString(firstDefined(value.cricbuzz_id, value.cricbuzzId)),
    };
  }

  return { id: "", name: "", cricbuzzId: "" };
}

/** First candidate that actually carries a name. */
function pickPlayer(...candidates) {
  for (const candidate of candidates) {
    const ref = playerRef(candidate);
    if (ref.name) return ref;
  }

  return playerRef(null);
}

/* =========================================================
   MATCH TYPE
========================================================= */

function normalizeMatchType(match = {}) {
  const rawType = safeString(match.matchType).toLowerCase();
  const name = safeString(match.name).toLowerCase();

  // Word boundaries: "Odisha" must not match "odi".
  if (/\btest\b/.test(name)) return "test";
  if (/\bt20i?\b|\btwenty20\b/.test(name)) return "t20";
  if (/\bodis?\b|\bone[- ]day\b/.test(name)) return "odi";

  if (["test", "odi", "t20"].includes(rawType)) {
    return rawType;
  }

  return "unknown";
}

/* =========================================================
   TEAM
========================================================= */

function normalizeTeam(team = {}) {
  return {
    id: safeString(team.id),
    name: safeString(team.name),
    shortName: safeString(
      firstDefined(team.shortname, team.shortName)
    ),
    image: safeString(firstDefined(team.img, team.image)),
  };
}

/* =========================================================
   SCORE
========================================================= */

function normalizeScore(score = {}) {
  return {
    runs: safeNumber(firstDefined(score.runs, score.r)),
    wickets: safeNumber(firstDefined(score.wickets, score.w)),
    overs: safeString(firstDefined(score.overs, score.o)),
    innings: safeString(
      firstDefined(score.innings, score.inning)
    ),
  };
}

/* =========================================================
   MATCH
========================================================= */

function normalizeMatch(match = {}) {
  return {
    ...match,

    id: safeString(firstDefined(match.id, match.matchId)),
    name: safeString(match.name),
    matchType: normalizeMatchType(match),
    status: safeString(match.status),
    venue: safeString(match.venue),
    date: safeString(match.date),
    dateTimeGMT: normalizeDate(match.dateTimeGMT),

    teams: Array.isArray(match.teams)
      ? match.teams.map((team) =>
          typeof team === "string"
            ? team.trim()
            : safeString(team?.name)
        ).filter(Boolean)
      : [],

    teamInfo: Array.isArray(match.teamInfo)
      ? match.teamInfo.map(normalizeTeam)
      : [],

    score: Array.isArray(match.score)
      ? match.score.map(normalizeScore)
      : [],

    seriesId: safeString(
      firstDefined(match.series_id, match.seriesId)
    ),

    fantasyEnabled: safeBoolean(match.fantasyEnabled),
    bbbEnabled: safeBoolean(match.bbbEnabled),
    hasSquad: safeBoolean(match.hasSquad),
    matchStarted: safeBoolean(match.matchStarted),
    matchEnded: safeBoolean(match.matchEnded),
  };
}

/* =========================================================
   CURRENT MATCHES
========================================================= */

function normalizeCurrentMatches(response = {}) {
  const matches = Array.isArray(response.data)
    ? response.data
    : [];

  return {
    matches: matches.map(normalizeMatch),

    meta: {
      status: safeString(response.status),
      totalRows: safeNumber(
        response.info?.totalRows,
        matches.length
      ),
      hitsToday: safeNumber(response.info?.hitsToday),
      hitsLimit: safeNumber(response.info?.hitsLimit),
      cache: safeNumber(response.info?.cache),
    },
  };
}

/* =========================================================
   SERIES
========================================================= */

function normalizeSeries(series = {}) {
  return {
    ...series,
    id: safeString(series.id),
    name: safeString(series.name),
    startDate: safeString(
      firstDefined(series.startDate, series.startdate)
    ),
    endDate: safeString(
      firstDefined(series.endDate, series.enddate)
    ),
    odi: safeNumber(series.odi),
    t20: safeNumber(series.t20),
    test: safeNumber(series.test),
    squads: safeNumber(series.squads),
    matches: safeNumber(series.matches),
  };
}

function normalizeSeriesList(response = {}) {
  const series = Array.isArray(response.data)
    ? response.data
    : [];

  return {
    series: series.map(normalizeSeries),

    meta: {
      status: safeString(response.status),
      totalRows: safeNumber(
        response.info?.totalRows,
        series.length
      ),
      hitsToday: safeNumber(response.info?.hitsToday),
      hitsLimit: safeNumber(response.info?.hitsLimit),
    },
  };
}

function normalizeSeriesInfo(response = {}) {
  const data = response.data || {};
  const info = data.info || {};
  const matchList = Array.isArray(data.matchList)
    ? data.matchList
    : [];

  return {
    info: normalizeSeries(info),
    matches: matchList.map(normalizeMatch),

    meta: {
      status: safeString(response.status),
      hitsToday: safeNumber(response.info?.hitsToday),
      hitsLimit: safeNumber(response.info?.hitsLimit),
    },
  };
}

/* =========================================================
   MATCH INFO
========================================================= */

function normalizeMatchInfo(response = {}) {
  const match = response.data || {};

  return {
    match: normalizeMatch(match),

    meta: {
      status: safeString(response.status),
      hitsToday: safeNumber(response.info?.hitsToday),
      hitsLimit: safeNumber(response.info?.hitsLimit),
    },
  };
}

/* =========================================================
   BATTING
========================================================= */

/**
 * Provider shape (verified against a real response):
 *   { batsman: { id, name, cricbuzz_id }, dismissal, bowler: {id,name},
 *     catcher: {id,name}, "dismissal-text", r, b, "4s", "6s", sr }
 * Players still batting have only "dismissal-text": "batting".
 */
function normalizeBatsman(batsman = {}) {
  // The raw nested player object is replaced by flat id / name fields.
  const { batsman: _rawPlayer, ...rest } = batsman;

  const player = pickPlayer(
    batsman.batsman,
    batsman.batter,
    batsman.name
  );

  const bowler = playerRef(batsman.bowler);
  const catcher = playerRef(batsman.catcher);

  return {
    ...rest,

    id: firstDefined(player.id, safeString(batsman.id)) || "",
    cricbuzzId: player.cricbuzzId,
    name: player.name,

    runs: safeNumber(firstDefined(batsman.runs, batsman.r)),
    balls: safeNumber(firstDefined(batsman.balls, batsman.b)),
    fours: safeNumber(firstDefined(batsman.fours, batsman["4s"])),
    sixes: safeNumber(firstDefined(batsman.sixes, batsman["6s"])),

    strikeRate: safeNumber(
      firstDefined(batsman.strikeRate, batsman.sr)
    ),

    dismissal: safeString(batsman.dismissal),

    bowler: bowler.name ? { id: bowler.id, name: bowler.name } : null,
    catcher: catcher.name ? { id: catcher.id, name: catcher.name } : null,

    dismissalText: safeString(
      firstDefined(batsman.dismissalText, batsman["dismissal-text"])
    ),
  };
}

/* =========================================================
   BOWLING
========================================================= */

function normalizeBowler(bowler = {}) {
  const { bowler: _rawPlayer, ...rest } = bowler;

  const player = pickPlayer(bowler.bowler, bowler.name);

  return {
    ...rest,

    id: firstDefined(player.id, safeString(bowler.id)) || "",
    cricbuzzId: player.cricbuzzId,
    name: player.name,

    overs: safeString(firstDefined(bowler.overs, bowler.o)),
    maidens: safeNumber(firstDefined(bowler.maidens, bowler.m)),
    runs: safeNumber(firstDefined(bowler.runs, bowler.r)),
    wickets: safeNumber(firstDefined(bowler.wickets, bowler.w)),
    noBalls: safeNumber(firstDefined(bowler.noBalls, bowler.nb)),
    wides: safeNumber(firstDefined(bowler.wides, bowler.wd)),

    economy: safeNumber(
      firstDefined(bowler.economy, bowler.eco)
    ),
  };
}

/* =========================================================
   CATCHING
========================================================= */

function normalizeCatcher(catcher = {}) {
  const { catcher: _rawPlayer, ...rest } = catcher;

  const player = pickPlayer(catcher.catcher, catcher.name);

  return {
    ...rest,

    id: firstDefined(player.id, safeString(catcher.id)) || "",
    name: player.name,

    catches: safeNumber(firstDefined(catcher.catches, catcher.catch)),
    stumpings: safeNumber(
      firstDefined(catcher.stumpings, catcher.stumped)
    ),
    runOuts: safeNumber(
      firstDefined(catcher.runOuts, catcher.runout)
    ),
    caughtAndBowled: safeNumber(
      firstDefined(catcher.caughtAndBowled, catcher.cb)
    ),
    lbw: safeNumber(catcher.lbw),
    bowled: safeNumber(catcher.bowled),
  };
}

/* =========================================================
   SCORECARD TOTALS
========================================================= */

/**
 * Extras exactly as the provider sent them. When the provider sends
 * nothing (`{}`), the total is null, not 0, so the page can say
 * "not provided" instead of showing a fake zero.
 */
function normalizeExtras(extras = {}) {
  if (typeof extras === "number") {
    return { total: Number.isFinite(extras) ? extras : null };
  }

  const source =
    extras && typeof extras === "object" && !Array.isArray(extras)
      ? extras
      : {};

  return {
    ...source,
    total: optionalNumber(
      firstDefined(source.total, source.runs, source.run)
    ),
  };
}

/**
 * Innings totals are taken ONLY from what the provider supplies.
 * Missing values stay null. Totals are never calculated by adding up
 * batting rows, because that would ignore extras and incomplete data.
 */
function normalizeTotals(totals, innings = {}) {
  const source =
    totals && typeof totals === "object" && !Array.isArray(totals)
      ? totals
      : {};

  const overs = firstDefined(source.overs, innings.overs);

  return {
    ...source,
    runs: optionalNumber(
      firstDefined(source.runs, source.totalRuns, source.total)
    ),
    wickets: optionalNumber(
      firstDefined(source.wickets, source.totalWickets)
    ),
    overs: overs === undefined ? "" : safeString(overs),
  };
}

function normalizeScorecardInnings(innings = {}) {
  const batting = Array.isArray(innings.batting)
    ? innings.batting.map(normalizeBatsman)
    : [];

  const bowling = Array.isArray(innings.bowling)
    ? innings.bowling.map(normalizeBowler)
    : [];

  const catching = Array.isArray(innings.catching)
    ? innings.catching.map(normalizeCatcher)
    : [];

  return {
    ...innings,

    id: safeString(innings.id),
    innings: safeString(
      firstDefined(innings.innings, innings.inning)
    ),

    batting,
    bowling,
    catching,
    extras: normalizeExtras(innings.extras),
    totals: normalizeTotals(innings.totals, innings),
  };
}

/* =========================================================
   MATCH SCORECARD
========================================================= */

function normalizeMatchScorecard(response = {}) {
  const match = response.data || {};

  const scorecard = Array.isArray(match.scorecard)
    ? match.scorecard.map(normalizeScorecardInnings)
    : [];

  const toss = match.toss || {};

  const result = match.result || {};

  return {
    match: normalizeMatch(match),

    toss: {
      winner: safeString(
        firstDefined(
          toss.winner,
          match.tossWinner
        )
      ),
      choice: safeString(
        firstDefined(
          toss.choice,
          match.tossChoice
        )
      ),
    },

    result: {
      winner: safeString(
        firstDefined(
          result.winner,
          match.matchWinner
        )
      ),
    },

    scorecard,

    meta: {
      status: safeString(response.status),
      hitsToday: safeNumber(response.info?.hitsToday),
      hitsLimit: safeNumber(response.info?.hitsLimit),
    },
  };
}

/* =========================================================
   SQUAD PLAYER
========================================================= */

function normalizeSquadPlayer(player = {}) {
  return {
    ...player,

    id: safeString(player.id),
    name: safeString(player.name),
    role: safeString(player.role),
    battingStyle: safeString(player.battingStyle),
    bowlingStyle: safeString(player.bowlingStyle),
    country: safeString(player.country),
    playerImage: safeString(
      firstDefined(player.playerImg, player.playerImage)
    ),
  };
}

/* =========================================================
   MATCH SQUAD
========================================================= */

function normalizeMatchSquad(response = {}) {
  const teams = Array.isArray(response.data)
    ? response.data
    : [];

  return {
    teams: teams.map((team) => ({
      ...team,

      teamName: safeString(team.teamName),
      shortName: safeString(
        firstDefined(team.shortname, team.shortName)
      ),
      image: safeString(firstDefined(team.img, team.image)),

      players: Array.isArray(team.players)
        ? team.players.map(normalizeSquadPlayer)
        : [],
    })),

    meta: {
      status: safeString(response.status),
      hitsToday: safeNumber(response.info?.hitsToday),
      hitsLimit: safeNumber(response.info?.hitsLimit),
    },
  };
}

/* =========================================================
   PLAYER INFO
========================================================= */

function normalizePlayerInfo(response = {}) {
  const player = response.data || {};

  return {
    player: {
      ...player,

      id: safeString(player.id),
      name: safeString(player.name),
      role: safeString(player.role),
      battingStyle: safeString(player.battingStyle),
      bowlingStyle: safeString(player.bowlingStyle),
      country: safeString(player.country),

      playerImage: safeString(
        firstDefined(player.playerImg, player.playerImage)
      ),

      dateOfBirth: safeString(
        firstDefined(player.dateOfBirth, player.dob)
      ),

      placeOfBirth: safeString(player.placeOfBirth),
      batting: player.batting || {},
      bowling: player.bowling || {},
      info: player.info || {},
    },

    meta: {
      status: safeString(response.status),
      hitsToday: safeNumber(response.info?.hitsToday),
      hitsLimit: safeNumber(response.info?.hitsLimit),
    },
  };
}

/* =========================================================
   EXPORTS
========================================================= */

module.exports = {
  normalizeDate,

  normalizeMatch,
  normalizeCurrentMatches,

  normalizeSeries,
  normalizeSeriesList,
  normalizeSeriesInfo,

  normalizeMatchInfo,
  normalizeMatchScorecard,

  normalizeMatchSquad,
  normalizeSquadPlayer,

  normalizePlayerInfo,

  normalizeScore,
  normalizeTeam,
  normalizeBatsman,
  normalizeBowler,
  normalizeCatcher,
  normalizeScorecardInnings,
  normalizeMatchType,
};