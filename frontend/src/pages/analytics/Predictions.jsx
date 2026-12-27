import quickScenarios from "./predictionScenarios.json";
import { getLiveState as predictionLiveState } from "../../utils/matchUtils";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Brain,
  Calculator,
  CheckCircle2,
  RefreshCw,
  Target,
  TrendingUp,
} from "lucide-react";

import api from "../../services/api";
import { getLivePrediction } from "../../services/analyticsService";

const models = [
  {
    id: "inningsScore",
    name: "Innings Score",
    description: "Projected final innings score",
    icon: TrendingUp,
    path: "innings.projectedScore",
    suffix: " runs",
  },
  {
    id: "batterScore",
    name: "Batter Score",
    description: "Projected batter score",
    icon: Target,
    path: "batter.projectedScore",
    suffix: " runs",
    requiresKnownBatter: true,
  },
  {
    id: "batterWicketRisk",
    name: "Batter Wicket Risk",
    description: "Estimated batter dismissal risk",
    icon: AlertTriangle,
    path: "batter.wicketRisk",
    suffix: "%",
    requiresKnownBatter: true,
  },
  {
    id: "bowlerRuns",
    name: "Bowler Runs",
    description: "Historical bowling replay",
    icon: Activity,
    path: "bowler.projectedRuns",
    suffix: " runs",
    requiresKnownBowler: true,
  },
  {
    id: "bowlerWicketRisk",
    name: "Bowler Wicket Risk",
    description: "Estimated bowler wicket probability",
    icon: Brain,
    path: "bowler.wicketProbability",
    suffix: "%",
    requiresKnownBowler: true,
  },
  {
    id: "playerPerformance",
    name: "Player Performance",
    description: "Estimated chance of scoring 50 or more runs",
    icon: Calculator,
    path: "playerPerformance.probability",
    suffix: "%",
    requiresKnownBatter: true,
  },
];

const readPath = (object, path) =>
  path.split(".").reduce((value, key) => value?.[key], object);

const isKnownPlayer = (name) =>
  typeof name === "string" &&
  name.trim() !== "" &&
  name.trim().toLowerCase() !== "unknown";

const formatPrediction = (value, suffix = "") => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "Unavailable";
  }

  return `${value.toFixed(2)}${suffix}`;
};


function predictionDataBlocked(match) {

  if (!match) return false;

  const status = String(match.status || "");

  const state = predictionLiveState(match);

  return Boolean(
    match.fallback ||
    match.stale ||
    match.providerUnavailable ||
    match.matchEnded === true ||
    state.state === "completed" ||
    state.state === "stale" ||
    state.conflicting ||
    /\b(stumps|innings break|lunch|tea break|rain delay|play suspended|play stopped)\b/i.test(status)
  );
}

function isEligibleForLivePrediction(match) {

  if (!match) return false;

  const state = predictionLiveState(match);

  return (
    state.state === "live" &&
    !state.conflicting &&
    !predictionDataBlocked(match)
  );
}


const extractMatches = (response) => {
  const payload = response?.data?.data ?? response?.data;

  const matches = Array.isArray(payload)
    ? payload
    : payload?.matches ?? payload?.data?.matches ?? [];

  return matches.filter(
    (match) => match && (match.id || match.matchId || match._id)
  );
};

const getMatchId = (match) =>
  String(match.id || match.matchId || match._id);

const getMatchLabel = (match) => {
  if (match.name) return match.name;

  const teams =
    match.teams ||
    match.teamInfo?.map((team) => team.name).filter(Boolean) ||
    [];

  if (teams.length) return teams.join(" vs ");

  return `Match ${getMatchId(match)}`;
};

const getModelStatusKey = (modelId) => modelId;

const liveModels = models.filter(
  (item) => item.id !== "bowlerRuns"
);

