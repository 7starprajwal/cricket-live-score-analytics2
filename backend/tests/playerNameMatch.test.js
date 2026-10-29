import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Info,
  MapPin,
  RefreshCw,
  Target,
  Trophy,
  Users,
  Zap,
} from "lucide-react";

import {
  getMatchDetails,
  getMatchScorecard,
  getMatchSquad,
} from "../../services/matchService";
import {
  STATE_META,
  formatMatchDate,
  getLiveState,
  getTeamScoreText,
  getTeamScores,
} from "../../utils/matchUtils";
import {
  findInningsTotal,
  formatInningsTotal,
  resolveInningsTeams,
} from "../../utils/scorecardUtils";
import {
  describeToss,
  parseMatchTitle,
  playersFromScorecard,
} from "../../utils/matchInfoUtils";

const unwrap = (response) => {
  let value = response?.data ?? response;

  // Axios response -> API envelope -> endpoint payload
  if (value?.success === true && value.data !== undefined) {
    value = value.data;
  }

  return value;
};

const getMatch = (value) => {
  const data = unwrap(value);
  return data?.match ?? data?.matchInfo ?? data;
};

const getScorecard = (value) => {
  const data = unwrap(value);

  if (Array.isArray(data)) return data;

  return (
    data?.scorecard ??
    data?.scoreCard ??
    data?.innings ??
    data?.data?.scorecard ??
    []
  );
};

const getSquad = (value) => {
  const data = unwrap(value);

  if (Array.isArray(data)) return data;

  return (
    data?.squad ??
    data?.squads ??
    data?.teams ??
    data?.players ??
    []
  );
};

/**
 * A player's display name. Accepts a plain string or a player object
 * ({ name } or a nested { batsman / batter / bowler / player: { name } }).
 * An object is never converted to text, so "[object Object]" cannot appear.
 */
const playerName = (value, depth = 0) => {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";

  for (const key of ["name", "playerName", "fullName", "title"]) {
    if (typeof value[key] === "string" && value[key].trim()) {
      return value[key].trim();
    }
  }

  if (depth < 1) {
    for (const key of ["batsman", "batter", "bowler", "player"]) {
      const nested = playerName(value[key], depth + 1);
      if (nested) return nested;
    }
  }

  return "";
};

const getName = (value) => playerName(value) || "Unknown";

const inningsBatters = (innings) =>
  innings?.batting ?? innings?.batsmen ?? innings?.batters ?? [];

const inningsBowlers = (innings) =>
  innings?.bowling ?? innings?.bowlers ?? [];

const normalizeDismissal = (batter) =>
  batter?.dismissalText ||
  batter?.["dismissal-text"] ||
  batter?.outDesc ||
  batter?.howOut ||
  batter?.dismissal ||
  (batter?.out === false ? "not out" : "");

/**
 * True only when the provider itself says the batter is still batting.
 * This is verified provider text, not a guess.
 */
const isAtCrease = (batter) =>
  String(batter?.dismissalText ?? batter?.["dismissal-text"] ?? "")
    .trim()
    .toLowerCase() === "batting";

const numberOrDash = (value) =>
  typeof value === "number" || typeof value === "string"
    ? value === ""
      ? "—"
      : value
    : "—";

const extrasTotal = (extras) => {
  if (typeof extras === "number") return extras;

  if (extras && typeof extras === "object") {
    const value = extras.total ?? extras.runs ?? extras.run;
    return typeof value === "number" ? value : null;
  }

  return null;
};

const HEADER_BADGE = {
  live: "bg-red-500/15 text-red-300",
  upcoming: "bg-emerald-500/15 text-emerald-300",
  completed: "bg-slate-700 text-slate-200",
  stale: "bg-amber-500/15 text-amber-300",
  unknown: "bg-slate-700 text-slate-300",
};

const PLAY_LABEL = {
  live: "In Play",
  upcoming: "Upcoming",
  completed: "Match Completed",
  stale: "Last known live",
  unknown: "Unverified",
};

const TABS = [
  { id: "scorecard", label: "Scorecard", icon: Trophy },
  { id: "info", label: "Match Information", icon: Info },
  { id: "squads", label: "Squads", icon: Users },
  { id: "commentary", label: "Commentary", icon: Activity },
  { id: "analytics", label: "ML Analytics", icon: BarChart3 },
];

const NOT_PROVIDED = "Not provided by the data source";

/**
 * Player name that opens the player's page when a real id exists.
 * The link carries the provider's id plus the name and team, because the
 * statistics dataset uses different ids and is searched by name.
 */
