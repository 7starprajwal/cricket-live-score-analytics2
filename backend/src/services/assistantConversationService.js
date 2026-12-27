"use strict";

// ============================================================
// CRICKET AI CONVERSATIONAL MEMORY SERVICE
// FILE 5E.4A
// ============================================================

const {

  answerHistorical,

  normalizeQuestion

} = require("./assistantStatisticsQueryService");

const stats = require(
  "./assistantStatisticsService"
);

// ============================================================
// INDEPENDENT CONVERSATION INSTANCE
// ============================================================



// ============================================================
// FLEXIBLE SHORT STATISTIC DETECTION
// ============================================================

function shortStat(text) {

  

  const q = normalizeQuestion(text);

  // FILE 6F - Player switching with season memory

  const swap = q.match(

    /^what about (hitman|rohit sharma|king kohli|virat kohli)$/i

  );

  if(swap){

    return {

      name:

        /hitman|sharma/i.test(swap[1])

          ? "Rohit Sharma"

          : "Virat Kohli"

    };

  }



  if (/^(?:19|20)\d{2}(?:\/\d{2})?$/.test(q)) {

    return {
      year: q
    };

  }

  // Never interpret a comparison as a player name.

  if (

    /^(?:compare|who scored more|difference|how many more)\b/i
      .test(q)

  ) {

    return null;

  }

  const match = q.match(

    /^(?:what about )?([a-z][a-z.'-]*(?: [a-z][a-z.'-]*){0,4}) (score|runs|sixes|fours|wickets|catches)$/i

  );

  if (!match) {

    return null;

  }

  if (

    /\b(bro|please|tell|me|give|can|you|compare|their|both|them|vs|versus|more|did|he|she|live|match|current|latest|today|now|team|final|predict|show|what|who|how|highest|most|top|total|his|her|number|and|the|ipl|odi|test|open|my|your|india|rcb|csk)\b/i

      .test(match[1])

  ) {

    return null;

  }

  const field = match[2].toLowerCase();

  return {

    name: match[1].replace(/'s$/i, ""),

    field: field === "score"
      ? "runs"
      : field

  };

}


