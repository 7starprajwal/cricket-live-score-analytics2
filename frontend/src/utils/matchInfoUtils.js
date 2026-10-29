/**
 * Match Information helpers. Pure JavaScript (no React or API imports).
 * Everything here is derived from fields the provider really sent:
 * the match name, tossWinner / tossChoice, and the scorecard.
 * Nothing is invented; missing values come back empty.
 */

import { resolveInningsTeams } from "./scorecardUtils.js";

const COMMA_MARK = "\u0001";

/**
 * "A vs B, 1st Match, Group A, Some Cup, 2026"
 *   -> { stage: "1st Match, Group A", series: "Some Cup, 2026" }
 * Needs teams + stage + series; otherwise both are empty.
 */
export function parseMatchTitle(name) {
  const parts = String(name || "")
    .replace(/Hong Kong, China/gi, `Hong Kong${COMMA_MARK} China`)
    .split(",")
    .map((part) => part.replace(COMMA_MARK, ",").trim())
    .filter(Boolean);

  if (parts.length < 3) return { stage: "", series: "" };

  let seriesStart = parts.length - 1;

  if (/^\d{4}(-\d{2,4})?$/.test(parts[seriesStart]) && parts.length >= 4) {
    seriesStart -= 1;
  }

  return {
    stage: parts.slice(1, seriesStart).join(", "),
    series: parts.slice(seriesStart).join(", "),
  };
}

const sameName = (a, b) =>
  String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

/**
 * Toss details from the provider's tossWinner / tossChoice.
 * `battingFirst` is only set when it follows from those two fields.
 */
export function describeToss(match, teams = []) {
  const rawWinner = String(match?.tossWinner ?? "").trim();
  const rawChoice = String(match?.tossChoice ?? "").trim().toLowerCase();

  if (!rawWinner) {
    return {
      available: false,
      winner: "",
      decision: "",
      battingFirst: "",
      text: "",
    };
  }

  const winnerIndex = teams.findIndex((team) => sameName(team, rawWinner));
  const winner = winnerIndex >= 0 ? teams[winnerIndex] : rawWinner;

  let decision = "";
  if (rawChoice === "bat") decision = "bat";
  else if (rawChoice === "bowl" || rawChoice === "field") decision = "bowl";

  let battingFirst = "";
  if (decision === "bat") {
    battingFirst = winner;
  } else if (decision === "bowl" && winnerIndex >= 0 && teams.length === 2) {
    battingFirst = teams[1 - winnerIndex];
  }

  const text = decision
    ? `${winner} won the toss and chose to ${decision === "bat" ? "bat" : "bowl"}`
    : `${winner} won the toss`;

  return { available: true, winner, decision, battingFirst, text };
}

/**
 * Players who appear in the scorecard, grouped by team.
 * Batters belong to the batting team of their innings, bowlers to the
 * other team. Only innings whose team is certain are used. This is NOT
 * a Playing XI: it lists who has batted or bowled so far.
 */
export function playersFromScorecard(scorecard = [], teams = [], matchType = "") {
  if (!Array.isArray(scorecard) || teams.length !== 2) return [];

  const resolved = resolveInningsTeams(scorecard, teams, matchType);

  const groups = teams.map((name) => ({ name, players: new Map() }));

  const add = (teamIndex, ref, patch) => {
    const name = typeof ref?.name === "string" ? ref.name.trim() : "";
    if (!name) return;

    const key = ref.id || name.toLowerCase();
    const map = groups[teamIndex].players;
    const existing = map.get(key) || {
      id: ref.id || "",
      name,
      batted: false,
      bowled: false,
      atCrease: false,
    };

    map.set(key, { ...existing, ...Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value)
    ) });
  };

  scorecard.forEach((innings, i) => {
    const battingIndex = teams.findIndex((team) =>
      sameName(team, resolved[i]?.name)
    );
    if (battingIndex < 0) return;

    const bowlingIndex = 1 - battingIndex;

    for (const batter of innings?.batting || []) {
      const text = String(batter?.dismissalText || "").trim().toLowerCase();
      add(battingIndex, batter, { batted: true, atCrease: text === "batting" });
    }

    for (const bowler of innings?.bowling || []) {
      add(bowlingIndex, bowler, { bowled: true });
    }
  });

  return groups.map((group) => ({
    name: group.name,
    players: Array.from(group.players.values()),
  }));
}