"use strict";

// ============================================================
// CRICKET AI NATURAL LANGUAGE STATISTICS QUERY SERVICE
// ============================================================

const statistics = require("./assistantStatisticsService");

// ============================================================
// SUPPORTED COMPETITIONS
// ============================================================

const competitions = [

  [
    "Indian Premier League",
    /\b(?:ipl|indian premier league)\b/i,
  ],

  [
    "ICC Intercontinental Cup",
    /\bicc intercontinental cup\b/i,
  ],

  [
    "Sheffield Shield",
    /\bsheffield shield\b/i,
  ],

  [
    "County Championship",
    /\bcounty championship\b/i,
  ],

  [
    "Plunket Shield",
    /\bplunket shield\b/i,
  ],

  [
    "Bob Willis Trophy",
    /\bbob willis trophy\b/i,
  ],

  [
    "Big Bash League",
    /\b(?:bbl|big bash league)\b/i,
  ],

  [
    "Pakistan Super League",
    /\b(?:psl|pakistan super league)\b/i,
  ],

  [
    "Caribbean Premier League",
    /\b(?:cpl|caribbean premier league)\b/i,
  ],

  [
    "Women's Premier League",
    /\b(?:wpl|women['’]?s premier league)\b/i,
  ],

];

// ============================================================
// STATISTICAL METRIC RECOGNITION
// ============================================================

const metrics = [

  [
    "highestScore",
    /highest (?:individual )?scores?/i,
  ],

  [
    "strikeRate",
    /(?:batting )?strike rates?/i,
  ],

  [
    "average",
    /(?:batting )?averages?/i,
  ],

  [
    "economy",
    /(?:bowling )?economy(?: rates?)?/i,
  ],

  [
    "fiveWickets",
    /five[- ]wicket hauls?/i,
  ],

  [
    "wickets",
    /wickets?(?:[- ]takers?)?/i,
  ],

  [
    "runs",
    /runs?(?:[- ](?:scorers?|getters?))?/i,
  ],

  [
    "sixes",
    /sixes|six hitters?/i,
  ],

  [
    "fours",
    /fours|four hitters?/i,
  ],

  [
    "fifties",
    /half[- ]centuries|fifties/i,
  ],

  [
    "hundreds",
    /centuries|hundreds/i,
  ],

  [
    "catches",
    /catches/i,
  ],

  [
    "stumpings",
    /stumpings/i,
  ],

];

// ============================================================
// COMMON SPELLING CORRECTIONS
// ============================================================

function normalizeQuestion(input) {

  if (
    typeof input !== "string" ||
    input.length > 500
  ) {
    return "";
  }

  return input

    .trim()

    .replace(/[?!.]+$/, "")

    .replace(/[’]/g, "'")

    .replace(/\s+/g, " ")

    .replace(/\bhieshest\b/gi, "highest")

    .replace(/\bhigest\b/gi, "highest")

    .replace(/\bhighst\b/gi, "highest")

    .replace(/\bhiggest\b/gi, "highest")

    .replace(/\bgeater\b/gi, "getter")

    .replace(/\bgeter\b/gi, "getter")

    .replace(/\bwicktes\b/gi, "wickets")

    .replace(/\bwikets\b/gi, "wickets")

    .replace(/\bwikcet\b/gi, "wicket")

    .replace(/\bscorrer\b/gi, "scorer")

    .replace(/\bstatastics\b/gi, "statistics")

    .replace(/\bstatitics\b/gi, "statistics")

    .replace(/\bcompar\b/gi, "compare")

    .replace(/\bt[\s-]?20\b/gi, "T20")

    .replace(/\bone day international\b/gi, "ODI")

    .replace(/\bmulti[- ]day matches?\b/gi, "MDM");

}

// ============================================================
// PROTECT LIVE MATCH AND NAVIGATION QUESTIONS
// ============================================================

function isOtherIntent(question) {

  return /\b(open|navigate|live|today|now|predict|prediction|will|current|this match|tomorrow|yesterday|go back|commentary)\b/i
    .test(question);

}

// ============================================================
// EXTRACT COMPETITION
// ============================================================

function getCompetition(question) {

  return competitions.find(

    ([, pattern]) => pattern.test(question)

  ) || null;

}

// ============================================================
// EXTRACT FORMAT
// ============================================================

function getFormat(question) {

  const match = question.match(
    /\b(odi|test|t20|mdm)\b/i
  );

  return match
    ? match[1].toLowerCase()
    : null;

}

// ============================================================
// EXTRACT SEASON
// ============================================================

function getSeason(question) {

  const match = question.match(
    /\b(?:19|20)\d{2}(?:\/\d{2})?\b/
  );

  return match ? match[0] : null;

}

// ============================================================
// QUERY PLAN
// ============================================================

function createPlan(method, args, options) {

  return {

    method,

    args,

    options,

  };

}

// ============================================================
// PARSE NATURAL LANGUAGE QUESTION
// ============================================================

function parseQuestion(input) {

  let q = normalizeQuestion(input);

  if (!q || isOtherIntent(q)) {

    return null;

  }

  const options = {};

  const competition = getCompetition(q);

  const format = getFormat(q);

  const career = /\bcareer\b/i.test(q);

  // Avoid incorrectly treating current match questions
  // as historical statistics.

  if (!competition && !format && !career) {

    return null;

  }

  // ==========================================================
  // EXTRACT COMPETITION AND SEASON
  // ==========================================================

  if (competition) {

    options.series = competition[0];

    q = q.replace(competition[1], " ");

    const year = getSeason(q);

    if (year) {

      options.year = year;

      q = q.replace(year, " ");

    }

  }

  // ==========================================================
  // EXTRACT MATCH FORMAT
  // ==========================================================

  if (format) {

    options.format = format;

    q = q.replace(
      /\b(odi|test|t20|mdm)\b/i,
      " "
    );

  }

  q = q

    .replace(/\bcareer\b/i, " ")

    .replace(/\s+/g, " ")

    .trim()

    .replace(/\s+(?:in|for|during|of)$/i, "")

    .trim();

  // Do not silently ignore additional years.

  if (/\b(?:19|20)\d{2}\b/.test(q)) {

    return null;

  }

  // ==========================================================
  // PLAYER COMPARISON
  // ==========================================================




  // Submission: season run questions

  if (competition && options.year) {

    const words = q

      .replace(
        /^(?:bro|hey|please)[ ,]+/i,
        ""
      )

      .replace(
        /^(?:(?:can|could) you )?(?:tell|show|give) me /i,
        ""
      );

    const hit =

      words.match(
        /^how (?:much|many runs) (?:did )?(.+?) (?:make|made|score|scored|get)$/i
      )

      ||

      words.match(
        /^(.+?) (?:ne )?(?:kitne|eshtu) runs (?:banaye|madidane|maadidane)$/i
      )

      ||

      words.match(
        /^(.+?) (?:score|run tally)$/i
      );

    if (

      hit &&

      /^[a-z][a-z.' -]{0,79}$/i.test(hit[1]) &&

      !/\b(and|or|vs|compare|who|highest|most|team|match|final|more|he|she|individual|what|how|best)\b/i
        .test(hit[1])

    ) {

      return createPlan(

        "playerStats",

        [hit[1]],

        {

          ...options,

          metric: "runs"

        }

      );

    }

  }

  // 5E.3E - Historical question variants

  // Natural language profile requests.

  q = q.replace(/^show me /i, "show ")
       .replace(/^tell me everything about (.+)$/i, "stats for $1")
       .replace(/^which player /i, "who ");

  // IPL Orange Cap and Purple Cap requests.

  if (options.series === "Indian Premier League") {

    const cap = q.match(
      /^(?:who (?:is|was|won) )?(?:the )?(orange|purple) cap(?: winner)?$/i
    );

    if (cap) {

      q = /^orange$/i.test(cap[1])
        ? "who scored the most runs"
        : "who took the most wickets";

    }

  }

  // Run difference between two players.

  const pair = q.match(
    /^who scored more runs between (.+?) and (.+)$/i
  ) || q.match(
    /^how many more runs did (.+?) score than (.+)$/i
  );

  if (pair) {

    return createPlan(

      "comparePlayers",

      [pair[1], pair[2]],

      {
        ...options,
        metric: "runs",
        difference: true
      }

    );

  }

  // Support direct player comparisons without
  // requiring the word compare.

  if (
    competition &&
    !/^compare /i.test(q) &&
    !/\b(?:match|highlights|scorecard|fixtures?|schedule|teams?|final|results?)\b/i.test(q)
  ) {

    const versus = q.match(
      /^(.+?) (?:vs\.?|versus) (.+)$/i
    );

    if (
      versus &&
      !/\b(?:vs|versus)\b/i.test(versus[2])
    ) {

      const {
        extractTeams
      } = require("./assistantIntentService");

      // Keep recognized team comparisons available
      // for the match and navigation services.

      if (extractTeams(q).length >= 2) {

        return null;

      }

      q =
        "compare " +
        versus[1] +
        " and " +
        versus[2];

    }

  }


  const comparison = q.match(
    /^compare (.+?) (?:and|with|vs|versus) (.+)$/i
  );

  if (comparison) {

    return createPlan(

      "comparePlayers",

      [

        comparison[1].trim(),

        comparison[2].trim(),

      ],

      options

    );

  }

  // ==========================================================
  // COMPLETE PLAYER STATISTICS
  // ==========================================================

  const profile =

    q.match(
      /^(?:show )?(.+?)(?:'s)? (?:stats|statistics)$/i
    )

    ||

    q.match(
      /^(?:show )?(?:stats|statistics) (?:of|for) (.+)$/i
    );

  if (profile) {

    return createPlan(

      "playerStats",

      [profile[1].trim()],

      options

    );

  }

  // These metrics require separate bowling qualification
  // rules and will be implemented in a later upgrade.

  if (
    /\bbowling (?:average|strike rate)/i.test(q)
  ) {

    return null;

  }

  // ==========================================================
  // METRIC DETECTION
  // ==========================================================

  for (const [metric, pattern] of metrics) {

    const expression = new RegExp(

      "\\b(?:" + pattern.source + ")\\b",

      "i"

    );

    const match = q.match(expression);

    if (!match) {

      continue;

    }

    const rest = q

      .replace(match[0], "#")

      .replace(/\s+/g, " ")

      .trim();

    // ========================================================
    // LEADERBOARD QUERIES
    // ========================================================

    const ranking =

      rest.match(

        /^(?:show (?:me )?)?(?:the )?(?:top(?: (\d+))?|highest|leading|most|best|lowest) #$/i

      )

      ||

      rest.match(

        /^who (?:is|was|scored|hit|took|has|had|made)(?: the)? (?:highest|leading|most|best|lowest) #$/i

      );

    if (

      ranking ||

      (metric === "highestScore" && rest === "#")

    ) {

      // Supported leaderboards rank economy from low to high.
      // Other supported statistics rank from high to low.

      if (

        /\blowest\b/i.test(rest) &&

        metric !== "economy"

      ) {

        return null;

      }

      if (

        /\b(?:highest|most)\b/i.test(rest) &&

        metric === "economy"

      ) {

        return null;

      }

      options.metric = metric;

      options.limit = ranking?.[1]

        ? Number(ranking[1])

        : /^who /i.test(q)

          ? 1

          : 5;

      return createPlan(

        "leaderboard",

        [],

        options

      );

    }

    // ========================================================
    // INDIVIDUAL PLAYER QUESTIONS
    // ========================================================

    const player =

      rest.match(

        /^how many # did (.+?) (?:score|take|hit|make|get|have)$/i

      )

      ||

      rest.match(

        /^# (?:for|by) (.+)$/i

      )

      ||

      rest.match(

        /^(.+?)(?:'s)? #$/i

      );

    if (

      player &&

      !/\b(who|top|most|best|highest|lowest|show|and|or|vs|how|which)\b/i
        .test(player[1])

    ) {

      const playerName = player[1].trim();

      if (

        !playerName ||

        playerName.length > 80 ||

        /^(he|she|him|her|his|they|their)$/i
          .test(playerName)

      ) {

        return null;

      }

      options.metric = metric;

      return createPlan(

        "playerStats",

        [playerName],

        options

      );

    }

    return null;

  }

  return null;

}

// ============================================================
// EXECUTE HISTORICAL STATISTICS QUERY
// ============================================================

async function answerHistorical(input) {

  const question =

    typeof input === "string"

      ? input

      : input?.question;

  const plan = parseQuestion(question);

  if (!plan) {

    return {

      handled: false,

      source: null,

      text: null,

      rows: [],

    };

  }

  let result;

  switch (plan.method) {

    case "leaderboard":

      result = await statistics.leaderboard(
        plan.options
      );

      break;

    case "playerStats":

      result = await statistics.playerStats(

        plan.args[0],

        plan.options

      );

      break;

    case "comparePlayers":

      result = await statistics.comparePlayers(

        plan.args[0],

        plan.args[1],

        plan.options

      );

      break;

    default:

      return {

        handled: false,

        source: null,

        text: null,

        rows: [],

      };

  }


  // Calculate differences using actual database values.

  if (
    plan.options.difference &&
    result.rows?.length === 2
  ) {

    const [a, b] = result.rows;

    if (
      Number.isFinite(a.runs) &&
      Number.isFinite(b.runs)
    ) {

      const [high, low] =
        a.runs >= b.runs
          ? [a, b]
          : [b, a];

      const gap = high.runs - low.runs;

      const line = gap === 0

        ? "Both players scored the same number of runs."

        : high.player +
          " scored " +
          gap +
          (gap === 1
            ? " more run than "
            : " more runs than ") +
          low.player +
          ".";

      result = {

        ...result,

        text: line + "\n" + result.text,

        difference: gap

      };

    }

  }


  return {

    ...result,

    query: {

      type: plan.method,

      players: plan.args,

      metric: plan.options.metric || null,

      series: plan.options.series || null,

      year: plan.options.year || null,

      format: plan.options.format || null,

      limit: plan.options.limit || null,

    },

  };

}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {

  normalizeQuestion,

  getCompetition,

  getFormat,

  getSeason,

  parseQuestion,

  answerHistorical,

};