function createConversation() {

  let state = null;

  // ----------------------------------------------------------
  // Reset conversation context
  // ----------------------------------------------------------

  function reset() {

    state = null;

  }

  // ----------------------------------------------------------
  // Clarification response
  // ----------------------------------------------------------

  function ask(text) {

    return {

      handled: true,

      source: "conversation",

      requiresClarification: true,

      text,

      rows: []

    };

  }

  // ----------------------------------------------------------
  // Process a conversation question
  // ----------------------------------------------------------

  async function answer(question) {

    const q = normalizeQuestion(question);

    // ========================================================
    // RESET CONVERSATION
    // ========================================================

    if (
      /^(reset|clear|forget)( chat| conversation| context| memory)?$/i
        .test(q)
    ) {

      reset();

      return {

        handled: true,

        source: "conversation",

        text: "Cricket context cleared.",

        rows: []

      };

    }

    // ========================================================
    // COMPLETE HISTORICAL QUESTION
    // ========================================================

    const direct = await answerHistorical(question);

    if (direct.handled) {

      reset();

      const info = direct.query;

      const count =

        info?.type === "playerStats"

          ? 1

          : info?.type === "comparePlayers"

            ? 2

            : 0;

      // Save only successfully resolved competition players.

      if (

        count &&

        info.series &&

        info.year &&

        direct.rows.length === count &&

        direct.rows.every(

          row =>

            typeof row.playerId === "string" &&

            row.playerId

        )

      ) {

        state = {

          scope: {

            series: info.series,

            year: info.year,

            format: info.format || undefined

          },

          ids: direct.rows.map(
            row => row.playerId
          ),

          metric: info.metric || undefined,

          plural: count === 2

        };

      }

      return direct;

    }

    // ========================================================
    // FOLLOW-UP QUESTION DETECTION
    // ========================================================



    // ========================================================
    // PLAYER SWITCHING AND SEASON MEMORY
    // ========================================================

    const short = /^compare\b/i.test(q)

      ? null

      : shortStat(q);

    if (short && state) {

      if (short.year && state.plural) {

        return ask(
          "Which player do you mean?"
        );

      }

      const scope = {
        ...state.scope
      };

      if (short.year) {

        scope.year = short.year;

      }

      const metric =

        short.field || state.metric;

      const result = await stats.playerStats(

        short.name || state.ids.at(-1),

        {

          ...scope,

          metric

        }

      );

      const id = result.rows[0]?.playerId;

      if (!id) {

        reset();

      } else {

        const previous =

          scope.year === state.scope.year

            ? state.ids

            : [];

        state = {

          scope,

          metric,

          plural: false,

          ids: [

            ...previous.filter(
              existing => existing !== id
            ),

            id

          ].slice(-2)

        };

      }

      return result;

    }

    const next = q.match(

      /^what about (.{1,80})$/i

    );

    const single = q.match(

      /^how many (runs|wickets|sixes|fours|catches) did (?:he|she) (?:score|take|hit|get|make)$/i

    );

    const both = q.match(

      /^compare (?:their (runs|wickets|sixes|fours|catches)|both of them|them|both)$/i

    );

    const gap =

      /^(?:who scored more(?: runs)?|(?:what is the )?(?:run )?difference|how many more runs)$/i

        .test(q);

    // ========================================================
    // UNRELATED QUESTIONS
    // ========================================================

    if (

      !next &&

      !single &&

      !both &&

      !gap

    ) {

      reset();

      return direct;

    }

    // Do not invent previous conversation information.

    if (!state) {

      return direct;

    }

    const {

      scope,

      ids,

      metric,

      plural

    } = state;

    // ========================================================
    // WHAT ABOUT ANOTHER PLAYER
    // ========================================================

    if (next) {

      const name = next[1].trim();

      // Avoid silently reusing a competition when the user
      // mentions another season or match format.

      if (

        /\d{4}|\b(ipl|odi|t20|test|today|live|now|tomorrow)\b/i

          .test(name)

      ) {

        return ask(

          "Please give the player, competition and season together."

        );

      }

      const result = await stats.playerStats(

        name,

        {

          ...scope,

          metric

        }

      );

      const id = result.rows[0]?.playerId;

      if (!id) {

        reset();

      } else {

        state = {

          scope,

          metric,

          ids: [

            ...ids.filter(
              existingId => existingId !== id
            ),

            id

          ].slice(-2),

          plural: false

        };

      }

      return result;

    }

    // ========================================================
    // PRONOUN BASED QUESTIONS
    // ========================================================

    if (single) {

      if (plural) {

        return ask(

          "Which of the two players do you mean?"

        );

      }

      const field = single[1].toLowerCase();

      const result = await stats.playerStats(

        ids.at(-1),

        {

          ...scope,

          metric: field

        }

      );

      if (result.rows.length) {

        state.metric = field;

      }

      return result;

    }

    // ========================================================
    // TWO PLAYER COMPARISON
    // ========================================================

    if (ids.length !== 2) {

      return ask(

        "Which second player should I compare?"

      );

    }

    const field = gap

      ? "runs"

      : both[1]?.toLowerCase();

    const result = await stats.comparePlayers(

      ids[0],

      ids[1],

      {

        ...scope,

        metric: field

      }

    );

    if (result.rows.length !== 2) {

      return result;

    }

    state = {

      scope,

      ids,

      metric: field,

      plural: true

    };

    if (!gap) {

      return result;

    }

    // ========================================================
    // INTELLIGENT RUN DIFFERENCE
    // ========================================================

    const [a, b] = result.rows;

    if (

      ![a.runs, b.runs].every(
        Number.isFinite
      )

    ) {

      return result;

    }

    const [high, low] =

      a.runs >= b.runs

        ? [a, b]

        : [b, a];

    const difference = high.runs - low.runs;

    const line = difference === 0

      ? "Both players scored the same number of runs."

      : high.player +

        " scored " +

        difference +

        (

          difference === 1

            ? " more run than "

            : " more runs than "

        ) +

        low.player +

        ".";

    return {

      ...result,

      difference,

      text: line + "\n" + result.text

    };

  }

  // ==========================================================
  // PUBLIC CONVERSATION METHODS
  // ==========================================================

  return {

    answer,

    reset

  };

}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {

  shortStat,

  createConversation

};