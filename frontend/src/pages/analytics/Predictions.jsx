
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
    description: "Projected runs conceded by the bowler",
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
    description: "Estimated player performance probability",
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

const Predictions = () => {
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

  const displayedPrediction = selectedModelNeedsKnownPlayer
    ? null
    : prediction;

  const successfulModels = Object.values(result?.modelStatus || {}).filter(
    (status) => status?.success === true
  ).length;

  const loadMatches = useCallback(async () => {
    setLoadingMatches(true);
    setMatchError("");

    try {
      const response = await api.get("/cricket/matches/current");
      const availableMatches = extractMatches(response);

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
          "No matches are currently available from the backend."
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
    loadMatches();
  }, [loadMatches]);

  const handlePredict = async (event) => {
    event.preventDefault();

    if (!matchId) {
      setError("Select a match before generating predictions.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await getLivePrediction(matchId);

      if (!response?.success || !response?.data) {
        throw new Error(
          response?.message || "No prediction data was returned."
        );
      }

      const data = response.data;

      const successfulCount = Object.values(data.modelStatus || {}).filter(
        (status) => status?.success === true
      ).length;

      if (successfulCount === 0) {
        throw new Error(
          "All ML models failed. Check that the Python ML server is running."
        );
      }

      setResult(data);

      if (successfulCount < models.length) {
        setError(
          `${successfulCount} of ${models.length} models returned successful responses. Some predictions may be unavailable.`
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
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Analytics
        </a>

        <header className="mb-8">
          <div className="mb-2 flex items-center gap-2 text-purple-600">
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
        </header>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-1 font-bold text-slate-900">Select Model</h2>

            <p className="mb-5 text-sm text-slate-500">
              Choose the prediction you want to inspect.
            </p>

            <div className="space-y-3">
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
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      active
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`rounded-lg p-2 ${
                          active
                            ? "bg-blue-600 text-white"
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

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3">
                <Icon className="h-5 w-5 text-blue-600" />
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
                  disabled={loadingMatches}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-50"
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
                disabled={loadingMatches || matches.length === 0}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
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
                <div className="rounded-2xl border border-green-200 bg-green-50 p-6">
                  <div className="flex items-start gap-4">
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-green-600" />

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

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-sm text-slate-500">Current Score</p>

                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {score?.runs ?? "—"}/{score?.wickets ?? "—"}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {score?.balls ?? "—"} legal balls · Run rate{" "}
                      {typeof score?.runRate === "number"
                        ? score.runRate.toFixed(2)
                        : "—"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-sm text-slate-500">Batter</p>

                    <p className="mt-1 font-bold text-slate-900">
                      {batterKnown ? result.batter.name : "Player unavailable"}
                    </p>

                    {batterKnown ? (
                      <p className="mt-1 text-sm text-slate-500">
                        {result.batter.runs ?? 0} runs from{" "}
                        {result.batter.balls ?? 0} balls
                      </p>
                    ) : (
                      <p className="mt-1 text-sm text-amber-700">
                        No verified player identity returned
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-sm text-slate-500">Bowler</p>

                    <p className="mt-1 font-bold text-slate-900">
                      {bowlerKnown ? result.bowler.name : "Player unavailable"}
                    </p>

                    {bowlerKnown ? (
                      <p className="mt-1 text-sm text-slate-500">
                        Projected runs:{" "}
                        {formatPrediction(result.bowler.projectedRuns)}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm text-amber-700">
                        No verified player identity returned
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-sm text-slate-500">
                      Player Performance
                    </p>

                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {batterKnown
                        ? formatPrediction(
                            result.playerPerformance?.probability,
                            "%"
                          )
                        : "Unavailable"}
                    </p>

                    {!batterKnown && (
                      <p className="mt-1 text-sm text-amber-700">
                        Requires verified batter information
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 className="font-bold text-slate-900">
                      All Model Results
                    </h3>

                    <span className="text-xs text-slate-500">
                      {successfulModels} of {models.length} successful
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {models.map((item) => {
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
                        playerUnavailable || status?.success !== true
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
                                  : "Model responded"}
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
        </div>
      </div>
    </main>
  );
};

export default Predictions;
