
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  CircleDot,
  Clock3,
  RefreshCw,
  Radio,
  Trophy,
  Zap,
} from "lucide-react";

import {
  getHistoricalBalls,
  getMatchDetails,
} from "../../services/matchService";

const REFRESH_MS = 30000;

function extractPayload(response) {
  let value = response?.data ?? response;

  // Unwrap common API response wrappers.
  for (let i = 0; i < 4; i += 1) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      break;
    }

    if (
      Array.isArray(value.balls) ||
      Array.isArray(value.deliveries) ||
      Array.isArray(value.items)
    ) {
      break;
    }

    if (value.success === false || value.error) break;

    const next =
      value.data ??
      value.result ??
      value.inningsData ??
      value.ballByBall;

    if (!next || next === value) break;
    value = next;
  }

  if (Array.isArray(value)) return value;

  return (
    value?.balls ??
    value?.deliveries ??
    value?.items ??
    value?.ballByBall ??
    value?.data?.balls ??
    value?.data?.deliveries ??
    []
  );
}

function readNumber(...values) {
  for (const value of values) {
    if (value === "" || value === null || value === undefined) continue;

    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }

  return null;
}

function getRuns(ball) {
  const runs = ball?.runs ?? ball?.run ?? {};

  if (typeof runs === "number" || typeof runs === "string") {
    const total = readNumber(runs) ?? 0;

    return {
      batter: readNumber(ball?.batterRuns, ball?.batsmanRuns) ?? total,
      total: readNumber(ball?.totalRuns, ball?.runsConceded) ?? total,
    };
  }

  const batter = readNumber(
    runs?.batter,
    runs?.batsman,
    runs?.batterRuns,
    ball?.batterRuns,
    ball?.batsmanRuns,
    ball?.batsman?.runs
  );

  const total = readNumber(
    runs?.total,
    runs?.totalRuns,
    ball?.totalRuns,
    ball?.total,
    ball?.score?.runs
  );

  return {
    batter: batter ?? 0,
    total: total ?? batter ?? 0,
  };
}

function getWicket(ball) {
  const wicket = ball?.wicket ?? ball?.wickets ?? ball?.dismissal;

  if (Array.isArray(wicket)) return wicket[0] ?? null;
  if (wicket && typeof wicket === "object") return wicket;

  if (wicket === true) {
    return {
      kind: ball?.wicketType ?? ball?.dismissalType ?? "",
      playerOut: ball?.playerOut ?? ball?.batter ?? "",
    };
  }

  if (typeof wicket === "string" && wicket.trim()) {
    return {
      kind: wicket,
      playerOut: ball?.playerOut ?? ball?.batter ?? "",
    };
  }

  return null;
}