function PlayerLink({ id, name, team = "", className = "" }) {
  if (!id) return <span className={className}>{name}</span>;

  const query = new URLSearchParams({ name });
  if (team) query.set("team", team);

  return (
    <Link
      to={`/players/${encodeURIComponent(id)}?${query.toString()}`}
      className={`hover:text-emerald-700 hover:underline ${className}`}
    >
      {name}
    </Link>
  );
}

function Metric({ label, value, icon: Icon }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-emerald-50 p-2">
        <Icon size={17} className="text-emerald-700" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
          {value || "Unavailable"}
        </p>
      </div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, description, right }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-700">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1 text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>
      {right}
    </div>
  );
}

/** One labelled fact. A missing value is stated, never hidden or guessed. */
function InfoRow({ label, value, mono = false }) {
  const missing = value === null || value === undefined || value === "";

  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-3 last:border-b-0 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="w-40 shrink-0 text-xs font-bold uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd
        className={`min-w-0 break-words text-sm font-semibold ${
          missing ? "font-medium italic text-slate-400" : "text-slate-800"
        } ${mono && !missing ? "font-mono text-xs" : ""}`}
      >
        {missing ? NOT_PROVIDED : value}
      </dd>
    </div>
  );
}

function InfoCard({ title, icon: Icon, children, note }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-slate-900">
        <span className="rounded-lg bg-emerald-50 p-1.5">
          <Icon size={15} className="text-emerald-700" />
        </span>
        {title}
      </h3>
      <dl>{children}</dl>
      {note && <p className="mt-3 text-xs leading-5 text-slate-400">{note}</p>}
    </section>
  );
}

