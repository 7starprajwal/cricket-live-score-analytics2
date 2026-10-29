"use strict";

/**
 * Name matching between CricAPI full names ("Virat Kohli") and the
 * dataset's abbreviated names ("V Kohli", "SS Iyer"). Pure functions,
 * no database.
 */

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function nameParts(name) {
  return String(name || "")
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .filter(Boolean);
}

/**
 * "Virat Kohli" -> "V Kohli"; "Dipendra Singh Airee" -> "DS Airee".
 * Returns "" for a single word, which cannot be abbreviated.
 */
function abbreviate(name) {
  const parts = nameParts(name);
  if (parts.length < 2) return "";

  const surname = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((word) => word[0].toUpperCase())
    .join("");

  return `${initials} ${surname}`;
}

/** Case-insensitive, whole-string patterns. `abbreviated` may be null. */
function buildNamePatterns(name) {
  const clean = nameParts(name).join(" ");
  if (!clean) return { exact: null, abbreviated: null };

  const short = abbreviate(clean);

  return {
    exact: new RegExp(`^${escapeRegex(clean)}$`, "i"),
    abbreviated: short ? new RegExp(`^${escapeRegex(short)}$`, "i") : null,
  };
}

/**
 * Broad database pattern for the last-resort lookup: 1 to 4 initials
 * followed by the surname. The first-initial rule is applied afterwards
 * by firstInitialMatches(). Null when the name has fewer than two words.
 */
function surnameOnlyPattern(name) {
  const parts = nameParts(name);
  if (parts.length < 2) return null;

  const surname = parts[parts.length - 1];
  return new RegExp(`^[a-z]{1,4} ${escapeRegex(surname)}$`, "i");
}

/**
 * True when the dataset name is "<initials> <surname>" with the same
 * single-word surname, and its initials start with the first letter of
 * the provider's first name. "SS Iyer" matches "Shreyas Iyer";
 * "A Iyer" does not.
 */
function firstInitialMatches(datasetName, fullName) {
  const full = nameParts(fullName);
  const data = nameParts(datasetName);

  if (full.length < 2 || data.length !== 2) return false;
  if (!/^[A-Za-z]{1,4}$/.test(data[0])) return false;

  const sameSurname =
    data[1].toLowerCase() === full[full.length - 1].toLowerCase();

  return (
    sameSurname &&
    data[0][0].toUpperCase() === full[0][0].toUpperCase()
  );
}

module.exports = {
  abbreviate,
  buildNamePatterns,
  surnameOnlyPattern,
  firstInitialMatches,
  escapeRegex,
};