function normalizeBall(ball, index, inningsNumber) {
  const overValue = readNumber(
    ball?.overNumber,
    ball?.over,
    ball?.overNo,
    ball?.over_number
  );

  const deliveryValue = readNumber(
    ball?.deliveryNumber,
    ball?.ballNumber,
    ball?.ball,
    ball?.delivery,
    ball?.ball_number
  );

  const runs = getRuns(ball);
  const wicket = getWicket(ball);

  const extras = ball?.extras ?? {};
  const batter =
    ball?.batterName ??
    ball?.batsmanName ??
    (typeof ball?.batter === "string" ? ball.batter : ball?.batter?.name) ??
    (typeof ball?.batsman === "string" ? ball.batsman : ball?.batsman?.name) ??
    "Batter not provided";

  const bowler =
    ball?.bowlerName ??
    (typeof ball?.bowler === "string" ? ball.bowler : ball?.bowler?.name) ??
    "Bowler not provided";

  const isWide =
    Number(extras?.wides ?? extras?.wide ?? 0) > 0 ||
    ball?.extraType === "wide";

  const isNoBall =
    Number(extras?.noBalls ?? extras?.noballs ?? extras?.noBall ?? 0) > 0 ||
    ball?.extraType === "noballs";

  const isBye = Number(extras?.byes ?? 0) > 0;
  const isLegBye = Number(extras?.legbyes ?? extras?.legByes ?? 0) > 0;

  let description;

  if (wicket) {
    description = `WICKET!${
      wicket.playerOut ? ` ${wicket.playerOut}` : ` ${batter}`
    } dismissed${
      wicket.kind || wicket.type
        ? ` (${wicket.kind || wicket.type})`
        : ""
    }.`;
  } else if (runs.batter === 6) {
    description = `SIX! ${batter} hits it over the boundary.`;
  } else if (runs.batter === 4) {
    description = `FOUR! ${batter} finds the boundary.`;
  } else if (isWide) {
    description = "Wide ball.";
  } else if (isNoBall) {
    description = "No-ball.";
  } else if (isBye) {
    description = `Bye runs: ${runs.total}.`;
  } else if (isLegBye) {
    description = `Leg-bye runs: ${runs.total}.`;
  } else if (runs.total === 0) {
    description = `${batter} defends or leaves the delivery. No run.`;
  } else {
    description = `${batter} scores ${runs.total} run${
      runs.total === 1 ? "" : "s"
    }.`;
  }

  return {
    ...ball,
    id: ball?._id ?? ball?.id ?? `${inningsNumber}-${index}`,
    inningsNumber,
    overNumber: overValue,
    deliveryNumber: deliveryValue,
    batter,
    bowler,
    batterRuns: runs.batter,
    totalRuns: runs.total,
    wicket,
    extras,
    description,
    isWicket: Boolean(wicket),
    isBoundary: runs.batter === 4 || runs.batter === 6,
  };
}

function groupDeliveries(balls, inningsNumber) {
  return balls.map((ball, index) =>
    normalizeBall(ball, index, inningsNumber)
  );
}

function getInningsFromResponse(response, inningsNumber) {
  const payload = response?.data ?? response;

  if (payload?.success === false) {
    throw new Error(payload.message || "Commentary request failed.");
  }

  return groupDeliveries(extractPayload(response), inningsNumber);
}

function formatScore(balls) {
  const runs = balls.reduce((sum, ball) => sum + ball.totalRuns, 0);
  const wickets = balls.filter((ball) => ball.isWicket).length;

  const legalBalls = balls.filter((ball) => {
    const extras = ball.extras || {};
    return (
      Number(extras.wides ?? extras.wide ?? 0) === 0 &&
      Number(extras.noBalls ?? extras.noballs ?? extras.noBall ?? 0) === 0
    );
  }).length;

  return {
    runs,
    wickets,
    overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
  };
}

function inningsName(match, inningsNumber) {
  const teams = match?.teams ?? [];
  const name = match?.name ?? match?.matchName ?? "";

  if (teams.length >= inningsNumber) {
    return teams[inningsNumber - 1];
  }

  const split = name.split(/\s+vs\.?\s+/i);
  return split[inningsNumber - 1] || `Innings ${inningsNumber}`;
}

