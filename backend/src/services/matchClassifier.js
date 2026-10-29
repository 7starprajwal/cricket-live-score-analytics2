"use strict";

/**
 * Match classifier.
 *
 * Decides whether a match is "international" or "other" using the match
 * name (which carries the competition), the team names, and fixed rules.
 * Match format (Test/ODI/T20) is NEVER used on its own: domestic
 * first-class and domestic T20 matches use the same formats.
 *
 * Output: { category, confidence, reason }
 *   category   : "international" | "other"
 *   confidence : "high" | "medium" | "low"
 */

const DOMESTIC_COMPETITION_PATTERNS = [
  /\branji\b/, /\bvijay hazare\b/, /\bduleep\b/, /\bsyed mushtaq\b/,
  /\birani (cup|trophy)\b/, /\bdeodhar\b/,
  /\bindian premier league\b/, /\bipl\b/, /\bwpl\b/,
  /\bwomen'?s premier league\b/,
  /\bbig bash\b/, /\bbbl\b/, /\bwbbl\b/,
  /\b(adelaide strikers|perth scorchers|brisbane heat|sydney sixers|sydney thunder|melbourne stars|melbourne renegades|hobart hurricanes)\b/,
  /\bt20 spring\b/,
  /\bsheffield shield\b/, /\bmarsh (one[- ]day )?cup\b/,
  /\bpakistan super league\b/, /\bpsl\b/,
  /\bcaribbean premier league\b/, /\bcpl\b/,
  /\bcounty championship\b/, /\bvitality blast\b/, /\bt20 blast\b/,
  /\bthe hundred\b/, /\bone[- ]day cup\b/,
  /\bsa20\b/, /\bilt20\b/, /\bmajor league cricket\b/, /\bmlc\b/,
  /\blanka premier league\b/, /\blpl\b/,
  /\bbangladesh premier league\b/, /\bbpl\b/,
  /\bsuper smash\b/, /\bplunket shield\b/, /\bford trophy\b/,
  /\bquaid[- ]e[- ]azam\b/, /\bmzansi super league\b/,
];

const NON_SENIOR_PATTERNS = [
  /\bunofficial\b/,
  /\bunder[- ]?\d{2}\b/,
  /\bu-?(1[0-9]|2[0-5])\b/,
  /\bemerging\b/,
  /\bacademy\b/,
  /\bxi\b/,
  /\bengland lions\b/,
  /\bshaheens\b/,
  /\blegends\b/,
];

const WARM_UP_PATTERN = /\b(warm[- ]?up|practice match)\b/;

const STRONG_INTERNATIONAL_PATTERNS = [
  /\bicc\b/, /\bacc\b/, /\bworld cup\b/, /\basia cup\b/,
  /\bchampions trophy\b/, /\bworld test championship\b/, /\bt20i\b/,
  /\bcommonwealth games\b/, /\basian games\b/, /\bolympic/,
];

const TOUR_PATTERN = /\btour of\b/;

// Evaluated only after the international checks, so "ICC World Cricket
// League" is not mistaken for a domestic league.
const GENERIC_DOMESTIC_PATTERNS = [
  /\bleague\b/, /\bclub\b/, /\bcounty\b/, /\bdomestic\b/,
];

const NATIONAL_TEAMS = new Set([
  "india", "australia", "england", "south africa", "new zealand",
  "pakistan", "sri lanka", "bangladesh", "west indies", "afghanistan",
  "ireland", "zimbabwe", "netherlands", "scotland", "nepal", "oman",
  "uae", "united arab emirates", "namibia", "usa", "united states",
  "united states of america", "canada", "papua new guinea",
  "hong kong", "hong kong china", "hong kong, china",
  "kenya", "uganda", "bahrain", "bhutan", "myanmar", "thailand",
  "kuwait", "qatar", "mongolia", "malaysia", "samoa", "singapore",
  "saudi arabia", "jersey", "guernsey", "isle of man", "italy",
  "germany", "denmark", "spain", "austria", "romania", "japan", "china",
  "indonesia", "philippines", "maldives", "cambodia", "vanuatu", "fiji",
  "tanzania", "nigeria", "botswana", "ghana", "rwanda", "malawi",
  "mozambique", "sierra leone", "gambia", "south korea", "croatia",
  "bulgaria", "serbia",
]);

