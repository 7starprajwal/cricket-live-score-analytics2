import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Brain,
  CheckCircle2,
  Database,
  Info,
  LoaderCircle,
  RefreshCw,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";

import api from "../../services/api";
import { getMLHealth, getMLModels } from "../../services/analyticsService";
import { getTopPlayers } from "../../services/playerService";
import { getLiveState } from "../../utils/matchUtils";

/**
 * Static facts about each model. Metrics here are copied from the saved
 * evaluation files you showed me (test set). A metric reported live by the
 * ML service takes priority over these.
 */
const MODEL_INFO = [
  {
    id: "innings_score",
    name: "Innings Score",
    kind: "Regression",
    description: "Projects the final innings total from the current match state.",
    onMatchPage: true,
    saved: { "R²": 0.7018, "MAE (runs)": 45.55, "RMSE (runs)": 66.56 },
  },
  {
    id: "batter_score",
    name: "Batter Score (enhanced)",
    kind: "Regression",
    description: "Projects a batter's final score from the score state and career-history inputs.",
    onMatchPage: true,
    saved: { "R²": 0.552, "MAE (runs)": 19.95, "RMSE (runs)": 28.31 },
  },
  {
    id: "batter_wicket_risk",
    name: "Batter Wicket Risk",
    kind: "Classification",
    description: "Probability that a batter is dismissed within the next 12 legal deliveries.",
    onMatchPage: false,
    why: "Needs the bowler and per-ball inputs, which the live provider does not supply.",
    saved: { Accuracy: 0.666, Precision: 0.286 },
  },
  {
    id: "bowler_runs",
    name: "Bowler Runs",
    kind: "Regression",
    description: "Projects runs conceded by a bowler.",
    onMatchPage: false,
    why: "The provider does not say who is bowling now.",
    saved: null,
  },
  {
    id: "bowler_wicket_risk",
    name: "Bowler Wicket Risk",
    kind: "Classification",
    description: "Probability that a bowler takes a wicket.",
    onMatchPage: false,
    why: "The provider does not say who is bowling now.",
    saved: null,
  },
  {
    id: "player_performance",
    name: "Player Performance",
    kind: "Classification",
    description: "Estimates player performance from historical match information.",
    onMatchPage: false,
    why: "Needs player history that the live provider does not supply.",
    saved: null,
  },
];

const CATEGORIES = [
  { value: "runs", label: "Most runs" },
  { value: "wickets", label: "Most wickets" },
  { value: "hundreds", label: "Centuries" },
  { value: "sixes", label: "Most sixes" },
  { value: "average", label: "Batting average" },
];

const FORMATS = [
  { value: "career", label: "Career" },
  { value: "test", label: "Test" },
  { value: "odi", label: "ODI" },
  { value: "t20", label: "T20" },
];

const METRIC_KEYS = [
  ["validation_r2", "R² (validation)"],
  ["test_r2", "R²"],
  ["test_mae", "MAE (runs)"],
  ["test_rmse", "RMSE (runs)"],
];

const extractMatches = (response) => {
  const payload = response?.data?.data ?? response?.data;
  const list = Array.isArray(payload) ? payload : payload?.matches ?? payload?.data?.matches ?? [];
  return list.filter((m) => m && (m.id || m.matchId || m._id));
};

const matchId = (m) => String(m.id || m.matchId || m._id);

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const fmt = (v) => (Number.isInteger(v) ? v.toLocaleString() : v.toFixed(3).replace(/0+$/, "").replace(/\.$/, ""));

/** Metrics reported by the ML service for this model, if any. */
function liveMetrics(info) {
  if (!info) return null;
  const out = {};
  for (const [key, label] of METRIC_KEYS) {
    const v = num(info[key]);
    if (v !== null && !(label === "R² (validation)" && num(info.test_r2) !== null)) out[label] = v;
  }
  return Object.keys(out).length ? out : null;
}