function OverCard({ overNumber, balls }) {
  const score = formatScore(balls);
  const first = balls[0];

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CircleDot size={19} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              Over {overNumber ?? "—"}
            </h3>
            <p className="text-xs text-slate-500">
              {first?.bowler || "Bowler unavailable"}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-lg font-black text-slate-900">
            {score.runs}/{score.wickets}
          </p>
          <p className="text-xs text-slate-500">
            Runs in this over · {score.overs} legal overs in this card
          </p>
        </div>
      </header>

      <div className="divide-y divide-slate-100">
        {balls.map((ball, index) => {
          const ballLabel =
            ball.deliveryNumber ?? index + 1;

          return (
            <div
              key={ball.id}
              className={`flex gap-3 px-4 py-4 sm:gap-4 sm:px-5 ${
                ball.isWicket
                  ? "bg-red-50/70"
                  : ball.isBoundary
                    ? "bg-emerald-50/50"
                    : ""
              }`}
            >
              <div className="w-12 shrink-0">
                <span className="inline-flex rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">
                  {overNumber ?? "—"}.{ballLabel}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm leading-6 text-slate-800">
                  <span className="font-bold">{ball.bowler}</span>
                  {" to "}
                  <span className="font-bold">{ball.batter}</span>
                  {": "}
                  {ball.description}
                </p>

                {Object.keys(ball.extras || {}).length > 0 && (
                  <p className="mt-1 text-xs text-slate-500">
                    Extras:{" "}
                    {Object.entries(ball.extras)
                      .map(([key, value]) => `${key}: ${value}`)
                      .join(" · ")}
                  </p>
                )}
              </div>

              <div className="shrink-0">
                <span
                  className={`inline-flex min-w-10 items-center justify-center rounded-full px-2.5 py-2 text-xs font-black ${
                    ball.isWicket
                      ? "bg-red-100 text-red-700"
                      : ball.batterRuns === 6
                        ? "bg-purple-100 text-purple-700"
                        : ball.batterRuns === 4
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {ball.isWicket
                    ? "W"
                    : ball.totalRuns}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

const CommentaryPage = () => {
  const { matchId } = useParams();
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [innings, setInnings] = useState({});
  const [selectedInnings, setSelectedInnings] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadCommentary = useCallback(async (manual = false) => {
    if (!matchId) {
      setError("The match ID is missing from the URL.");
      setLoading(false);
      return;
    }

    if (manual) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const matchPromise = getMatchDetails(matchId).catch(() => null);

      // The current service provides historical innings endpoints.
      // Load both innings and preserve any innings that successfully load.
      const [firstResult, secondResult, matchResult] =
        await Promise.allSettled([
          getHistoricalBalls(matchId, 1),
          getHistoricalBalls(matchId, 2),
          matchPromise,
        ]);

      if (matchResult.status === "fulfilled" && matchResult.value) {
        const payload = matchResult.value?.data ?? matchResult.value;
        setMatch(payload?.match ?? payload?.data?.match ?? payload);
      }

      const nextInnings = {};
      const failures = [];

      if (firstResult.status === "fulfilled") {
        nextInnings[1] = getInningsFromResponse(firstResult.value, 1);
      } else {
        failures.push(firstResult.reason?.response?.data?.message ||
          firstResult.reason?.message || "Innings 1 commentary could not be loaded.");
      }

      if (secondResult.status === "fulfilled") {
        nextInnings[2] = getInningsFromResponse(secondResult.value, 2);
      } else {
        failures.push(secondResult.reason?.response?.data?.message ||
          secondResult.reason?.message || "Innings 2 commentary could not be loaded.");
      }

      setInnings(nextInnings);
      setLastUpdated(new Date());

      const hasBalls = Object.values(nextInnings).some(
        (balls) => balls.length > 0
      );

      if (!hasBalls) {
        setError(
          failures.length
            ? "No ball-by-ball records were returned. Your backend's historical commentary endpoints may not contain this match."
            : "The API responded, but no ball-by-ball records were found for this match."
        );
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load commentary."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadCommentary();

    const timer = window.setInterval(
      () => loadCommentary(true),
      REFRESH_MS
    );

    return () => window.clearInterval(timer);
  }, [loadCommentary]);

  const availableInnings = useMemo(
    () =>
      Object.keys(innings)
        .map(Number)
        .filter((number) => (innings[number] || []).length > 0),
    [innings]
  );

  useEffect(() => {
    if (
      availableInnings.length &&
      !availableInnings.includes(selectedInnings)
    ) {
      setSelectedInnings(availableInnings[0]);
    }
  }, [availableInnings, selectedInnings]);

  const currentBalls = innings[selectedInnings] || [];

  const groupedOvers = useMemo(() => {
    const groups = new Map();

    currentBalls.forEach((ball, index) => {
      // Prefer the API's over number. If the API omits it,
      // don't invent ball-by-ball order beyond the received sequence.
      const key =
        ball.overNumber !== null && ball.overNumber !== undefined
          ? String(ball.overNumber)
          : "unknown";

      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ ...ball, fallbackIndex: index });
    });

    return Array.from(groups.entries()).map(([key, balls]) => ({
      key,
      label: key === "unknown" ? "Unknown" : key,
      balls,
    }));
  }, [currentBalls]);

  const totalRuns = currentBalls.reduce(
    (sum, ball) => sum + ball.totalRuns,
    0
  );
  const totalWickets = currentBalls.filter((ball) => ball.isWicket).length;
  const totalFours = currentBalls.filter((ball) => ball.batterRuns === 4).length;
  const totalSixes = currentBalls.filter((ball) => ball.batterRuns === 6).length;

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(`/matches/${matchId}`)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft size={17} />
            Back to Match
          </button>

          <button
            type="button"
            onClick={() => loadCommentary(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <section className="mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-slate-900 px-5 py-6 text-white sm:px-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-emerald-600 p-3">
                  <Trophy size={23} />
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
                    Cricket Analytics · Match Center
                  </p>
                  <h1 className="mt-2 text-xl font-black sm:text-2xl">
                    {match?.name ||
                      match?.matchName ||
                      "Ball-by-Ball Commentary"}
                  </h1>
                </div>
              </div>

              <span className="inline-flex items-center gap-2 rounded-full bg-red-500/15 px-3 py-2 text-xs font-bold uppercase text-red-300">
                <Radio size={14} />
                Commentary
              </span>
            </div>
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-3 sm:p-6">
            <div className="rounded-2xl bg-slate-50 p-4">
              <Activity className="text-emerald-600" size={20} />
              <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Innings
              </p>
              <p className="mt-1 font-bold text-slate-900">
                {inningsName(match, selectedInnings)}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <Zap className="text-amber-500" size={20} />
              <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Runs from loaded balls
              </p>
              <p className="mt-1 text-xl font-black text-slate-900">
                {totalRuns}/{totalWickets}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <Clock3 className="text-blue-600" size={20} />
              <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Last refreshed
              </p>
              <p className="mt-1 font-bold text-slate-900">
                {lastUpdated
                  ? lastUpdated.toLocaleTimeString()
                  : "Waiting for data"}
              </p>
            </div>
          </div>
        </section>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-slate-900">
                Commentary timeline
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Over-by-over history from the backend's available delivery records.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                4s: {totalFours}
              </span>
              <span className="rounded-lg bg-purple-50 px-3 py-2 text-xs font-bold text-purple-700">
                6s: {totalSixes}
              </span>
            </div>
          </div>

          {availableInnings.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {availableInnings.map((number) => (
                <button
                  key={number}
                  type="button"
                  onClick={() => setSelectedInnings(number)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                    selectedInnings === number
                      ? "bg-emerald-700 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {inningsName(match, number)}
                </button>
              ))}
            </div>
          )}
        </section>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600" />
              Loading commentary history...
            </div>
          </div>
        ) : error && currentBalls.length === 0 ? (
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <CalendarClock className="mt-1 shrink-0 text-amber-700" size={24} />
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  Commentary data unavailable
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  {error}
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Your current frontend requests
                  {" "}
                  <code>/api/cricket/historical/matches/:matchId/innings/:innings/balls</code>.
                  The backend must return the actual ball records for this match.
                  Live scorecard data alone does not include the complete delivery history.
                </p>
                <button
                  type="button"
                  onClick={() => loadCommentary(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <RefreshCw size={16} />
                  Try again
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="space-y-5">
            {error && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Some commentary data could not be refreshed: {error}
              </p>
            )}

            {groupedOvers.map((over) => (
              <OverCard
                key={`${selectedInnings}-${over.key}`}
                overNumber={over.label}
                balls={over.balls}
              />
            ))}

            {groupedOvers.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <Activity className="mx-auto text-slate-400" size={30} />
                <h3 className="mt-4 font-bold text-slate-900">
                  No deliveries available
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  The selected innings has no ball-by-ball records yet.
                </p>
              </div>
            )}
          </section>
        )}

        <p className="mt-6 text-xs leading-5 text-slate-400">
          Commentary and totals are calculated from the delivery records returned by the API.
          Partial data may not represent the official innings total. The page checks for updates
          every 30 seconds.
        </p>
      </div>
    </main>
  );
};

export default CommentaryPage;
