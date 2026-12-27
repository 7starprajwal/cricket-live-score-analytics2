/**
 * Shared match helpers: one source of truth for live state, score
 * assignment, merging, filtering, counting and start-time display.
 * Pure JavaScript with no React or API imports, so it can be unit-tested
 * with Node directly.
 *
 * Live state is derived from the provider's raw fields. The scheduled
 * date alone NEVER makes a match live.
 *
 * Times: the backend stores the start INSTANT (UTC). It is converted to
 * Indian Standard Time only here, for display, with the IANA timezone
 * "Asia/Kolkata". No hours are ever added by hand.
 */

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Data not refreshed for this long is shown as "last known", not live.
export const DATA_STALE_AFTER_MS = 2 * HOUR_MS;

// A "not started" match whose scheduled time passed by more than this
// is flagged as unverified instead of upcoming.
const NOT_STARTED_GRACE_MS = 6 * HOUR_MS;

// Longest plausible duration per format. Past it, a match that is still
// flagged started-and-not-ended is treated as stale, not live.
const LIVE_WINDOW_MS = {
  test: 6 * DAY_MS,
  odi: 2 * DAY_MS,
  t20: DAY_MS,
  unknown: 2 * DAY_MS,
};

export const CATEGORY_FILTERS = [
  { value: "all", label: "All Matches" },
  { value: "international", label: "International Matches" },
  { value: "other", label: "Other Matches" },
];

export const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "upcoming", label: "Upcoming" },
  { value: "completed", label: "Completed" },
  { value: "review", label: "Needs refresh" },
];

export const STATE_META = {
  live: {
    label: "Live",
    badge: "border-red-100 bg-red-50 text-red-700",
  },
  upcoming: {
    label: "Upcoming",
    badge: "border-emerald-100 bg-emerald-50 text-emerald-700",
  },
  completed: {
    label: "Completed",
    badge: "border-slate-200 bg-slate-100 text-slate-600",
  },
  stale: {
    label: "Last known live",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
  },
  unknown: {
    label: "Unverified",
    badge: "border-slate-300 bg-white text-slate-500",
  },
};

// The provider sometimes drops the space between words ("wonby",
// "No resultdue to rain"), so the spaces inside these phrases are optional.
const RESULT_RE =
  /\b(won ?by|won ?via|won ?on|won the match|match drawn|match tied|match abandoned|abandoned|no ?result|cancelled|canceled|forfeit|walkover|awarded)/;

const IN_PROGRESS_RE =
  /\b(day \d+|stumps|lunch|tea|drinks|innings break|session|needs? \d+|trails?|leads?|opt(ed)? to (bat|bowl|field)|elected to (bat|bowl|field)|won the toss|rain|bad light|delayed|interrupted|in progress|live|break)\b/;

const NOT_STARTED_RE =
  /\b(starts? (at|in|on)|not started|yet to (begin|start)|scheduled|match starts)\b/;

// "Match starts at Oct 18, 03:15 GMT"
const ANNOUNCED_START_RE =
  /starts?\s+at\s+([a-z]{3,9})\s+(\d{1,2}),?\s+(\d{1,2}):(\d{2})\s*gmt/i;

const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

// "2026-10-17T06:00:00" with no timezone suffix = GMT/UTC from the provider.
const NAIVE_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/* =========================================================
   GENERIC HELPERS
========================================================= */

/** Returns epoch milliseconds, or null. Zone-less date-times are UTC. */
function parseTime(value) {
  if (value === null || value === undefined || value === "") return null;

  let input = value;

  if (typeof input === "string") {
    const text = input.trim();
    input = NAIVE_DATE_TIME.test(text)
      ? `${text.replace(" ", "T")}Z`
      : text;
  }

  const time = new Date(input).getTime();
  return Number.isNaN(time) ? null : time;
}