function StatCard({ title, value, note, icon: Icon, tone = "blue" }) {
  const tones = {
    blue: "bg-emerald-50 text-emerald-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-none">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
          <p className="mt-1 text-xs text-slate-400">{note}</p>
        </div>
        <div className={`rounded-xl p-3 ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

const Analytics = () => {
  const [ml, setMl] = useState({ state: "loading", loaded: [], models: {}, error: "" });
  const [matches, setMatches] = useState({ state: "loading", list: [], error: "" });
  const [board, setBoard] = useState({ state: "loading", rows: [], error: "" });
  const [category, setCategory] = useState("runs");
  const [format, setFormat] = useState("career");

  const loadMl = useCallback(async () => {
    setMl((s) => ({ ...s, state: "loading", error: "" }));
    try {
      const [health, models] = await Promise.all([getMLHealth(), getMLModels()]);
      const loaded = health?.data?.models_loaded ?? [];
      const map = models?.data?.models ?? models?.models ?? {};
      setMl({ state: "ok", loaded, models: map, error: "" });
    } catch (err) {
      setMl({
        state: "error",
        loaded: [],
        models: {},
        error: err.response?.data?.message || "The ML service did not respond. Is ml_server.py running?",
      });
    }
  }, []);

  const loadMatches = useCallback(async () => {
    setMatches((s) => ({ ...s, state: "loading", error: "" }));
    try {
      const response = await api.get("/cricket/matches/current");
      const feed = response.data?.data ?? response.data;
      if (feed?.stale || feed?.fallback || feed?.providerUnavailable) {
        setMatches({ state: "error", list: [], error: feed.warning || "Live scores are paused. Try a historical example in Predictions." });
        return;
      }
      setMatches({ state: "ok", list: extractMatches(response), error: "" });
    } catch (err) {
      setMatches({ state: "error", list: [], error: err.response?.data?.message || "Could not load matches." });
    }
  }, []);

  const loadBoard = useCallback(async () => {
    setBoard((s) => ({ ...s, state: "loading", error: "" }));
    try {
      const response = await getTopPlayers({ category, format, limit: 8 });
      const rows = Array.isArray(response?.data) ? response.data : [];
      setBoard({ state: "ok", rows, error: "" });
    } catch (err) {
      setBoard({ state: "error", rows: [], error: err.response?.data?.message || "Could not load the leaderboard." });
    }
  }, [category, format]);

  useEffect(() => { loadMl(); loadMatches(); }, [loadMl, loadMatches]);
  useEffect(() => { loadBoard(); }, [loadBoard]);

  const liveMatches = useMemo(
    () => matches.list.filter((m) => {
      const state = getLiveState(m, { now: Date.now() });
      return state.state === "live" && !state.conflicting && !m.stale &&
        !m.fallback && !m.providerUnavailable &&
        !/\b(stumps|innings break|lunch|tea break|rain delay|play suspended|play stopped)\b/i.test(m.status || "");
    }),
    [matches.list]
  );
  const international = matches.list.filter((m) => m.category === "international").length;

  const maxValue = Math.max(1, ...board.rows.map((r) => num(Number(r.value)) ?? 0));
  const categoryLabel = CATEGORIES.find((c) => c.value === category)?.label || "";
  const mlUp = ml.state === "ok" && ml.loaded.length > 0;

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="mb-2 flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-emerald-600" />
            <span className="text-sm font-semibold uppercase tracking-wider text-emerald-600">Cricket Intelligence</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Analytics</h1>
          <p className="mt-2 max-w-3xl text-slate-500">
            Player rankings, tracked matches and model availability.</p>
        </div>

        {/* Summary */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="ML service"
            value={ml.state === "loading" ? "…" : mlUp ? "Online" : "Offline"}
            note={ml.state === "ok" ? `${ml.loaded.length} of ${MODEL_INFO.length} models loaded` : "Python service status"}
            icon={Brain}
            tone={mlUp ? "green" : "red"}
          />
          <StatCard
            title="Matches tracked"
            value={matches.state === "loading" ? "…" : matches.list.length}
            note={matches.state === "ok" ? `${international} international` : "From the backend feed"}
            icon={Database}
          />
          <StatCard
            title="Live now"
            value={matches.state === "error" ? "Paused" : matches.state === "loading" ? "…" : liveMatches.length}
            note="Matches in play"
            icon={Activity}
            tone="red"
          />
          <StatCard
            title="Models on match page"
            value={`${MODEL_INFO.filter((m) => m.onMatchPage).length} of ${MODEL_INFO.length}`}
            note="Others need data the provider lacks"
            icon={Target}
            tone="amber"
          />
        </section>

        {ml.state === "error" && (
          <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>
              {ml.error}{" "}
              <button type="button" onClick={loadMl} className="font-bold underline">Retry</button>
            </span>
          </div>
        )}

        {/* Models */}
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white shadow-none">
          <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-3"><Brain className="h-5 w-5 text-emerald-600" /></div>
              <div>
                <h2 className="font-bold text-slate-900">Machine Learning Models</h2>
                <p className="mt-1 text-sm text-slate-500">Select a model to see its inputs and evaluation metrics.</p>
              </div>
            </div>
            <Link to="/analytics/predictions" className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700">
              Open Predictions
            </Link>
          </div>

          <div className="divide-y divide-slate-200 px-5">
            {MODEL_INFO.map((model) => {
              const loaded = ml.loaded.includes(model.id);
              const info = ml.models[model.id];
              const metrics = liveMetrics(info) || model.saved;
              const fromService = Boolean(liveMetrics(info));
              const features = Array.isArray(info?.features) ? info.features.length : null;

              return (
                <details
                  key={model.id}
                  className="group py-4"
                >

                  <summary className="cursor-pointer font-semibold text-slate-900">

                    {model.name}{" "}

                    <span className="mr-2 text-xs font-medium text-slate-500">

                      {model.kind}

                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                        ml.state === "loading"
                          ? "bg-slate-100 text-slate-500"
                          : loaded
                            ? "bg-green-50 text-green-600"
                            : "bg-red-50 text-red-600"
                      }`}
                    >
                      {ml.state === "loading" ? <LoaderCircle className="h-3 w-3 animate-spin" /> : loaded ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {ml.state === "loading" ? "Checking" : loaded ? "Loaded" : "Not loaded"}
                    </span>

                  </summary>

                  <p className="mt-2 text-sm leading-6 text-slate-500">{model.description}</p>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs">
                    <div className="flex justify-between"><span className="text-slate-400">Model type</span><span className="font-bold text-slate-700">{model.kind}</span></div>
                    {features !== null && (
                      <div className="flex justify-between"><span className="text-slate-400">Input features</span><span className="font-bold text-slate-700">{features}</span></div>
                    )}
                    {metrics ? (
                      Object.entries(metrics).map(([label, value]) => (
                        <div key={label} className="flex justify-between">
                          <span className="text-slate-400">{label}</span>
                          <span className="font-bold text-slate-700">{fmt(value)}</span>
                        </div>
                      ))
                    ) : (
                      <div className="flex justify-between"><span className="text-slate-400">Quality figures</span><span className="italic text-slate-400">Not reported</span></div>
                    )}
                    {metrics && (
                      <p className="pt-1 text-[10px] text-slate-400">
                        {fromService ? "Reported by the ML service." : "From the saved evaluation file."}
                      </p>
                    )}
                    <div className="flex justify-between pt-1">
                      <span className="text-slate-400">Match page</span>
                      <span className={`font-bold ${model.onMatchPage ? "text-green-600" : "text-amber-600"}`}>{model.onMatchPage ? "Shown" : "Not shown"}</span>
                    </div>
                    {!model.onMatchPage && <p className="text-[11px] leading-4 text-slate-500">{model.why}</p>}
                  </div>
                </details>
              );
            })}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          {/* Leaderboard chart */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-none">
            <div className="mb-5 flex items-center gap-3">
              <Trophy className="h-5 w-5 text-emerald-600" />
              <div>
                <h2 className="font-bold text-slate-900">Top players</h2>
                <p className="text-sm text-slate-500">From your Cricsheet statistics dataset</p>
              </div>
            </div>

            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500">
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <select value={format} onChange={(e) => setFormat(e.target.value)} aria-label="Format" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500">
                {FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>

            {board.state === "loading" ? (
              <div className="flex min-h-52 items-center justify-center"><LoaderCircle className="h-7 w-7 animate-spin text-emerald-600" /></div>
            ) : board.state === "error" ? (
              <div className="flex min-h-52 flex-col items-center justify-center text-center">
                <p className="text-sm text-red-600">{board.error}</p>
                <button type="button" onClick={loadBoard} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-emerald-600"><RefreshCw className="h-4 w-4" />Retry</button>
              </div>
            ) : board.rows.length === 0 ? (
              <p className="flex min-h-52 items-center justify-center text-sm text-slate-500">No players match this selection.</p>
            ) : (
              <ul className="space-y-3">
                {board.rows.map((row, i) => {
                  const value = Number(row.value) || 0;
                  return (
                    <li key={row.playerId}>
                      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                        <Link to={`/players/${encodeURIComponent(row.playerId)}`} className="truncate font-semibold text-slate-800 hover:text-emerald-600">
                          {i + 1}. {row.playerName}
                        </Link>
                        <span className="shrink-0 font-bold tabular-nums text-slate-900">{fmt(value)}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(2, (value / maxValue) * 100)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-4 text-xs text-slate-400">
              {categoryLabel}, {FORMATS.find((f) => f.value === format)?.label}. Bars are scaled to the top value shown.
            </p>
          </div>

          {/* Live matches */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-none">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Activity className="h-5 w-5 text-green-600" />
                <div>
                  <h2 className="font-bold text-slate-900">Live analytics</h2>
                  <p className="text-sm text-slate-500">Open a live match to run its predictions</p>
                </div>
              </div>
              <button type="button" onClick={loadMatches} className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600 hover:text-emerald-700">
                <RefreshCw className={`h-4 w-4 ${matches.state === "loading" ? "animate-spin" : ""}`} />Refresh
              </button>
            </div>

            {matches.state === "loading" ? (
              <div className="flex min-h-52 items-center justify-center"><LoaderCircle className="h-7 w-7 animate-spin text-emerald-600" /></div>
            ) : matches.state === "error" ? (
              <p className="flex min-h-52 items-center justify-center text-center text-sm text-red-600">{matches.error}</p>
            ) : liveMatches.length === 0 ? (
              <div className="flex min-h-52 flex-col items-center justify-center rounded-xl bg-slate-50 text-center">
                <Activity className="h-9 w-9 text-slate-300" />
                <p className="mt-3 font-semibold text-slate-700">No live matches right now</p>
                <p className="mt-1 max-w-sm text-sm text-slate-500">Predictions need a match in play. Check again when a match starts.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {liveMatches.slice(0, 8).map((m) => (
                  <li key={matchId(m)} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">{m.name || "Match"}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{m.status || "In play"}</p>
                    </div>
                    <Link to={`/matches/${encodeURIComponent(matchId(m))}?tab=analytics`} className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                      Predict
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {liveMatches.length > 8 && <p className="mt-3 text-xs text-slate-400">Showing 8 of {liveMatches.length} live matches.</p>}
          </div>
        </section>

        <section className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-900">
          <Info className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">How to read the predictions</p>
            <p className="mt-1">
              Predictions depend on the available match data. A loaded model may still need player details that the live feed does not supply.</p>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Analytics;