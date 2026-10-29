/**
 * Scorecard helpers: innings totals and innings team names.
 * Pure JavaScript (no React or API imports) so Node can test it.
 *
 * Totals are NEVER calculated by adding up batting rows. They come from
 * the provider's innings totals, or from the provider's match `score`
 * list matched by the innings label. Otherwise they are unavailable.
 */

const INNINGS_SUFFIX = /\s*inning[s]?\s*\d*\s*$/i;

const labelOf = (innings) => innings?.innings ?? innings?.inning ?? "";

const labelKey = (label) =>
  String(label || "").trim().toLowerCase().replace(/\s+/g, " ");

function teamKey(name) {
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/^hong kong,?\s*china$/, "hong kong");
}

export function cleanInningsLabel(label) {
  return String(label || "").replace(INNINGS_SUFFIX, "").trim();
}

export function inningsNumber(label) {
  const found = String(label || "").match(/inning[s]?\s*(\d+)/i);
  return found ? Number(found[1]) : null;
}

const hasValue = (value) =>
  value !== null && value !== undefined && value !== "";

/**
 * Verified total for one innings, or null.
 * 1) the innings' own provider totals, if they hold runs
 * 2) the provider's match score entry with the same innings label
 */
export function findInningsTotal(innings, matchScores = []) {
  const own = innings?.totals;

  if (own && hasValue(own.runs)) {
    return {
      runs: Number(own.runs),
      wickets: hasValue(own.wickets) ? Number(own.wickets) : null,
      overs: hasValue(own.overs) ? String(own.overs) : "",
      source: "innings",
    };
  }

  const key = labelKey(labelOf(innings));
  if (!key) return null;

  const found = (Array.isArray(matchScores) ? matchScores : []).find(
    (score) => labelKey(score?.innings) === key && hasValue(score?.runs)
  );

  if (!found) return null;

  return {
    runs: Number(found.runs),
    wickets: hasValue(found.wickets) ? Number(found.wickets) : null,
    overs: hasValue(found.overs) ? String(found.overs) : "",
    source: "match",
  };
}

export function formatInningsTotal(total) {
  if (!total) return "";

  const wickets = hasValue(total.wickets) ? `/${total.wickets}` : "";
  const overs = hasValue(total.overs) ? ` (${total.overs} ov)` : "";

  return `${total.runs}${wickets}${overs}`;
}

/**
 * Names the batting team of each innings.
 * - A label naming exactly one team gives that team.
 * - The provider often writes the other team's innings as "A,B Inning N".
 *   Those are given to the only team without a clean label, and marked
 *   `inferred`, but only when it is unambiguous (two teams, every
 *   leftover label names both, and the count fits the format).
 * - Anything else keeps the provider's own label, never a guess.
 */
export function resolveInningsTeams(inningsList = [], teams = [], matchType = "") {
  const list = Array.isArray(inningsList) ? inningsList : [];
  const names = Array.isArray(teams) ? teams : [];
  const keys = names.map(teamKey);

  const rows = list.map((innings, index) => {
    const label = labelOf(innings);
    const clean = cleanInningsLabel(label);
    const teamIndex = keys.indexOf(teamKey(clean));
    const parts = clean.split(",").map(teamKey).filter(Boolean);

    const combined =
      keys.length === 2 &&
      keys[0] !== keys[1] &&
      parts.length === 2 &&
      keys.every((key) => parts.includes(key));

    return { index, label, clean, teamIndex, combined };
  });

  const exactTeams = new Set(
    rows.filter((row) => row.teamIndex >= 0).map((row) => row.teamIndex)
  );
  const leftovers = rows.filter((row) => row.teamIndex < 0);
  const cap = matchType === "test" ? 2 : 1;

  let inferredTeam = -1;

  if (
    keys.length === 2 &&
    leftovers.length > 0 &&
    leftovers.every((row) => row.combined) &&
    leftovers.length <= cap
  ) {
    const missing = [0, 1].filter((i) => !exactTeams.has(i));
    if (missing.length === 1) inferredTeam = missing[0];
  }

  return rows.map((row) => {
    const number = inningsNumber(row.label) ?? row.index + 1;

    if (row.teamIndex >= 0) {
      return { name: names[row.teamIndex], inferred: false, number };
    }

    if (row.combined && inferredTeam >= 0) {
      return { name: names[inferredTeam], inferred: true, number };
    }

    return {
      name: row.clean || `Innings ${row.index + 1}`,
      inferred: false,
      number,
    };
  });
}