export function formatAge(ms) {
  const safe = Math.max(0, Number(ms) || 0);
  const minutes = Math.floor(safe / 60000);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function extractMatches(response) {
  const root = response?.data ?? response;

  const candidates = [
    root?.matches,
    root?.matchList,
    root?.data?.matches,
    root?.data?.matchList,
    root?.result?.matches,
  ];

  const fromKnownKeys = candidates.find(Array.isArray);
  if (fromKnownKeys) return fromKnownKeys;

  return Array.isArray(root?.data) ? root.data : [];
}

export function getMatchId(match) {
  const id = match?.matchId ?? match?.id ?? match?._id ?? match?.match_id;
  if (id !== undefined && id !== null && id !== "") return String(id);
  return `${match?.name || "match"}|${match?.dateTimeGMT || match?.date || ""}`;
}

const COMMA_MARK = "\u0001";

/** Lower-cased comparison key. "Hong Kong, China" and "Hong Kong" match. */
function teamKey(name) {
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/^hong kong,?\s*china$/, "hong kong");
}

function teamsFromName(name) {
  const head = String(name || "")
    .replace(/Hong Kong, China/gi, `Hong Kong${COMMA_MARK} China`)
    .split(",")[0];

  const found = head.match(/^(.+?)\s+vs\.?\s+(.+)$/i);
  if (!found) return [];

  return [found[1], found[2]].map((team) =>
    team.replace(COMMA_MARK, ",").trim()
  );
}

export function getTeams(match) {
  const names =
    Array.isArray(match?.teams) && match.teams.length
      ? match.teams.map((team) =>
          typeof team === "string" ? team : team?.name || "Team"
        )
      : match?.teamInfo?.map((team) => team?.name).filter(Boolean) ?? [];

  if (names.length < 2) {
    const parsed = teamsFromName(match?.name);
    if (parsed.length === 2) return parsed;
  }

  return names;
}

export function getMatchTypeLabel(type) {
  if (!type) return "CRICKET";

  const labels = { test: "TEST", odi: "ODI", t20: "T20", t10: "T10" };
  return labels[String(type).toLowerCase()] || String(type).toUpperCase();
}

/* =========================================================
   START TIME (IST)
========================================================= */

export const IST_TIME_ZONE = "Asia/Kolkata";

const ISTFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: IST_TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const UTCDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

function partsToObject(parts) {
  const result = {};
  for (const part of parts) result[part.type] = part.value;
  return result;
}

/**
 * Formats an instant in IST, for example "17 Oct 2026, 11:30 AM IST".
 * Returns "" when the value is not a valid date-time.
 */