const Predictions = () => {

  const [predictionMode, setPredictionMode] = useState("quick");

  const manualMode = predictionMode !== "live";


  const [matches, setMatches] = useState([]);
  const [matchId, setMatchId] = useState("");
  const [model, setModel] = useState("inningsScore");
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [matchError, setMatchError] = useState("");

  const selectedModel = models.find((item) => item.id === model) || models[0];
  const Icon = selectedModel.icon;

  const prediction = result
    ? readPath(result, selectedModel.path)
    : null;

  const batterKnown = isKnownPlayer(result?.batter?.name);
  const bowlerKnown = isKnownPlayer(result?.bowler?.name);

  const selectedModelNeedsKnownPlayer =
    (selectedModel.requiresKnownBatter && !batterKnown) ||
    (selectedModel.requiresKnownBowler && !bowlerKnown);

  const available = item =>

    item.id !== "bowlerRuns" &&
    result?.modelStatus?.[
      getModelStatusKey(item.id)
    ]?.success === true &&

    (!item.requiresKnownBatter || batterKnown) &&

    (!item.requiresKnownBowler || bowlerKnown) &&

    Number.isFinite(
      readPath(result, item.path)
    );

  const displayedPrediction =
    available(selectedModel)
      ? prediction
      : null;

  const shown =
    models.filter(available).length;

  const loadMatches = useCallback(async () => {
    setLoadingMatches(true);
    setResult(null);
    setError("");
    setMatches([]);
    
    setMatchError("");

    try {
      const response = await api.get("/cricket/matches/current");
      const feed = response?.data;

      const providerUnavailable = Boolean(
        feed?.stale ||
        feed?.fallback ||
        feed?.providerUnavailable ||
        feed?.data?.stale ||
        feed?.data?.fallback ||
        feed?.data?.providerUnavailable
      );

      const availableMatches = providerUnavailable
        ? []
        : extractMatches(response).filter(
            isEligibleForLivePrediction
          );

      setMatches(availableMatches);

      setMatchId((current) => {
        if (
          current &&
          availableMatches.some((match) => getMatchId(match) === current)
        ) {
          return current;
        }

        return availableMatches.length
          ? getMatchId(availableMatches[0])
          : "";
      });

      if (!availableMatches.length) {
        setMatchError(
          providerUnavailable
            ? feed?.data?.warning || feed?.warning || "Live scores are paused. Use Quick Prediction or Custom Inputs."
            : "No eligible live matches right now. Predictions resume when play is active."
        );
      }
    } catch (err) {
      setMatchError(
        err.response?.data?.message ||
          "Unable to load matches from the backend."
      );
    } finally {
      setLoadingMatches(false);
    }
  }, []);

  useEffect(() => {
    if (!manualMode) {
      loadMatches();
    }
  }, [loadMatches, manualMode]);

  const handlePredict = async (event) => {
    event.preventDefault();

    if (!matchId) {
      setError("Select an active live match first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const selectedLiveMatch = matches.find(
        (match) => getMatchId(match) === matchId
      );

      if (!isEligibleForLivePrediction(selectedLiveMatch)) {
        throw new Error(
          "This match is no longer eligible for a live prediction. Refresh the match list."
        );
      }

      const response = await getLivePrediction(matchId);

      if (!response?.success || !response?.data) {
        throw new Error(
          response?.message || "No prediction data was returned."
        );
      }

      const data = response.data;

      if (
        response?.stale ||
        response?.fallback ||
        response?.providerUnavailable ||
        data?.stale ||
        data?.fallback ||
        data?.providerUnavailable ||
        predictionDataBlocked(data?.match)
      ) {
        throw new Error(
          "Live play cannot be confirmed. Refresh the match list before trying again."
        );
      }

      const successfulCount = Object.values(data.modelStatus || {}).filter(
        (status) => status?.success === true
      ).length;

      if (successfulCount === 0) {
        throw new Error(
          "All ML models failed. Check that the Python ML server is running."
        );
      }

      setResult(data);

      if (successfulCount < liveModels.length) {
        setError(
          `${successfulCount} of ${liveModels.length} live models returned successful responses. Some predictions may be unavailable.`
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to generate predictions."
      );
    } finally {
      setLoading(false);
    }
  };

  const matchTeams = result?.match?.teams || [];
  const matchName =
    result?.match?.name ||
    (matchTeams.length ? matchTeams.join(" vs ") : "Selected match");

  const score = result?.currentState;
  const matchStatus = result?.match?.status;

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <a
          href="/analytics"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Analytics
        </a>

        <header className="mb-8">
          <div className="mb-2 flex items-center gap-2 text-emerald-600">
            <Brain className="h-6 w-6" />
            <span className="text-sm font-semibold uppercase tracking-wider">
              Machine Learning
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Cricket Predictions
          </h1>

          <p className="mt-2 max-w-3xl text-slate-500">
            Explore predictions generated by six trained machine learning
            models using the available match data.
          </p>
        
          
<div
  className="mt-6 flex flex-wrap gap-2"
  role="group"
  aria-label="Prediction mode"
>

  {[
    ["quick", "Quick Prediction"],
    ["custom", "Custom Inputs"],
    ["live", "Live Prediction"]
  ].map(([value, label]) => (

    <button

      key={value}

      type="button"

      disabled={loading}

      aria-pressed={predictionMode === value}

      onClick={() => {

        setPredictionMode(value);

        setResult(null);

        setError("");

      }}

      className={

        predictionMode === value

          ? "rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white"

          : "rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"

      }

    >

      {label}

    </button>

  ))}

</div>

<p className="mt-3 text-sm text-slate-500">

  {predictionMode === "quick"

    ? "Choose a historical scenario and generate an estimate."

    : predictionMode === "custom"

    ? "Enter your own match conditions."

    : "Generate estimates using available live match information."}

</p>

</header>


        <div className="grid items-start gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-none">
            <h2 className="mb-1 font-bold text-slate-900">Choose a prediction</h2>

            <p className="mb-5 text-sm text-slate-500">
              Choose the prediction you want to inspect.
            </p>

            <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {models.map((item) => {
                const ItemIcon = item.icon;
                const active = model === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setModel(item.id);
                      setError("");
                    }}
                    className={`w-full rounded-lg border p-2 text-left transition ${
                      active
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-200 hover:border-emerald-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`rounded-lg p-2 ${
                          active
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <ItemIcon className="h-4 w-4" />
                      </div>

                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {item.name}
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          

          {predictionMode === "quick" ? (

            <QuickPredictionPanel

              key={model}

              item={selectedModel}

              openCustom={() => setPredictionMode("custom")}

            />

          ) : model === "bowlerRuns" ? (

            <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">

              <h2 className="text-xl font-bold text-slate-900">

                Bowler Runs

              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-600">

                This model requires final bowling figures.
                Historical replay is available in Quick Prediction.

              </p>

              <button
                type="button"
                onClick={() => setPredictionMode("quick")}
                className="mt-5 rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white"
              >

                Open historical examples

              </button>

            </section>

          ) : manualMode ? (

            <ManualPredictionForm
              key={model}
              item={selectedModel}
            />

          ) : (

    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-none lg:col-span-2">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-3">
                <Icon className="h-5 w-5 text-emerald-600" />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  {selectedModel.name}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedModel.description}
                </p>
              </div>
            </div>

            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between gap-3">
                <label
                  htmlFor="matchId"
                  className="text-sm font-semibold text-slate-700"
                >
                  Select Match
                </label>

                <button
                  type="button"
                  onClick={loadMatches}
                  disabled={loading || loadingMatches}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${
                      loadingMatches ? "animate-spin" : ""
                    }`}
                  />
                  Refresh
                </button>
              </div>

              <select
                id="matchId"
                value={matchId}
                onChange={(event) => {
                  setMatchId(event.target.value);
                  setResult(null);
                  setError("");
                }}
                disabled={loading || loadingMatches || matches.length === 0}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">
                  {loadingMatches ? "Loading matches..." : "Select a match"}
                </option>

                {matches.map((match) => (
                  <option key={getMatchId(match)} value={getMatchId(match)}>
                    {getMatchLabel(match)}
                  </option>
                ))}
              </select>

              {matchError && (
                <p className="mt-2 text-sm text-amber-700">{matchError}</p>
              )}
            </div>

            <form onSubmit={handlePredict}>
              <button
                type="submit"
                disabled={loading || loadingMatches || !matchId}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  <Brain className="h-5 w-5" />
                )}

                {loading ? "Generating Predictions..." : "Generate Prediction"}
              </button>
            </form>

            {error && (
              <div
                role="alert"
                className={`mt-5 rounded-xl border p-4 ${
                  result
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />

                  <div>
                    <p className="font-semibold">
                      {result ? "Prediction Warning" : "Prediction Failed"}
                    </p>

                    <p className="mt-1 text-sm">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {result && (
              <div className="mt-6 space-y-5">

                <p className="border-l-2 border-amber-400 pl-3 text-xs leading-5 text-amber-800">

                  Batter Score and Player Performance are demonstration estimates.
                  Player names are not reliable inputs for these models.

                </p>
                <div className="rounded-2xl border border-green-200 bg-green-50 p-6">
                  <div className="flex items-start gap-4">
                    {available(selectedModel) ? (

                      <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-700" />

                    ) : (

                      <AlertTriangle className="h-6 w-6 shrink-0 text-amber-700" />

                    )}

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-green-700">
                        {selectedModel.name} Prediction
                      </p>

                      <p className="mt-2 break-words text-4xl font-bold text-slate-900">
                        {selectedModelNeedsKnownPlayer
                          ? "Unavailable"
                          : formatPrediction(
                              displayedPrediction,
                              selectedModel.suffix
                            )}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        {matchName}
                      </p>

                      {matchStatus && (
                        <p className="mt-1 text-sm text-slate-500">
                          Match status: {matchStatus}
                        </p>
                      )}

                      {selectedModelNeedsKnownPlayer && (
                        <p className="mt-2 text-sm text-amber-700">
                          A verified player name is unavailable. This
                          player-specific prediction is hidden to avoid
                          presenting an unverified estimate as player data.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-slate-200 py-4 text-sm text-slate-700">

                  <span>

                    Score{" "}

                    <b className="text-lg text-slate-950">

                      {score?.runs ?? "-"}/{score?.wickets ?? "-"}

                    </b>

                  </span>

                  <span>

                    {score?.balls ?? "-"} legal balls

                  </span>

                  <span>

                    Run rate{" "}

                    <b>

                      {score?.runRate?.toFixed?.(2) ?? "-"}

                    </b>

                  </span>

                  {batterKnown && (

                    <span>

                      Batter <b>{result.batter.name}</b>

                    </span>

                  )}

                  {bowlerKnown && (

                    <span>

                      Bowler <b>{result.bowler.name}</b>

                    </span>

                  )}

                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 className="font-bold text-slate-900">
                      Prediction results
                    </h3>

                    <span className="text-xs text-slate-500">
                      {shown} of {liveModels.length} live models available
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {liveModels.map((item) => {
                      const value = readPath(result, item.path);
                      const statusKey = getModelStatusKey(item.id);
                      const status = result.modelStatus?.[statusKey];

                      const requiresMissingBatter =
                        item.requiresKnownBatter && !batterKnown;
                      const requiresMissingBowler =
                        item.requiresKnownBowler && !bowlerKnown;

                      const playerUnavailable =
                        requiresMissingBatter || requiresMissingBowler;

                      const displayValue =
                        !available(item)
                          ? "Unavailable"
                          : formatPrediction(value, item.suffix);

                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4 p-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {item.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {status?.success !== true
                                ? "Model unavailable"
                                : playerUnavailable
                                  ? "Player information unavailable"
                                  : available(item) ? "Estimate available" : "No numeric result"}
                            </p>
                          </div>

                          <p className="text-right font-bold text-slate-900">
                            {displayValue}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <p className="text-xs leading-5 text-slate-500">
                  Predictions are estimates, not guaranteed outcomes. A
                  successful model response does not guarantee that its input
                  data identifies the current batter or bowler correctly.
                  Match scores and player details depend on the data supplied
                  by the backend.
                </p>
              </div>
            )}
          </section>

          )}

    
        </div>
      </div>
    </main>
  );
};

export default Predictions;



function ManualPredictionForm({ item }) {

  const modelId = item.id.replace(
    /[A-Z]/g,
    (letter) => "_" + letter.toLowerCase()
  );

  const [metadata, setMetadata] = useState(null);

  const [error, setError] = useState("");

  const [answer, setAnswer] = useState("");

  const [busy, setBusy] = useState(false);

  const [retry, setRetry] = useState(0);

  const isInnings = modelId === "innings_score";

  useEffect(() => {

    let active = true;

    setMetadata(null);
    setError("");
    setAnswer("");

    async function loadModel() {

      try {

        const response = await api.get(
          "/ml/models",
          { timeout: 30000 }
        );

        const information =
          response.data?.data?.models?.[modelId];

        if (
          !Array.isArray(information?.features) ||
          !information.features.length
        ) {

          throw new Error(
            "Model feature information is unavailable."
          );

        }

        if (active) {
          setMetadata(information);
        }

      } catch (err) {

        if (active) {

          setError(
            err.response?.data?.message ||
            err.message ||
            "Unable to load the selected ML model."
          );

        }

      }

    }

    loadModel();

    return () => {
      active = false;
    };

  }, [modelId, retry]);

  const inningsFields = [

    "match_type",

    "innings_number",

    "team",

    "opposition",

    "runs_so_far",

    "wickets_lost",

    "overs",

    "recent_runs",

    "recent_wickets"

  ];

  const fields = isInnings
    ? inningsFields
    : metadata?.features || [];

  const labels = {

    match_type: "Match format",

    innings_number: "Innings number",

    team: "Batting team",

    opposition: "Opposition team",

    runs_so_far: "Current runs",

    wickets_lost: "Wickets lost",

    overs: "Overs completed",

    recent_runs: "Recent runs",

    recent_wickets: "Recent wickets",

    actual_delivery: "Delivery identifier",

    batter: "Batter name",

    bowler: "Bowler name",

    non_striker: "Non-striker name",

    batter_runs_so_far: "Batter current runs",

    batter_balls_faced: "Balls faced",

    batter_strike_rate: "Batter strike rate",

    current_run_rate: "Current run rate",

    balls_bowled: "Legal balls bowled"

  };

  const examples = {

    team: "India",

    opposition: "Australia",

    innings_number: "1",

    runs_so_far: "95",

    wickets_lost: "2",

    overs: "10.3",

    recent_runs: "42",

    recent_wickets: "1",

    batter: "Virat Kohli",

    bowler: "Pat Cummins",

    non_striker: "Rohit Sharma"

  };

  const categorical = new Set([

    ...(metadata?.categorical_columns || []),

    "city",

    "team_type",

    "season",

    "batter.1",

    ...(metadata?.categorical_features || []),

    "match_type",

    "team",

    "opposition",

    "batter",

    "bowler",

    "non_striker",

    "actual_delivery",

    "venue",

    "player",

    "player_name",

    "gender",

    "batting_team",

    "bowling_team"

  ]);

  const isNumeric = (field) =>
    !categorical.has(field) &&
    field !== "overs";

  function fieldLabel(field) {

    return labels[field] ||

      field
        .replace(/_/g, " ")
        .replace(
          /\b\w/g,
          (letter) => letter.toUpperCase()
        );

  }

  async function generatePrediction(event) {

    event.preventDefault();

    if (busy || !metadata) return;

    setError("");
    setAnswer("");

    const features = Object.fromEntries(
      new FormData(event.currentTarget)
    );

    try {

      for (const field of fields) {

        const value = String(
          features[field] ?? ""
        ).trim();

        if (!value) {

          throw new Error(
            "Enter " + fieldLabel(field) + "."
          );

        }

        if (isNumeric(field)) {

          const number = Number(value);

          if (!Number.isFinite(number)) {

            throw new Error(
              "Check " + fieldLabel(field) + "."
            );

          }

          features[field] = number;

        } else {

          features[field] = value;

        }

      }

      if (isInnings) {

        if (!/^\d+(\.[0-5])?$/.test(features.overs)) {

          throw new Error(
            "Invalid overs. Use 10.3 for ten overs and three balls. The final digit must be between 0 and 5."
          );

        }

        const [completedOvers, extraBalls = 0] =
          features.overs.split(".").map(Number);

        const balls =
          completedOvers * 6 + extraBalls;

        const limits = {

          T20: 120,

          IT20: 120,

          ODI: 300,

          ODM: 300

        };

        const limit =
          limits[features.match_type];

        if (balls < 1) {

          throw new Error(
            "Enter at least one completed legal delivery."
          );

        }

        if (limit && balls >= limit) {

          throw new Error(
            "Enter an innings that is still in progress."
          );

        }

        if (
          limit &&
          features.innings_number > 2
        ) {

          throw new Error(
            "This match format supports innings 1 or 2."
          );

        }

        if (

          features.team.toLowerCase() ===

          features.opposition.toLowerCase()

        ) {

          throw new Error(
            "Batting team and opposition must be different."
          );

        }

        if (

          features.recent_runs >
          features.runs_so_far ||

          features.recent_wickets >
          features.wickets_lost

        ) {

          throw new Error(
            "Recent runs or wickets cannot exceed the innings totals."
          );

        }

        delete features.overs;

        features.balls_bowled = balls;

        features.over_number = completedOvers;

        features.current_run_rate =
          Number(
            (
              features.runs_so_far * 6 / balls
            ).toFixed(4)
          );

      }

      const missing = metadata.features.filter(
        (field) =>
          !Object.prototype.hasOwnProperty.call(
            features,
            field
          )
      );

      if (missing.length) {

        throw new Error(
          "Missing model inputs: " +
          missing.join(", ")
        );

      }

      setBusy(true);

      const response = await api.post(

        "/ml/predict/" + modelId,

        features,

        {
          timeout: 65000
        }

      );

      const result = response.data?.data;

      if (
        !response.data?.success ||
        !result?.success ||
        result.model !== modelId
      ) {

        throw new Error(
          "The selected model did not return a valid result."
        );

      }

      if (result.missing_features_filled?.length) {

        throw new Error(
          "The model reported missing inputs: " +
          result.missing_features_filled.join(", ")
        );

      }

      if (result.extra_features_ignored?.length) {

        throw new Error(
          "Unexpected inputs were received. Check model configuration."
        );

      }

      const percentage = item.suffix === "%";

      const prediction = percentage

        ? result.probability_percent

        : result.prediction;

      if (!Number.isFinite(prediction)) {

        throw new Error(
          "The model returned an invalid prediction."
        );

      }

      if (
        percentage &&
        (prediction < 0 || prediction > 100)
      ) {

        throw new Error(
          "The returned probability is outside the valid range."
        );

      }

      setAnswer({

        value: prediction.toFixed(2) +
          (percentage ? "%" : " runs"),

        adjusted: Boolean(result.adjusted),

        balls: features.balls_bowled,

        runRate: features.current_run_rate,

        runs: features.runs_so_far,

        wickets: features.wickets_lost,

        team: features.team,

        opposition: features.opposition,

        count: metadata.features.length

      });

    } catch (err) {

      const message =

        err.response?.data?.error ||

        err.response?.data?.message ||

        err.message ||

        "Unable to generate a prediction.";

      setError(
        typeof message === "string"
          ? message
          : "Check the model inputs and ML server."
      );

    } finally {

      setBusy(false);

    }

  }

  const inputStyle =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100";

  return (

    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 lg:col-span-2">

      <div className="mb-6 flex items-start justify-between gap-3">

        <div>

          <h2 className="text-xl font-bold text-slate-900">

            {item.name}

          </h2>

          <p className="mt-1 text-sm text-slate-500">

            {item.description}

          </p>

        </div>

        <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">

          Manual mode

        </span>

      </div>

      {["batter_score", "player_performance"].includes(modelId) && (

        <p className="mb-4 border-l-2 border-amber-400 pl-3 text-sm leading-6 text-amber-800">

          Demonstration estimate. Player and team names are not reliable inputs for this trained model.

        </p>

      )}

      {!metadata && !error && (

        <p className="py-8 text-sm text-slate-500">

          Loading model inputs...

        </p>

      )}

      {metadata && (

        <form

          onSubmit={generatePrediction}

          onChange={() => {

            setAnswer("");

            setError("");

          }}

        >

          <fieldset

            disabled={busy}

            className="grid min-w-0 gap-5 sm:grid-cols-2"

          >

            {fields.map((field) => (

              <label

                key={field}

                className="min-w-0 text-sm font-semibold text-slate-700"

              >

                {fieldLabel(field)}

                {isInnings && field === "match_type" ? (

                  <select

                    name={field}

                    className={inputStyle}

                    required

                  >

                    <option value="T20">T20</option>

                    <option value="IT20">International T20</option>

                    <option value="ODI">ODI</option>

                    <option value="Test">Test</option>

                    <option value="ODM">One Day Match</option>

                    <option value="MDM">Multi Day Match</option>

                  </select>

                ) : (

                  <input

                    name={field}

                    required

                    type={
                      isNumeric(field)
                        ? "number"
                        : "text"
                    }

                    inputMode={
                      field === "overs"
                        ? "decimal"
                        : undefined
                    }

                    min={
                      isInnings && isNumeric(field)
                        ? field === "innings_number"
                          ? 1
                          : 0
                        : undefined
                    }

                    max={

                      isInnings

                        ? ({

                            innings_number: 4,

                            wickets_lost: 9,

                            recent_wickets: 9

                          })[field]

                        : undefined

                    }

                    step={
                      isNumeric(field)
                        ? isInnings
                          ? 1
                          : "any"
                        : undefined
                    }

                    placeholder={

                      examples[field]

                        ? "Example: " + examples[field]

                        : "Enter " + fieldLabel(field).toLowerCase()

                    }

                    className={inputStyle}

                  />

                )}

                {isInnings && field === "overs" && (

                  <span className="mt-1 block text-xs font-normal text-slate-500">

                    10.3 means 10 overs and 3 balls.

                  </span>

                )}

              </label>

            ))}

          </fieldset>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">

            <span className="text-xs text-slate-500">

              {metadata.features.length} model features

            </span>

            <button

              type="reset"

              disabled={busy}

              onClick={() => {

                setAnswer("");

                setError("");

              }}

              className="text-sm font-semibold text-emerald-700"

            >

              Reset inputs

            </button>

          </div>

          <button

            type="submit"

            disabled={busy}

            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"

          >

            {busy ? (

              <RefreshCw className="h-5 w-5 animate-spin" />

            ) : (

              <Brain className="h-5 w-5" />

            )}

            {busy
              ? "Generating prediction..."
              : "Generate Prediction"}

          </button>

        </form>

      )}

      {error && (

        <div

          role="alert"

          className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800"

        >

          <p className="font-semibold">

            Prediction unavailable

          </p>

          <p className="mt-1">

            {error}

          </p>

          {!metadata && (

            <button

              type="button"

              onClick={() => setRetry((n) => n + 1)}

              className="mt-3 font-bold underline"

            >

              Try again

            </button>

          )}

        </div>

      )}

      {answer && (

        <div

          role="status"

          className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-6"

        >

          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">

            <CheckCircle2 className="h-5 w-5" />

            {item.name} estimate

          </div>

          <p className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">

            {answer.value}

          </p>

          {isInnings && (

            <div className="mt-4 space-y-2 text-sm text-slate-700">

              <p className="font-semibold">

                {answer.team} vs {answer.opposition}

              </p>

              <div className="flex flex-wrap gap-5">

                <span>

                  Score <strong>

                    {answer.runs}/{answer.wickets}

                  </strong>

                </span>

                <span>

                  Legal balls <strong>{answer.balls}</strong>

                </span>

                <span>

                  Run rate <strong>

                    {Number(answer.runRate).toFixed(2)}

                  </strong>

                </span>

              </div>

            </div>

          )}

          {answer.adjusted && (

            <p className="mt-3 text-xs text-amber-800">

              The raw estimate was below the current score.
              The current score is displayed as the minimum.

            </p>

          )}

          <p className="mt-4 text-xs leading-5 text-slate-600">

            Generated from your manual inputs using the trained ML model.
            Actual match outcomes may differ.

          </p>

        </div>

      )}

    </section>

  );

}




function QuickPredictionPanel({ item, openCustom }) {

  const modelId = item.id.replace(

    /[A-Z]/g,

    (letter) => "_" + letter.toLowerCase()

  );

  const samples = quickScenarios[modelId] || [];

  const [index, setIndex] = useState(0);

  const [busy, setBusy] = useState(false);

  const [answer, setAnswer] = useState(null);

  const [error, setError] = useState("");

  const row = samples[index];

  const requiresReview = [

    "batter_score",

    "bowler_runs",

    "player_performance"

  ].includes(modelId);

  const isBowler = modelId.startsWith("bowler");

  function getPlayer(sample) {

    if (isBowler) {

      return sample.bowler;

    }

    return (

      sample.player ||

      sample.player_name ||

      sample.batter

    );

  }

  function formatField(field) {

    return field

      .replace(/_/g, " ")

      .replace(

        /\b\w/g,

        (letter) => letter.toUpperCase()

      );

  }

  function formatNumber(value) {

    if (typeof value !== "number") {

      return String(value);

    }

    return Number.isInteger(value)

      ? value.toLocaleString("en-IN")

      : Number(value.toFixed(3)).toString();

  }

  function scenarioLabel(sample, number) {

    return [

      String(number + 1).padStart(2, "0"),

      getPlayer(sample),

      sample.team && sample.opposition

        ? sample.team + " vs " + sample.opposition

        : sample.team,

      sample.match_type,

      sample.season

    ].filter(Boolean).join(" / ");

  }

  async function generate() {

    if (busy || !row) return;

    setBusy(true);

    setAnswer(null);

    setError("");

    try {

      const response = await api.post(

        "/ml/predict/" + modelId,

        row,

        {
          timeout: 65000
        }

      );

      const result = response.data?.data;

      if (

        !response.data?.success ||

        !result?.success ||

        result.model !== modelId

      ) {

        throw new Error(
          "The model response could not be verified."
        );

      }

      if (

        result.missing_features_filled?.length ||

        result.extra_features_ignored?.length

      ) {

        throw new Error(
          "The stored example does not match the current model inputs."
        );

      }

      const percentage = item.suffix === "%";

      const value = percentage

        ? result.probability_percent

        : result.prediction;

      if (

        !Number.isFinite(value) ||

        value < 0 ||

        (percentage && value > 100)

      ) {

        throw new Error(
          "The model returned an invalid estimate."
        );

      }

      setAnswer({

        value,

        percentage,

        adjusted: Boolean(result.adjusted)

      });

    } catch (err) {

      setError(

        err.response?.data?.message ||

        err.message ||

        "Unable to contact the ML service."

      );

    } finally {

      setBusy(false);

    }

  }

  if (!row) {

    return (

      <section className="p-6 lg:col-span-2">

        Historical examples are unavailable.

      </section>

    );

  }

  const summary = [

    ["Player", getPlayer(row)],

    ["Team", row.team],

    ["Opposition", row.opposition],

    ["Format", row.match_type],

    ["Season", row.season],

    ["Innings", row.innings_number],

    ["Team runs", row.runs_so_far],

    ["Wickets lost", row.wickets_lost],

    ["Batter runs", row.batter_runs_so_far],

    ["Balls faced", row.batter_balls_faced],

    ["Runs conceded", row.runs_conceded_so_far],

    ["Wickets taken", row.wickets_taken_so_far],

    ["Legal balls", row.balls_bowled],

    ["Run rate", row.current_run_rate]

  ].filter(

    ([, value]) =>

      value !== undefined &&

      value !== null &&

      value !== ""

  );

  return (

    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 lg:col-span-2">

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div>

          <h2 className="text-xl font-bold text-slate-900">

            {item.name}

          </h2>

          <p className="mt-1 text-sm text-slate-500">

            {item.description}

          </p>

        </div>

        <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">

          Historical example

        </span>

      </div>

      <div className="mt-6">

        <label

          htmlFor="quickScenario"

          className="mb-2 block text-sm font-semibold text-slate-700"

        >

          Choose a scenario

        </label>

        <select

          id="quickScenario"

          disabled={busy}

          value={index}

          onChange={(event) => {

            setIndex(Number(event.target.value));

            setAnswer(null);

            setError("");

          }}

          className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"

        >

          {samples.map((sample, number) => (

            <option

              key={number}

              value={number}

            >

              {scenarioLabel(sample, number)}

            </option>

          ))}

        </select>

      </div>

      <div className="mt-6 border-y border-slate-100 py-5">

        <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-emerald-700">

          Scenario overview

        </h3>

        <dl className="grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-3">

          {summary.map(([label, value]) => (

            <div key={label} className="min-w-0">

              <dt className="text-xs font-medium text-slate-500">

                {label}

              </dt>

              <dd className="mt-1 break-words text-base font-bold text-slate-900">

                {formatNumber(value)}

              </dd>

            </div>

          ))}

        </dl>

      </div>

      {requiresReview && (

        <p className="mt-4 border-l-2 border-amber-400 pl-3 text-xs leading-5 text-amber-800">

          {modelId === "bowler_runs"

            ? "Historical replay only. This model uses final bowling figures and cannot forecast live bowling runs."

            : "Demonstration estimate. Player and team names were treated as numbers during training. This estimate is not personalised."}

        </p>

      )}

      <button

        type="button"

        disabled={busy}

        onClick={generate}

        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"

      >

        {busy ? (

          <RefreshCw className="h-5 w-5 animate-spin" />

        ) : (

          <Brain className="h-5 w-5" />

        )}

        {busy

          ? "Generating prediction..."

          : "Generate Prediction"}

      </button>

      {error && (

        <div

          role="alert"

          className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800"

        >

          <p className="font-bold">

            Prediction unavailable

          </p>

          <p className="mt-1">{String(error)}</p>

        </div>

      )}

      {answer && (

        <div

          role="status"

          className="mt-6 rounded-2xl bg-slate-900 p-6 text-white"

        >

          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">

            <CheckCircle2 className="h-5 w-5" />

            {item.name} estimate

          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-2">

            <strong className="text-4xl font-black tracking-tight sm:text-5xl">

              {answer.value.toFixed(2)}

            </strong>

            <span className="text-xl font-semibold text-emerald-300">

              {answer.percentage ? "%" : "runs"}

            </span>

          </div>

          {answer.percentage && (

            <div

              role="progressbar"

              aria-label="Predicted probability"

              aria-valuenow={answer.value}

              aria-valuemin={0}

              aria-valuemax={100}

              className="mt-5 h-2 overflow-hidden rounded-full bg-slate-700"

            >

              <div

                className="h-full rounded-full bg-emerald-400"

                style={{

                  width: answer.value + "%"

                }}

              />

            </div>

          )}

          {answer.adjusted && (

            <p className="mt-3 text-xs text-amber-200">

              The estimate was adjusted to the current score.

            </p>

          )}

          <p className="mt-4 text-xs leading-5 text-slate-300">

            Generated by the trained ML model using historical inputs.
            This example does not measure model accuracy.

          </p>

        </div>

      )}

      <details className="mt-6 border-t border-slate-100 pt-4">

        <summary className="cursor-pointer text-sm font-semibold text-slate-600 hover:text-emerald-700">

          View {Object.keys(row).length} model inputs

        </summary>

        <div className="mt-4 max-h-80 overflow-y-auto pr-2">

          {Object.entries(row).map(([key, value]) => (

            <div

              key={key}

              className="flex justify-between gap-4 border-b border-slate-100 py-2.5 text-sm"

            >

              <span className="text-slate-500">

                {formatField(key)}

              </span>

              <strong className="break-all text-right text-slate-800">

                {String(value)}

              </strong>

            </div>

          ))}

        </div>

      </details>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">

        <p className="text-xs text-slate-500">

          {samples.length} historical scenarios available

        </p>

        {modelId !== "bowler_runs" && (

          <button

            type="button"

            disabled={busy}

            onClick={openCustom}

            className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"

          >

            Enter my own values

          </button>

        )}

      </div>

    </section>

  );

}