function clean(value) {
  return String(value ?? "").trim();
}

function firstMatch(patterns, text) {
  for (const pattern of patterns) {
    const found = text.match(pattern);
    if (found) return found[0];
  }
  return "";
}

function stripGender(name) {
  return clean(name)
    .toLowerCase()
    .replace(/\s*\((women|men)\)\s*$/, "")
    .replace(/\s+(women'?s?|men'?s?)$/, "")
    .trim();
}

// "Hong Kong, China" contains a comma, which would break comma-based
// splitting of the match name.
function protectCommaNames(text) {
  return clean(text).replace(/Hong Kong, China/gi, "Hong Kong China");
}

function getTeamNames(match) {
  if (Array.isArray(match?.teams)) {
    const names = match.teams
      .map((team) => (typeof team === "string" ? team : team?.name))
      .map(clean)
      .filter(Boolean);

    if (names.length >= 2) return names.slice(0, 2);
  }

  const parsed = protectCommaNames(match?.name)
    .split(",")[0]
    .match(/^(.+?)\s+vs\.?\s+(.+)$/i);

  return parsed ? [clean(parsed[1]), clean(parsed[2])] : [];
}

/**
 * "A, B, 1st Test, Australia tour of South Africa, 2026"
 *   -> "Australia tour of South Africa, 2026"
 */
function parseSeriesName(name) {
  const parts = protectCommaNames(name)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  // teams + stage + series are needed to be confident about the series.
  if (parts.length < 3) return "";

  let series = parts[parts.length - 1];

  if (/^\d{4}(-\d{2,4})?$/.test(series) && parts.length >= 4) {
    series = `${parts[parts.length - 2]}, ${series}`;
  }

  return series;
}

function classifyMatch(match = {}) {
  const lower = clean(match.name).toLowerCase();
  const teams = getTeamNames(match);

  const result = (category, confidence, reason) => ({
    category,
    confidence,
    reason,
  });

  if (!lower && teams.length === 0) {
    return result("other", "low", "No name or team data available");
  }

  const domestic = firstMatch(DOMESTIC_COMPETITION_PATTERNS, lower);
  if (domestic) {
    return result("other", "high", `Domestic competition: ${domestic}`);
  }

  const nonSenior = firstMatch(NON_SENIOR_PATTERNS, lower);
  if (nonSenior) {
    return result(
      "other",
      "high",
      `Non-senior, unofficial, legends or invitation side: ${nonSenior}`
    );
  }

  const aTeam = teams.find((team) => /\s+a$/.test(stripGender(team)));
  if (aTeam) {
    return result("other", "high", `"A" team: ${aTeam}`);
  }

  const bothNational =
    teams.length === 2 &&
    teams.every((team) => NATIONAL_TEAMS.has(stripGender(team)));

  const strong = firstMatch(STRONG_INTERNATIONAL_PATTERNS, lower);

  if (!strong && WARM_UP_PATTERN.test(lower)) {
    return result(
      "other",
      "medium",
      "Warm-up or practice match without an international competition"
    );
  }

  if (strong) {
    return result(
      "international",
      bothNational ? "high" : "medium",
      `International competition: ${strong}`
    );
  }

  if (TOUR_PATTERN.test(lower)) {
    return result(
      "international",
      bothNational ? "high" : "medium",
      "Bilateral tour fixture"
    );
  }

  const generic = firstMatch(GENERIC_DOMESTIC_PATTERNS, lower);
  if (generic) {
    return result("other", "medium", `Domestic or league wording: ${generic}`);
  }

  if (bothNational) {
    return result("international", "medium", "Both teams are national sides");
  }

  return result(
    "other",
    "low",
    "No deciding signal in the available data; defaulted to other"
  );
}

/** Returns a NEW object (cached objects are shared, so never mutate). */
function enrichMatch(match = {}) {
  const classification = classifyMatch(match);

  return {
    ...match,
    seriesName: match.seriesName || parseSeriesName(match.name),
    category: classification.category,
    categoryReason: classification.reason,
    categoryConfidence: classification.confidence,
  };
}

module.exports = {
  classifyMatch,
  enrichMatch,
  parseSeriesName,
  getTeamNames,
};