export function formatIst(value) {
  const time = parseTime(value);
  if (time === null) return "";

  const p = partsToObject(ISTFormatter.formatToParts(new Date(time)));
  const period = String(p.dayPeriod || "").toUpperCase();

  return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} ${period} IST`;
}

/**
 * Start time of a match, always in IST. A date-only value has no time of
 * day, so none is invented for it.
 */
export function formatMatchDate(match) {
  const formatted = formatIst(match?.dateTimeGMT);
  if (formatted) return formatted;

  const dateOnly = String(match?.date ?? "").trim();

  if (DATE_ONLY.test(dateOnly)) {
    const date = new Date(`${dateOnly}T00:00:00Z`);

    if (!Number.isNaN(date.getTime())) {
      const p = partsToObject(UTCDateFormatter.formatToParts(date));
      return `${p.day} ${p.month} ${p.year} (time not provided)`;
    }
  }

  return "Date unavailable";
}

/**
 * The start time written in the provider's status line, for example
 * "Match starts at Oct 18, 03:15 GMT". The year comes from the match's
 * own date. Returns epoch milliseconds, or null when the status has no
 * such line or it is more than 3 days away from the match date.
 */
export function getAnnouncedStart(match) {
  const found = String(match?.status ?? "").match(ANNOUNCED_START_RE);
  if (!found) return null;

  const month = MONTHS[found[1].slice(0, 3).toLowerCase()];
  const day = Number(found[2]);
  const hour = Number(found[3]);
  const minute = Number(found[4]);

  if (month === undefined || hour > 23 || minute > 59 || day < 1 || day > 31) {
    return null;
  }

  const reference = parseTime(match?.dateTimeGMT) ?? parseTime(match?.date);
  if (reference === null) return null;

  const year = new Date(reference).getUTCFullYear();
  const time = Date.UTC(year, month, day, hour, minute);

  if (Number.isNaN(time) || Math.abs(time - reference) > 3 * DAY_MS) {
    return null;
  }

  return time;
}

/* =========================================================
   LIVE STATE
========================================================= */

/**
 * Returns { state, reason, conflicting }.
 * state: "live" | "upcoming" | "completed" | "stale" | "unknown"
 */
export function getLiveState(match = {}, { now = Date.now() } = {}) {
  const status = String(match.status ?? "").toLowerCase();
  const started = match.matchStarted === true;
  const notStarted = match.matchStarted === false;
  const ended = match.matchEnded === true;

  const hasResult = RESULT_RE.test(status);
  const inProgress = IN_PROGRESS_RE.test(status);

  const type = ["test", "odi", "t20"].includes(match.matchType)
    ? match.matchType
    : "unknown";

  const startTime = parseTime(match.dateTimeGMT) ?? parseTime(match.date);
  const lastSeen =
    parseTime(match.lastSeenAt) ?? parseTime(match.lastSyncedAt);

  const done = (state, reason, conflicting = false) => ({
    state,
    reason,
    conflicting,
  });

  if (hasResult) {
    return done("completed", "The provider's status text reports a result");
  }

  if (ended && !inProgress) {
    return done("completed", "The provider reports the match has ended");
  }

  // The provider flagged the match as ended, yet its own status text
  // describes play in progress. Both are shown to the user.
  const conflicting = ended && inProgress;

  // The provider flags the match as started, but its status is still the
  // pre-match line ("Match starts at ...") and no score exists yet.
  const announced = getAnnouncedStart(match);
  const hasScores = Array.isArray(match.score) && match.score.length > 0;
  const preMatchLine = started && !ended && announced !== null && !hasScores;

  if (preMatchLine && now < announced) {
    return done(
      "upcoming",
      `The provider flags this match as started, but its status says it starts at ${formatIst(announced)}`,
      true
    );
  }

  if (started || conflicting) {
    const effectiveStart = preMatchLine ? announced : startTime;

    if (effectiveStart !== null && now - effectiveStart > LIVE_WINDOW_MS[type]) {
      return done(
        "stale",
        `Started ${formatAge(now - effectiveStart)} and the provider has not reported a result`,
        conflicting
      );
    }

    if (lastSeen !== null && now - lastSeen > DATA_STALE_AFTER_MS) {
      return done(
        "stale",
        `Provider data last refreshed ${formatAge(now - lastSeen)}`,
        conflicting
      );
    }

    if (preMatchLine) {
      return done(
        "live",
        `The scheduled start (${formatIst(announced)}) has passed. The provider flags the match as started, but its status still shows the pre-match line and no score has been reported yet`,
        true
      );
    }

    if (conflicting) {
      return done(
        "live",
        "The provider marks this match as ended, but its status text shows play in progress",
        true
      );
    }

    return done(
      "live",
      inProgress
        ? "Started, not ended, and the status shows play in progress"
        : "The provider reports started and not ended (status text not recognised)"
    );
  }

  if (notStarted) {
    if (startTime !== null && now - startTime > NOT_STARTED_GRACE_MS) {
      return done(
        "unknown",
        "The scheduled start has passed but the provider says the match has not started"
      );
    }

    return done("upcoming", "The provider reports the match has not started");
  }

  if (NOT_STARTED_RE.test(status)) {
    return done("upcoming", "The status text says the match has not started");
  }

  return done("unknown", "The provider data is not enough to tell the match state");
}

export function getCategory(match) {
  return match?.category === "international" ? "international" : "other";
}

/** Returns NEW objects; the inputs are never mutated. */
export function annotateMatches(matches = [], { now = Date.now() } = {}) {
  return matches
    .filter((match) => match && typeof match === "object")
    .map((match) => {
      const live = getLiveState(match, { now });

      return {
        ...match,
        category: getCategory(match),
        categoryConfidence: match.category
          ? match.categoryConfidence
          : "low",
        liveState: live.state,
        liveReason: live.reason,
        liveConflicting: live.conflicting,
      };
    });
}

/* =========================================================
   MERGE, FILTER, COUNT, SORT
========================================================= */

/**
 * Provider data wins over stored data. Provider rows are stamped with the
 * time the provider response was fetched; stored-only rows keep the time
 * they were last synced, so old rows are visible as stale.
 */
export function mergeMatches(
  databaseMatches = [],
  providerMatches = [],
  { providerFetchedAt = null } = {}
) {
  const map = new Map();

  databaseMatches.forEach((match) => {
    if (!match || typeof match !== "object") return;
    map.set(getMatchId(match), {
      ...match,
      lastSeenAt: match.lastSyncedAt ?? null,
    });
  });

  providerMatches.forEach((match) => {
    if (!match || typeof match !== "object") return;

    const key = getMatchId(match);
    const previous = map.get(key) || {};
    const seen = match.lastSeenAt ?? match.lastSyncedAt ?? providerFetchedAt;
    if (Date.parse(previous.lastSeenAt) > Date.parse(seen)) return;

    map.set(key, {
      ...previous,
      ...match,
      teams: match.teams?.length ? match.teams : previous.teams,
      teamInfo: match.teamInfo?.length ? match.teamInfo : previous.teamInfo,
      score: match.score?.length ? match.score : previous.score,
      lastSeenAt: seen ?? previous.lastSeenAt ?? null,
    });
  });

  return Array.from(map.values());
}

export function statusGroup(state) {
  if (state === "live" || state === "upcoming" || state === "completed") {
    return state;
  }
  return "review";
}

export function filterMatches(list = [], { category = "all", status = "all" } = {}) {
  return list.filter(
    (match) =>
      (category === "all" || match.category === category) &&
      (status === "all" || statusGroup(match.liveState) === status)
  );
}

/**
 * Faceted counts: category counts respect the selected status, and status
 * counts respect the selected category, so every number matches what the
 * user would see after clicking it.
 */
export function countMatches(list = [], { category = "all", status = "all" } = {}) {
  const inStatus = filterMatches(list, { status });
  const inCategory = filterMatches(list, { category });

  const countState = (group) =>
    inCategory.filter((match) => statusGroup(match.liveState) === group)
      .length;

  return {
    category: {
      all: inStatus.length,
      international: inStatus.filter((m) => m.category === "international")
        .length,
      other: inStatus.filter((m) => m.category === "other").length,
    },
    status: {
      all: inCategory.length,
      live: countState("live"),
      upcoming: countState("upcoming"),
      completed: countState("completed"),
      review: countState("review"),
    },
  };
}

const STATE_RANK = { live: 0, upcoming: 1, completed: 2, stale: 3, unknown: 4 };

export function sortMatches(list = []) {
  const time = (match) =>
    parseTime(match.dateTimeGMT) ?? parseTime(match.date) ?? 0;

  return [...list].sort((a, b) => {
    const rank =
      (STATE_RANK[a.liveState] ?? 5) - (STATE_RANK[b.liveState] ?? 5);
    if (rank !== 0) return rank;

    if (a.liveState === "live" && a.category !== b.category) {
      return a.category === "international" ? -1 : 1;
    }

    return a.liveState === "upcoming"
      ? time(a) - time(b)
      : time(b) - time(a);
  });
}

/** Groups an already-sorted list by series; international series first. */
export function groupBySeries(list = []) {
  const map = new Map();

  for (const match of list) {
    const title = match.seriesName || "Other fixtures";
    if (!map.has(title)) map.set(title, { key: title, title, matches: [] });
    map.get(title).matches.push(match);
  }

  return Array.from(map.values())
    .map((group) => ({
      ...group,
      international: group.matches.some((m) => m.category === "international"),
    }))
    .sort(
      (a, b) =>
        Number(b.international) - Number(a.international) ||
        b.matches.length - a.matches.length
    );
}

/* =========================================================
   SCORES
========================================================= */

function inningsLabel(value) {
  return String(value || "")
    .replace(/\s*inning[s]?\s*\d*\s*$/i, "")
    .trim()
    .toLowerCase();
}

/**
 * A score is assigned to a team when its innings label names exactly that
 * team. The provider often labels one team's innings correctly and the
 * other's as "TeamA,TeamB Inning N". Those combined labels are assigned
 * by elimination ONLY when all of these hold:
 *   - exactly two teams, and every leftover label names both of them
 *   - exactly one team has no clean-labelled innings
 *   - the leftovers fit in that team's innings limit (2 Test, 1 otherwise)
 * Such scores are returned in `inferred` so the UI can mark them.
 * Anything else stays unassigned, never guessed.
 */
export function getTeamScores(match) {
  const teams = getTeams(match);
  const scores = Array.isArray(match?.score) ? match.score : [];
  const keys = teams.map(teamKey);

  const items = scores.map((score, index) => ({
    score,
    index,
    key: teamKey(inningsLabel(score?.innings)),
  }));

  const exactFor = keys.map((key) => items.filter((item) => item.key === key));
  const rest = items.filter((item) => !keys.includes(item.key));

  const isCombined = (item) => {
    const parts = inningsLabel(item.score?.innings)
      .split(",")
      .map(teamKey)
      .filter(Boolean);

    return (
      keys.length === 2 &&
      keys[0] !== keys[1] &&
      parts.length === 2 &&
      keys.every((key) => parts.includes(key))
    );
  };

  let inferredIndex = -1;

  if (keys.length === 2 && rest.length > 0 && rest.every(isCombined)) {
    const empty = exactFor
      .map((list, i) => (list.length === 0 ? i : -1))
      .filter((i) => i >= 0);
    const cap = match?.matchType === "test" ? 2 : 1;

    if (empty.length === 1 && rest.length <= cap) inferredIndex = empty[0];
  }

  return {
    teams: teams.map((name, i) => {
      const exact = exactFor[i] || [];
      const inferred = i === inferredIndex ? rest : [];

      return {
        name,
        innings: exact.map((item) => item.score),
        inferred: inferred.map((item) => item.score),
        allInnings: [...exact, ...inferred]
          .sort((a, b) => a.index - b.index)
          .map((item) => item.score),
      };
    }),
    unassigned: (inferredIndex >= 0 ? [] : rest).map((item) => item.score),
    hasScores: scores.length > 0,
  };
}

export function formatScore(score) {
  if (!score || score.runs === null || score.runs === undefined) return "—";

  const wickets =
    score.wickets !== null && score.wickets !== undefined
      ? `/${score.wickets}`
      : "";
  const overs =
    score.overs !== null && score.overs !== undefined && score.overs !== ""
      ? ` ${score.overs} ov`
      : "";

  return `${score.runs}${wickets}${overs}`;
}

export function getTeamScoreText(entry, parts, state) {
  if (state === "upcoming") return "";

  const list = entry.allInnings ?? entry.innings ?? [];
  if (list.length > 0) return list.map(formatScore).join(" & ");

  if (state === "live" && parts.hasScores && parts.unassigned.length === 0) {
    return "Yet to bat";
  }

  return "—";
}

/* =========================================================
   PROVIDER NOTICE
========================================================= */

export function getProviderNotice(payload) {
  if (!payload) return "";
  if (payload.warning) return payload.warning;

  if (payload.stale || payload.providerUnavailable) {
    return "The live provider is unavailable. Showing the last known data.";
  }

  return "";
}