function TeamLogo({ src, name, size = 40 }) {
  const style = { width: size, height: size };

  if (!src) {
    return (
      <span
        style={style}
        className="flex shrink-0 items-center justify-center rounded-full bg-slate-100"
      >
        <Trophy size={size * 0.45} className="text-slate-400" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      style={style}
      className="shrink-0 rounded-full border border-slate-100 bg-white object-contain"
      onError={(event) => {
        event.currentTarget.style.display = "none";
      }}
      title={name}
    />
  );
}

function EmptyTable({ columns, message }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full min-w-[580px] text-left text-sm">
        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <tr>
            {columns.map((column) => (
              <th key={column} className="px-4 py-3">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td
              colSpan={columns.length}
              className="px-4 py-10 text-center text-sm text-slate-500"
            >
              {message}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function BattingTable({ innings, team, isLive }) {
  const batters = inningsBatters(innings);

  if (!batters.length) {
    return (
      <EmptyTable
        columns={["Batter", "Dismissal", "R", "B", "4s", "6s", "SR"]}
        message="Batting information is unavailable for this innings."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left text-sm">
        <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3">Batter</th>
            <th className="px-4 py-3">Dismissal</th>
            <th className="px-3 py-3 text-right">R</th>
            <th className="px-3 py-3 text-right">B</th>
            <th className="px-3 py-3 text-right">4s</th>
            <th className="px-3 py-3 text-right">6s</th>
            <th className="px-4 py-3 text-right">SR</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {batters.map((batter, index) => {
            const crease = isLive && isAtCrease(batter);

            return (
              <tr
                key={`${batter?.id || getName(batter)}-${index}`}
                className={`transition ${
                  crease
                    ? "bg-emerald-50 hover:bg-emerald-100/70"
                    : "hover:bg-emerald-50/40"
                }`}
              >
                <td className="px-4 py-3 font-bold text-slate-900">
                  <PlayerLink
                    id={batter?.id}
                    name={getName(batter)}
                    team={team}
                  />
                  {batter?.role === "captain" && (
                    <span className="ml-1 text-xs text-slate-400">(c)</span>
                  )}
                  {crease && (
                    <span className="ml-2 rounded-full bg-emerald-700 px-2 py-0.5 align-middle text-[10px] font-bold text-white">
                      At the crease
                    </span>
                  )}
                </td>

                <td className="max-w-64 px-4 py-3 text-xs text-slate-500">
                  {normalizeDismissal(batter) || "—"}
                </td>

                <td className="px-3 py-3 text-right font-extrabold text-slate-900">
                  {numberOrDash(batter.runs ?? batter.r)}
                </td>
                <td className="px-3 py-3 text-right text-slate-600">
                  {numberOrDash(batter.balls ?? batter.b)}
                </td>
                <td className="px-3 py-3 text-right text-slate-600">
                  {numberOrDash(batter.fours ?? batter["4s"])}
                </td>
                <td className="px-3 py-3 text-right text-slate-600">
                  {numberOrDash(batter.sixes ?? batter["6s"])}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-700">
                  {numberOrDash(batter.strikeRate ?? batter.sr)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function BowlingTable({ innings }) {
  const bowlers = inningsBowlers(innings);

  if (!bowlers.length) {
    return (
      <EmptyTable
        columns={["Bowler", "O", "M", "R", "W", "Econ"]}
        message="Bowling information is unavailable for this innings."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[580px] text-left text-sm">
        <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3">Bowler</th>
            <th className="px-3 py-3 text-right">O</th>
            <th className="px-3 py-3 text-right">M</th>
            <th className="px-3 py-3 text-right">R</th>
            <th className="px-3 py-3 text-right">W</th>
            <th className="px-4 py-3 text-right">Econ</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {bowlers.map((bowler, index) => (
            <tr
              key={`${bowler?.id || getName(bowler)}-${index}`}
              className="transition hover:bg-emerald-50/40"
            >
              <td className="px-4 py-3 font-semibold text-slate-900">
                <PlayerLink id={bowler?.id} name={getName(bowler)} />
              </td>
              <td className="px-3 py-3 text-right">
                {numberOrDash(bowler.overs ?? bowler.o)}
              </td>
              <td className="px-3 py-3 text-right text-slate-600">
                {numberOrDash(bowler.maidens ?? bowler.m)}
              </td>
              <td className="px-3 py-3 text-right text-slate-600">
                {numberOrDash(bowler.runs ?? bowler.r)}
              </td>
              <td className="px-3 py-3 text-right font-extrabold text-emerald-700">
                {numberOrDash(bowler.wickets ?? bowler.w)}
              </td>
              <td className="px-4 py-3 text-right font-semibold text-slate-700">
                {numberOrDash(bowler.economy ?? bowler.eco ?? bowler.econ)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InningsCard({ innings, index, title, inferred, total, isLive }) {
  const totalText = formatInningsTotal(total);
  const extras = extrasTotal(innings?.extras);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 bg-slate-950 px-4 py-4 text-white sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
            Innings {index + 1}
          </p>
          <h3 className="mt-1 text-base font-extrabold">
            {title}
            {inferred && (
              <span
                title="The provider labelled this innings with both team names. It is assigned to this team by elimination."
                className="ml-2 cursor-help rounded bg-white/10 px-1.5 py-0.5 align-middle text-[9px] font-bold uppercase text-slate-300"
              >
                inferred
              </span>
            )}
          </h3>
        </div>
        <div className="sm:text-right">
          <p className="text-xs text-slate-400">Innings total</p>
          <p className="mt-1 text-lg font-black text-emerald-300">
            {totalText || "Score unavailable"}
          </p>
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <h4 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <Activity size={16} className="text-emerald-700" />
          Batting
        </h4>

        <BattingTable innings={innings} team={title} isLive={isLive} />

        <h4 className="mb-3 mt-7 flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <Target size={16} className="text-emerald-700" />
          Bowling
        </h4>

        <BowlingTable innings={innings} />

        <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Extras
            </p>
            <p className="mt-1 font-bold text-slate-800">
              {extras === null ? "Not provided" : extras}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total
            </p>
            <p className="mt-1 font-bold text-slate-800">
              {totalText || "Score unavailable"}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Overs
            </p>
            <p className="mt-1 font-bold text-slate-800">
              {numberOrDash(total?.overs)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function TeamPanel({ name, logo, subtitle, badge, children }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="mb-3 flex items-center gap-3 border-b border-slate-100 pb-3">
        <TeamLogo src={logo} name={name} />
        <div className="min-w-0">
          <h3 className="truncate font-extrabold text-slate-900">{name}</h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        {badge && (
          <span className="ml-auto shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold uppercase text-emerald-800">
            {badge}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

export default function MatchDetails() {
  const { matchId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedTab = searchParams.get("tab");
  const tab = TABS.some((item) => item.id === requestedTab)
    ? requestedTab
    : "scorecard";

  const selectTab = useCallback(
    (id) => {
      setSearchParams(id === "scorecard" ? {} : { tab: id }, { replace: true });
    },
    [setSearchParams]
  );

  const [match, setMatch] = useState(null);
  const [scorecard, setScorecard] = useState([]);
  const [squad, setSquad] = useState([]);
  const [activeInnings, setActiveInnings] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [scorecardWarning, setScorecardWarning] = useState("");
  const [scorecardMissing, setScorecardMissing] = useState(false);
  const [squadWarning, setSquadWarning] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadMatch = useCallback(
    async (manual = false) => {
      if (!matchId) {
        setError("No match ID was provided in the URL.");
        setLoading(false);
        return;
      }

      setError("");
      if (manual) setRefreshing(true);

      try {
        const [detailResult, scoreResult, squadResult] =
          await Promise.allSettled([
            getMatchDetails(matchId),
            getMatchScorecard(matchId),
            getMatchSquad(matchId),
          ]);

        if (detailResult.status === "rejected") {
          throw detailResult.reason;
        }

        const matchData = getMatch(detailResult.value);

        if (!matchData || typeof matchData !== "object") {
          throw new Error("The server returned invalid match information.");
        }

        setMatch(matchData);

        if (scoreResult.status === "fulfilled") {
          const innings = getScorecard(scoreResult.value);
          setScorecard(Array.isArray(innings) ? innings : []);
          setScorecardWarning("");
          setScorecardMissing(false);
        } else {
          const reason = String(
            scoreResult.reason?.response?.data?.message ||
              scoreResult.reason?.message ||
              ""
          );

          // "Scorecard <id> not found" means the provider has none yet,
          // which is different from the provider being unreachable.
          if (/not found/i.test(reason)) {
            setScorecardMissing(true);
            setScorecardWarning(
              "The provider has no scorecard for this match yet. It usually appears once play has begun."
            );
          } else {
            setScorecardMissing(false);
            setScorecardWarning(
              "The scorecard provider is unavailable. Match information is shown where available."
            );
          }
        }

        if (squadResult.status === "fulfilled") {
          const squadData = getSquad(squadResult.value);
          setSquad(Array.isArray(squadData) ? squadData : []);
          setSquadWarning("");
        } else {
          setSquadWarning(
            "Squad information is unavailable for this match."
          );
        }

        setLastUpdated(new Date());
      } catch (err) {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Unable to load this match."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [matchId]
  );

  useEffect(() => {
    loadMatch();

    // Avoid aggressive polling of provider endpoints. Refresh manually
    // or use a later backend-cached refresh interval.
  }, [loadMatch]);

  const live = useMemo(
    () =>
      getLiveState(match || {}, {
        now: lastUpdated ? lastUpdated.getTime() : Date.now(),
      }),
    [match, lastUpdated]
  );

  const parts = useMemo(() => getTeamScores(match || {}), [match]);

  const teams = parts.teams.map((entry) => entry.name);
  const state = live.state;
  const isLive = state === "live";
  const meta = STATE_META[state] || STATE_META.unknown;
  const showReason =
    state === "stale" || state === "unknown" || live.conflicting;
  const hasInferred = parts.teams.some((entry) => entry.inferred?.length > 0);

  // Same formatter as the match cards, so both always agree (IST).
  const startTime = formatMatchDate(match);

  const title = useMemo(() => parseMatchTitle(match?.name), [match?.name]);
  const toss = useMemo(() => describeToss(match || {}, teams), [match, teams.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  // Innings: team name per innings and the verified total for each.
  const inningsInfo = useMemo(() => {
    const names = resolveInningsTeams(scorecard, teams, match?.matchType);

    return scorecard.map((innings, i) => ({
      innings,
      title: `${names[i]?.name || `Innings ${i + 1}`}`,
      inferred: Boolean(names[i]?.inferred),
      total: findInningsTotal(innings, match?.score),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scorecard, match, teams.join("|")]);

  // Batters the provider says are still batting, from the latest innings
  // that has any. Shown only while the match is live.
  const currentBatting = useMemo(() => {
    if (!isLive) return null;

    for (let i = inningsInfo.length - 1; i >= 0; i -= 1) {
      const atCrease = inningsBatters(inningsInfo[i].innings).filter(isAtCrease);

      if (atCrease.length > 0) {
        return { team: inningsInfo[i].title, players: atCrease };
      }
    }

    return null;
  }, [isLive, inningsInfo]);

  const scorecardPlayers = useMemo(
    () => playersFromScorecard(scorecard, teams, match?.matchType),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scorecard, match?.matchType, teams.join("|")]
  );

  const logoFor = (name) =>
    (match?.teamInfo || []).find(
      (item) =>
        item?.name &&
        (item.name.toLowerCase() === String(name).toLowerCase() ||
          String(name).toLowerCase().startsWith(item.name.toLowerCase()))
    )?.image || "";

  const selected = inningsInfo[activeInnings] ?? null;

  const renderTeamScore = (team, index) => {
    const entry = parts.teams[index];

    if (state === "upcoming") return "Not started";

    if (entry) {
      const text = getTeamScoreText(entry, parts, state);
      if (text && text !== "—") return text;
    }

    return "Score unavailable";
  };

  if (loading && !match) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-7xl animate-pulse space-y-5">
          <div className="h-5 w-32 rounded bg-slate-200" />
          <div className="h-56 rounded-3xl bg-slate-200" />
          <div className="h-14 rounded-xl bg-slate-200" />
          <div className="h-96 rounded-2xl bg-white" />
        </div>
      </main>
    );
  }

  if (error && !match) {
    return (
      <main className="min-h-[65vh] bg-slate-50 px-4 py-12">
        <div className="mx-auto max-w-3xl">
          <Link
            to="/matches"
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft size={17} />
            Back to Matches
          </Link>

          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50">
              <AlertCircle size={30} className="text-red-600" />
            </div>
            <h1 className="mt-5 text-2xl font-black text-slate-900">
              Unable to load match
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500">
              {error}
            </p>
            <button
              type="button"
              onClick={() => loadMatch(true)}
              disabled={refreshing}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  }

  const team1 = teams[0] || "Team 1";
  const team2 = teams[1] || "Team 2";

  const squadTeams = squad.filter(
    (team) => Array.isArray(team?.players) && team.players.length > 0
  );
  const hasAnnouncedSquad = squadTeams.length > 0;
  const hasScorecardPlayers = scorecardPlayers.some(
    (group) => group.players.length > 0
  );

  const result =
    state === "completed"
      ? match?.status || ""
      : state === "upcoming"
        ? "Not started"
        : "Not decided yet";

  const testDayInfo =
    match?.matchType === "test" && /day \d+/i.test(match?.status || "")
      ? match.status
      : "";

  return (
    <main className="min-h-screen bg-slate-50 pb-12 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link
            to="/matches"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-emerald-700"
          >
            <ArrowLeft size={17} />
            All Matches
          </Link>

          <button
            type="button"
            onClick={() => loadMatch(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {match?.fallback && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>
              The live provider is unavailable. Showing stored match details,
              which may be out of date.
            </span>
          </div>
        )}

        {/* Live scoreboard */}
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#101e2d] text-white shadow-lg sm:rounded-3xl">
          <div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600">
                <Trophy size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-300">
                  Cricket Analytics · Match Center
                </p>
                <h1 className="mt-1 text-sm font-extrabold leading-5 sm:text-base">
                  {match?.name || `${team1} vs ${team2}`}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-extrabold ${
                  HEADER_BADGE[state] || HEADER_BADGE.unknown
                }`}
              >
                {state === "live" && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-400" />
                )}
                {meta.label.toUpperCase()}
              </span>

              {match?.category && (
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-bold text-slate-300">
                  {match.category === "international"
                    ? "International"
                    : "Other"}
                </span>
              )}

              {match?.matchType && match.matchType !== "unknown" && (
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-bold text-slate-300">
                  {String(match.matchType).toUpperCase()}
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-5 px-5 py-7 sm:px-7 sm:py-8 lg:grid-cols-[1fr_0.8fr_1fr] lg:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10">
                <Trophy size={22} className="text-emerald-300" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {match?.teamInfo?.[0]?.shortName || "TEAM 1"}
                </p>
                <h2 className="mt-1 text-lg font-extrabold sm:text-xl">
                  {team1}
                </h2>
                <p className="mt-2 text-xl font-black text-emerald-300 sm:text-2xl">
                  {renderTeamScore(team1, 0)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-5 text-center">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400">
                Match status
              </p>
              <p className="mt-2 text-lg font-black text-amber-300">
                {PLAY_LABEL[state] || "Unverified"}
              </p>
              <p className="mt-2 text-xs leading-5 text-slate-400">
                {match?.status || "Status information unavailable"}
              </p>
            </div>

            <div className="flex items-center justify-start gap-4 lg:justify-end lg:text-right">
              <div className="min-w-0 lg:order-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {match?.teamInfo?.[1]?.shortName || "TEAM 2"}
                </p>
                <h2 className="mt-1 text-lg font-extrabold sm:text-xl">
                  {team2}
                </h2>
                <p className="mt-2 text-xl font-black text-emerald-300 sm:text-2xl">
                  {renderTeamScore(team2, 1)}
                </p>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 lg:order-2">
                <Trophy size={22} className="text-emerald-300" />
              </div>
            </div>
          </div>

          {(showReason || hasInferred || parts.unassigned.length > 0) && (
            <div className="space-y-2 border-t border-white/10 px-5 py-4 text-xs leading-5 sm:px-7">
              {showReason && (
                <p className="flex items-start gap-2 text-amber-200">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  <span>{live.reason}</span>
                </p>
              )}
              {hasInferred && (
                <p className="text-slate-400">
                  Some innings were labelled with both team names by the
                  provider and were assigned by elimination.
                </p>
              )}
              {parts.unassigned.length > 0 && (
                <p className="text-slate-400">
                  Provider did not name a single team for{" "}
                  {parts.unassigned.length} innings; see the scorecard below.
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 border-t border-white/10 sm:grid-cols-4">
            {[
              {
                label: "Format",
                value: match?.matchType || match?.type || "Cricket",
              },
              {
                label: "Start time (IST)",
                value: startTime,
              },
              {
                label: "Venue",
                value: match?.venue || "Venue unavailable",
              },
              {
                label: "Series",
                value: title.series || match?.seriesName || match?.series || "Not provided",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="border-b border-r border-white/10 px-4 py-4 last:border-r-0 sm:border-b-0"
              >
                <p className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-slate-500">
                  {item.label}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-200">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Tabs */}
        <nav
          role="tablist"
          aria-label="Match sections"
          className="mt-4 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm"
        >
          {TABS.map((item) => {
            const Icon = item.icon;
            const selectedTab = tab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selectedTab}
                onClick={() => selectTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-xs font-extrabold transition focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  selectedTab
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"
                }`}
              >
                <Icon size={15} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Scorecard */}
        {tab === "scorecard" && (
          <section className="mt-7">
            <SectionHeading
              eyebrow="Official scorecard data"
              title="Full Scorecard"
              description="Batting, bowling and innings information returned by the cricket API."
              right={
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-2 text-[10px] font-extrabold uppercase tracking-wide text-emerald-800">
                  <CheckCircle2 size={13} />
                  Provider data
                </span>
              }
            />

            {scorecardWarning && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                {scorecardWarning}
              </div>
            )}

            {currentBatting && (
              <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-800">
                  Currently batting · {currentBatting.team}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
                  {currentBatting.players.map((batter, i) => (
                    <span
                      key={`${batter?.id || getName(batter)}-${i}`}
                      className="text-base font-extrabold text-slate-900"
                    >
                      <PlayerLink
                        id={batter?.id}
                        name={getName(batter)}
                        team={currentBatting.team}
                      />
                      <span className="ml-2 text-sm font-bold text-emerald-800">
                        {numberOrDash(batter.runs ?? batter.r)}
                        {" ("}
                        {numberOrDash(batter.balls ?? batter.b)}
                        {")"}
                      </span>
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Marked by the provider's own "batting" status. The provider
                  does not say who is on strike or who is bowling.
                </p>
              </div>
            )}

            {inningsInfo.length > 0 ? (
              <>
                <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
                  {inningsInfo.map((item, index) => (
                    <button
                      key={`${item.title}-${index}`}
                      type="button"
                      onClick={() => setActiveInnings(index)}
                      className={`shrink-0 rounded-xl px-4 py-3 text-sm font-bold transition ${
                        activeInnings === index
                          ? "bg-emerald-700 text-white shadow-sm"
                          : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                      }`}
                    >
                      {item.title}
                      <span className="ml-2 text-xs font-semibold opacity-75">
                        {formatInningsTotal(item.total) || "—"}
                      </span>
                    </button>
                  ))}
                </div>

                {selected && (
                  <InningsCard
                    innings={selected.innings}
                    index={activeInnings}
                    title={selected.title}
                    inferred={selected.inferred}
                    total={selected.total}
                    isLive={isLive}
                  />
                )}

                <p className="mt-3 text-xs text-slate-400">
                  Innings totals come from the provider's match score. They are
                  never added up from the batting rows.
                </p>
              </>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center shadow-sm">
                <Activity className="mx-auto text-slate-400" size={30} />
                <h3 className="mt-4 font-extrabold text-slate-900">
                  {scorecardMissing ? "No scorecard yet" : "Scorecard unavailable"}
                </h3>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
                  {scorecardMissing
                    ? "The provider has not published a scorecard for this match. Check again once play has started."
                    : "The provider has not returned innings data for this match, or the scorecard request could not be completed."}
                </p>
                <button
                  type="button"
                  onClick={() => loadMatch(true)}
                  className="mt-5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  Refresh scorecard
                </button>
              </div>
            )}
          </section>
        )}

        {/* Match Information */}
        {tab === "info" && (
          <section className="mt-7">
            <SectionHeading
              eyebrow="Selected match"
              title="Match Information"
              description="Only details supplied by the data source for this match are shown."
              right={
                <button
                  type="button"
                  onClick={() => selectTab("scorecard")}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm hover:border-emerald-300 hover:text-emerald-700"
                >
                  <ArrowLeft size={15} />
                  Back to Scorecard
                </button>
              }
            />

            <div className="grid gap-4 lg:grid-cols-2">
              <InfoCard title="Match Overview" icon={Info}>
                <InfoRow label="Match" value={match?.name} />
                <InfoRow label="Match ID" value={match?.id || match?.matchId || matchId} mono />
                <InfoRow label="Series" value={title.series || match?.seriesName} />
                <InfoRow
                  label="Format"
                  value={
                    match?.matchType && match.matchType !== "unknown"
                      ? String(match.matchType).toUpperCase()
                      : ""
                  }
                />
                <InfoRow label="Match number / stage" value={title.stage} />
                <InfoRow label="Status" value={meta.label} />
                <InfoRow label="Provider status" value={match?.status} />
                <InfoRow label="Result" value={result} />
              </InfoCard>

              <InfoCard
                title="Venue and Time"
                icon={MapPin}
                note="Times are shown in Indian Standard Time (IST)."
              >
                <InfoRow label="Ground" value={match?.venue} />
                <InfoRow label="Start time (IST)" value={startTime} />
                <InfoRow label="Match day" value={testDayInfo} />
                <InfoRow label="Scheduled duration" value="" />
              </InfoCard>

              <InfoCard title="Toss" icon={Trophy}>
                {toss.available ? (
                  <>
                    <InfoRow label="Toss won by" value={toss.winner} />
                    <InfoRow
                      label="Decision"
                      value={
                        toss.decision
                          ? toss.decision === "bat"
                            ? "Chose to bat"
                            : "Chose to bowl"
                          : ""
                      }
                    />
                    <InfoRow label="Batting first" value={toss.battingFirst} />
                  </>
                ) : (
                  <p className="py-3 text-sm italic text-slate-400">
                    {state === "upcoming"
                      ? "The toss has not been reported yet."
                      : "The data source has not supplied the toss for this match."}
                  </p>
                )}
              </InfoCard>

              <InfoCard
                title="Match Officials"
                icon={Users}
                note="Umpires and referee are not part of the data this project receives, so none are shown."
              >
                <InfoRow label="Umpires" value="" />
                <InfoRow label="Third umpire" value="" />
                <InfoRow label="Match referee" value="" />
              </InfoCard>

              <InfoCard
                title="Match Conditions"
                icon={Clock3}
                note="Weather and pitch data are not available from the current provider."
              >
                <InfoRow label="Weather" value="" />
                <InfoRow label="Pitch" value="" />
                <InfoRow label="Innings played" value={scorecard.length ? `${scorecard.length} (from the scorecard)` : ""} />
              </InfoCard>

              <InfoCard title="Teams and Squads" icon={Users}>
                <div className="space-y-3 py-2">
                  {(teams.length ? teams : []).map((name) => (
                    <div key={name} className="flex items-center gap-3">
                      <TeamLogo src={logoFor(name)} name={name} size={32} />
                      <span className="text-sm font-bold text-slate-800">{name}</span>
                    </div>
                  ))}
                  {teams.length === 0 && (
                    <p className="text-sm italic text-slate-400">{NOT_PROVIDED}</p>
                  )}
                </div>
                <InfoRow
                  label="Squad"
                  value={
                    hasAnnouncedSquad
                      ? "Announced squad available"
                      : "The provider has not supplied a squad for this match"
                  }
                />
                <InfoRow label="Playing XI" value="" />
                <button
                  type="button"
                  onClick={() => selectTab("squads")}
                  className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:text-emerald-900"
                >
                  Open Squads <ChevronRight size={15} />
                </button>
              </InfoCard>
            </div>
          </section>
        )}

        {/* Squads */}
        {tab === "squads" && (
          <section className="mt-7">
            <SectionHeading
              eyebrow="Team lineups"
              title="Squads"
              description="Announced squads are not the confirmed Playing XI."
              right={
                refreshing && (
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <RefreshCw size={13} className="animate-spin" />
                    Refreshing lineups
                  </span>
                )
              }
            />

            {squadWarning && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                {squadWarning}
              </div>
            )}

            {hasAnnouncedSquad ? (
              <div className="grid gap-4 lg:grid-cols-2">
                {squadTeams.map((team, index) => {
                  const name = getName(team?.teamName ?? team?.name ?? team?.team ?? `Squad ${index + 1}`);

                  return (
                    <TeamPanel
                      key={`${name}-${index}`}
                      name={name}
                      logo={team?.image || logoFor(name)}
                      subtitle={`${team.players.length} players`}
                      badge="Announced squad"
                    >
                      <ul className="divide-y divide-slate-100">
                        {team.players.map((player, i) => (
                          <li
                            key={`${player?.id || getName(player)}-${i}`}
                            className="flex items-center justify-between gap-3 py-2 text-sm"
                          >
                            <PlayerLink
                              id={player?.id}
                              name={getName(player)}
                              team={name}
                              className="font-semibold text-slate-800"
                            />
                            {player?.role && (
                              <span className="shrink-0 text-xs text-slate-500">
                                {player.role}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </TeamPanel>
                  );
                })}
              </div>
            ) : (
              !squadWarning && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-bold text-slate-800">
                    The provider has not supplied a squad or Playing XI for this match.
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    The data source reports no squad (hasSquad:{" "}
                    {String(Boolean(match?.hasSquad))}). It will appear here if
                    the provider adds one, after you refresh.
                  </p>
                </div>
              )
            )}

            {hasScorecardPlayers && (
              <div className="mt-6">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Players seen in the scorecard
                </h3>
                <p className="mb-3 mt-1 text-xs leading-5 text-slate-500">
                  These players have batted or bowled so far. This is not the
                  Playing XI, and players who have not yet batted or bowled are
                  not listed.
                </p>

                <div className="grid gap-4 lg:grid-cols-2">
                  {scorecardPlayers.map((group) => (
                    <TeamPanel
                      key={group.name}
                      name={group.name}
                      logo={logoFor(group.name)}
                      subtitle={`${group.players.length} seen so far`}
                    >
                      {group.players.length === 0 ? (
                        <p className="text-sm italic text-slate-400">
                          No players recorded yet.
                        </p>
                      ) : (
                        <ul className="divide-y divide-slate-100">
                          {group.players.map((player, i) => (
                            <li
                              key={`${player.id || player.name}-${i}`}
                              className="flex items-center justify-between gap-3 py-2 text-sm"
                            >
                              <PlayerLink
                                id={player.id}
                                name={player.name}
                                team={group.name}
                                className="font-semibold text-slate-800"
                              />
                              <span className="flex shrink-0 flex-wrap justify-end gap-1">
                                {player.atCrease && isLive && (
                                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
                                    At the crease
                                  </span>
                                )}
                                {player.batted && !(player.atCrease && isLive) && (
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                    Batted
                                  </span>
                                )}
                                {player.bowled && (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                    Bowled
                                  </span>
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </TeamPanel>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ML analytics */}
        {tab === "analytics" && (
          <section className="mt-7">
            <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 p-6 text-white shadow-lg sm:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                <BarChart3 size={22} className="text-emerald-300" />
              </div>

              <p className="mt-5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-300">
                Machine learning
              </p>

              <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                Batter Score Prediction
              </h2>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-50/75">
                Predict a batter's potential final score using current match
                conditions and your trained machine-learning model.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    title: "Projected batter runs",
                    description: "Estimate of the batter's final score",
                    icon: Target,
                  },
                  {
                    title: "Wicket risk",
                    description: "Model-estimated dismissal risk",
                    icon: Activity,
                  },
                  {
                    title: "Innings projection",
                    description: "Estimated team innings total",
                    icon: Zap,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.title}
                      className="rounded-xl border border-white/10 bg-white/[0.06] p-4"
                    >
                      <Icon size={20} className="text-emerald-300" />
                      <h3 className="mt-3 text-sm font-extrabold">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-5 text-slate-300">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 rounded-xl border border-amber-300/20 bg-amber-300/10 p-4 text-sm text-amber-100">
                Predictions will appear here once the match data is mapped to
                the existing ML API. No predicted score is displayed until
                the model returns a real result.
              </div>

              <Link
                to="/analytics"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-emerald-950 transition hover:bg-emerald-50"
              >
                Explore analytics
                <ChevronRight size={16} />
              </Link>
            </div>
          </section>
        )}

        {/* Commentary */}
        {tab === "commentary" && (
          <section className="mt-7">
            <SectionHeading
              eyebrow="Ball-by-ball updates"
              title="Commentary"
              description="Commentary availability depends on the provider."
            />

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-blue-50 p-3">
                  <Clock3 size={21} className="text-blue-700" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900">
                    Match commentary
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Ball-by-ball commentary will be shown when a supported
                    commentary endpoint is connected. Historical ball data
                    can be integrated separately for supported matches.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-400">
          <span>
            {lastUpdated
              ? `Last updated ${lastUpdated.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })} IST`
              : "Match data"}
          </span>
          <button
            type="button"
            onClick={() => loadMatch(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 font-bold text-emerald-700 hover:text-emerald-900 disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh match data
          </button>
        </div>
      </div>
    </main>
  );
}