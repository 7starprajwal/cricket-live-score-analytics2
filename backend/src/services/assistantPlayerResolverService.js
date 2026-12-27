"use strict";

// ============================================================
// CRICKET AI INTELLIGENT PLAYER RESOLVER
// ============================================================

const Stats = require("../models/CompetitionStatistics");

// ============================================================
// NAME NORMALIZATION
// ============================================================

function normalizeName(value) {

  if (typeof value !== "string") {
    return "";
  }

  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[.'\u2019]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

}

const key = normalizeName;

// ============================================================
// PLAYER ALIASES AND NICKNAMES
// ============================================================

const display = new Map();

const aliases = new Map();

const PLAYER_NAMES = [

  "V Kohli|Virat Kohli|King Kohli|Virat Kholi|Virat Kohili|Virat Kohlii",

  "RG Sharma|Rohit Sharma|Rohith Sharma|Hitman|Hitman Sharma",

  "JJ Bumrah|Jasprit Bumrah|Jaspreet Bumrah|Bumra|Boom Boom Bumrah",

  "MA Starc|Mitchell Starc|Mitchel Starc|Mitchell Stark",

  "JR Hazlewood|Josh Hazlewood|Josh Hazelwood",

  "MS Dhoni|MS Dhoni|Mahendra Singh Dhoni|MSD|Mahi|Captain Cool|M S Dhoni",

  "CH Gayle|Chris Gayle|Universe Boss",

  "AB de Villiers|AB de Villiers|AB Devilliers|Mr 360|Mr360|ABD",

  "Shubman Gill|Shubman Gill|Shubman Gil|Shubhman Gill",

  "M Prasidh Krishna|Prasidh Krishna",

  "B Sai Sudharsan|Sai Sudharsan|Sai Sudarshan|Sai Sudarsan",

  "KL Rahul|KL Rahul|K L Rahul|Kannur Lokesh Rahul",

  "SA Yadav|Suryakumar Yadav|Surya Kumar Yadav|SKY",

  "RR Pant|Rishabh Pant|Rishab Pant",

  "HH Pandya|Hardik Pandya|Hardhik Pandya",

  "RA Jadeja|Ravindra Jadeja|Sir Jadeja|Jaddu",

  "JE Root|Joe Root",

  "DA Warner|David Warner",

  "SPD Smith|Steve Smith|Steven Smith",

  "KS Williamson|Kane Williamson",

  "JC Buttler|Jos Buttler|Jos Butler",

  "TA Boult|Trent Boult",

  "SS Iyer|Shreyas Iyer",

  "S Dhawan|Shikhar Dhawan",

  "R Ashwin|Ravichandran Ashwin",

  "JM Anderson|James Anderson|Jimmy Anderson"

];

for (const line of PLAYER_NAMES) {

  const [short, full, ...other] = line.split("|");

  display.set(key(short), full);

  for (const form of [full, ...other]) {

    aliases.set(key(form), key(short));

  }

}

// ============================================================
// DISPLAY NAME
// ============================================================

function getDisplayName(name) {

  return display.get(key(name)) || name;

}

// ============================================================
// REMOVE DUPLICATE PLAYER IDS
// ============================================================

function uniquePlayers(rows) {

  return [

    ...new Map(

      rows
        .filter(player =>

          player?.playerId &&
          player.playerName

        )
        .map(player => [

          player.playerId,
          player

        ])

    ).values()

  ];

}

// ============================================================
// INTELLIGENT SPELLING COMPARISON
// ============================================================

function isCloseSpelling(first, second) {

  const a = key(first);

  const b = key(second);

  if (!a || !b) {
    return false;
  }

  if (a === b) {
    return true;
  }

  if (

    Math.min(a.length, b.length) < 4 ||

    Math.abs(a.length - b.length) > 1

  ) {

    return false;

  }

  let index = 0;

  while (

    index < a.length &&

    a[index] === b[index]

  ) {

    index++;

  }

  // Missing or additional character.

  if (a.length !== b.length) {

    return a.length > b.length

      ? a.slice(index + 1) === b.slice(index)

      : a.slice(index) === b.slice(index + 1);

  }

  // Incorrect character or adjacent transposition.

  return (

    a.slice(index + 1) === b.slice(index + 1)

    ||

    (

      a[index] === b[index + 1] &&

      a[index + 1] === b[index] &&

      a.slice(index + 2) === b.slice(index + 2)

    )

  );

}

// ============================================================
// STANDARD RESULT
// ============================================================

function result(status, message, extra = {}) {

  return {

    status,

    message,

    matched: status === "matched",

    requiresClarification: status === "clarify",

    player: null,

    options: [],

    total: 0,

    matchType: null,

    ...extra,

  };

}

// ============================================================
// RESOLVE PLAYER FROM AVAILABLE RECORDS
// ============================================================

function resolveCandidates(input, records) {

  if (

    !key(input) ||

    input.length > 80

  ) {

    return result(

      "invalid",

      "Enter a valid player name."

    );

  }

  if (!Array.isArray(records)) {

    throw new TypeError(
      "Player records must be an array"
    );

  }

  const query = key(input);

  const target = aliases.get(query);

  const players = uniquePlayers(records);

  const groups = [

    [], // Registry ID
    [], // Exact name and alias
    [], // First name or surname
    [], // Spelling suggestions

  ];

  for (const player of players) {

    const name = key(player.playerName);

    const full = key(
      getDisplayName(player.playerName)
    );

    // Priority 1 - Registry ID

    if (player.playerId === input.trim()) {

      groups[0].push(player);

    }

    // Priority 2 - Exact name and aliases

    else if (

      name === query ||

      name === target

    ) {

      groups[1].push(player);

    }

    // Priority 3 - First name or surname

    else if (

      query.length >= 3 &&

      (name + " " + full)
        .split(" ")
        .includes(query)

    ) {

      groups[2].push(player);

    }

    // Priority 4 - Spelling suggestions

    else if (

      [

        name,

        full,

        name.split(" ").at(-1)

      ].some(form =>

        isCloseSpelling(query, form)

      )

    ) {

      groups[3].push(player);

    }

  }

  const index = groups.findIndex(
    group => group.length > 0
  );

  if (index < 0) {

    return result(

      "not_found",

      "No matching player in this competition and season."

    );

  }

  const options = groups[index]

    .slice(0, 8)

    .map(player => ({

      playerId: player.playerId,

      playerName: player.playerName,

      displayName: getDisplayName(
        player.playerName
      ),

      team: player.team?.name || null,

    }));

  const total = groups[index].length;

  const player = options[0];

  if (total === 1 && index < 3) {

    const matchTypes = [

      "registry_id",

      key(player.playerName) === query

        ? "exact_name"

        : "alias",

      "unique_name_part",

    ];

    return result(

      "matched",

      "Matched " + player.displayName,

      {

        player,

        total,

        matchType: matchTypes[index],

      }

    );

  }

  const lines = [

    total === 1

      ? "Did you mean this player?"

      : "Which player do you mean?",

    ...options.map((option, position) =>

      (position + 1) +

      ". " +

      option.displayName +

      " (" +

      (option.team || option.playerId) +

      ")"

    ),

  ];

  if (total > options.length) {

    lines.push(
      "More matching players are available. Enter a more specific name."
    );

  }

  return result(

    "clarify",

    lines.join("\n"),

    {

      options,

      total,

      matchType: index === 3

        ? "spelling_suggestion"

        : "ambiguous_name",

    }

  );

}

// ============================================================
// MONGODB COMPETITION PLAYER LOOKUP
// ============================================================

async function resolvePlayer(input, options = {}) {

  if (

    !key(input) ||

    input.length > 80

  ) {

    return result(

      "invalid",

      "Enter a valid player name."

    );

  }

  const {

    competitionId,

    season,

  } = options || {};

  if (

    typeof competitionId !== "string" ||

    !competitionId.trim() ||

    competitionId.length > 300 ||

    !(

      typeof season === "string" ||

      Number.isFinite(season)

    ) ||

    !String(season).trim() ||

    String(season).length > 40

  ) {

    return result(

      "scope_required",

      "Choose a competition and season."

    );

  }

  const records = await Stats.find({

    competitionId: competitionId.trim(),

    season: String(season).trim(),

  })

    .select("playerId playerName team.name -_id")

    .sort({

      playerName: 1,

      playerId: 1,

    })

    .lean();

  if (!records.length) {

    return result(

      "empty_scope",

      "No player records for this competition and season."

    );

  }

  return resolveCandidates(

    input,

    records

  );

}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {

  normalizeName,

  getDisplayName,

  isCloseSpelling,

  uniquePlayers,

  resolveCandidates,

  resolvePlayer,

};
