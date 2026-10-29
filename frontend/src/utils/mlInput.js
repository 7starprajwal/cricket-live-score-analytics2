/**
 * Builds the request for the match-prediction endpoint from the state
 * the match page already holds. Pure JavaScript, no React or API imports.
 * Nothing is guessed: if a required value is missing, `ready` is false
 * and `reason` says why.
 */

const hasValue = (value) =>
  value !== null && value !== undefined && value !== "";

/** True only when the provider itself says the batter is still batting. */
export const isAtCrease = (batter) =>
  String(batter?.dismissalText ?? batter?.["dismissal-text"] ?? "")
    .trim()
    .toLowerCase() === "batting";

const notReady = (reason) => ({ ready: false, reason });

export function buildPredictionRequest({ match, teams, inningsInfo, isLive }) {
  if (!isLive) {
    return notReady(
      "Predictions are only generated while a match is live, because they need the current innings state."
    );
  }

  const list = Array.isArray(inningsInfo) ? inningsInfo : [];

  let index = -1;

  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (list[i]?.total && hasValue(list[i].total.runs)) {
      index = i;
      break;
    }
  }

  if (index < 0) return notReady("No innings score has been reported yet.");

  const item = list[index];
  const names = Array.isArray(teams) ? teams : [];

  const team = names.find(
    (name) => String(name).toLowerCase() === String(item.title).toLowerCase()
  );

  if (!team || names.length !== 2) {
    return notReady(
      "The batting team of this innings could not be determined from the provider's data."
    );
  }

  const opposition = names.find((name) => name !== team);
  const total = item.total;

  if (!hasValue(total.wickets) || !hasValue(total.overs)) {
    return notReady("The provider's innings total has no wickets or overs.");
  }

  const batters = (item.innings?.batting || [])
    .filter(isAtCrease)
    .map((batter) => ({
      name: batter.name,
      runs: batter.runs,
      balls: batter.balls,
    }));

  const payload = {
    matchType: match?.matchType,
    category: match?.category,
    venue: match?.venue,
    dateTimeGMT: match?.dateTimeGMT,
    teams: names,
    team,
    opposition,
    inningsNumber: index + 1,
    state: {
      runs: Number(total.runs),
      wickets: Number(total.wickets),
      overs: String(total.overs),
    },
    batters,
  };

  const signature = [
    index,
    payload.state.runs,
    payload.state.wickets,
    payload.state.overs,
    ...batters.map((b) => `${b.name}:${b.runs}:${b.balls}`),
  ].join("|");

  return { ready: true, payload, signature };
}