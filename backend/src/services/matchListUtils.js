"use strict";

function matchKey(match) {
  const id = match && (match.id || match.matchId);
  if (id) return String(id);
  return `${match?.name || ""}|${match?.dateTimeGMT || ""}`;
}

/** Merges lists, keeping the FIRST occurrence of each match. */
function mergeUniqueMatches(...lists) {
  const map = new Map();

  for (const list of lists) {
    if (!Array.isArray(list)) continue;

    for (const match of list) {
      if (!match || typeof match !== "object") continue;

      const key = matchKey(match);
      if (!map.has(key)) map.set(key, match);
    }
  }

  return Array.from(map.values());
}

function computeCategoryCounts(matches = []) {
  const counts = { all: 0, international: 0, other: 0, unclassified: 0 };

  for (const match of matches) {
    counts.all += 1;

    if (match?.category === "international") counts.international += 1;
    else if (match?.category === "other") counts.other += 1;
    else counts.unclassified += 1;
  }

  return counts;
}

module.exports = { matchKey, mergeUniqueMatches, computeCategoryCounts };