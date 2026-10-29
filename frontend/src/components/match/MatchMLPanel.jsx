import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  ChevronRight,
  LoaderCircle,
  Target,
  Zap,
} from "lucide-react";
import { getMatchPrediction } from "../../services/analyticsService";
import { buildPredictionRequest } from "../../utils/mlInput";

const round = (value) => Math.round(Number(value));

function MetricsLine({ metrics, typicalError }) {
  return (
    <p className="mt-3 text-xs leading-5 text-slate-500">
      Model quality on its test set: R² {metrics.testR2}, typical error about{" "}
      {round(typicalError)} runs. This is the average miss, not a confidence
      interval.
    </p>
  );
}

function InputsDetails({ inputs }) {
  if (!inputs) return null;

  return (
    <details className="mt-3 text-xs text-slate-500">
      <summary className="cursor-pointer font-bold text-slate-600">
        {inputs.filled.length} of {inputs.sent.length + inputs.filled.length}{" "}
        model inputs were not available
      </summary>
      <p className="mt-2 leading-5">
        These inputs were filled with 0 or "unknown" by the ML service:{" "}
        {inputs.filled.join(", ") || "none"}.
      </p>
    </details>
  );
}

function Refused({ title, reason }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-extrabold text-slate-800">{title}</p>
      <p className="mt-2 flex items-start gap-2 text-sm text-slate-500">
        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
        <span>Not shown: {reason}</span>
      </p>
    </div>
  );
}

export default function MatchMLPanel({ match, teams, inningsInfo, isLive }) {
  const request = buildPredictionRequest({ match, teams, inningsInfo, isLive });

  const [result, setResult] = useState(null);
  const [ranFor, setRanFor] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const changed = Boolean(result && request.ready && ranFor !== request.signature);

  const run = async () => {
    if (!request.ready || loading) return;

    setLoading(true);
    setError("");

    try {
      const data = await getMatchPrediction(request.payload);
      setResult(data);
      setRanFor(request.signature);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "The prediction request failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-white p-2.5">
            <BarChart3 size={20} className="text-emerald-700" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900">
              Machine learning estimates
            </h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              These numbers come from your trained random forest models using
              the current innings state. They are estimates, not match facts,
              and they are only made on request.
            </p>
          </div>
        </div>

        {request.ready ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={run}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Zap size={16} />
              )}
              {loading
                ? "Running models..."
                : result
                  ? "Run again"
                  : "Run prediction"}
            </button>

            {changed && (
              <span className="text-xs font-semibold text-amber-700">
                The match has changed since this prediction was made.
              </span>
            )}
          </div>
        ) : (
          <p className="mt-4 flex items-start gap-2 text-sm text-slate-600">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
            <span>{request.reason}</span>
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        )}
      </div>

      {result && (
        <>
          {result.innings.status === "ok" ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
                <Target size={16} className="text-emerald-700" />
                Projected innings total
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                  model estimate
                </span>
              </p>
              <p className="mt-3 text-4xl font-black text-slate-900">
                {round(result.innings.projectedScore)}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Current: {result.innings.currentRuns}/
                {result.innings.currentWickets} after{" "}
                {result.innings.currentOvers} overs · format code{" "}
                {result.innings.formatCode}
              </p>
              {result.innings.adjusted && (
                <p className="mt-2 text-xs text-amber-700">
                  The model gave a value below the current score, so the
                  current score is shown.
                </p>
              )}
              <MetricsLine
                metrics={result.innings.metrics}
                typicalError={result.innings.typicalError}
              />
              <InputsDetails inputs={result.innings.inputs} />
            </div>
          ) : (
            <Refused
              title="Projected innings total"
              reason={result.innings.reason}
            />
          )}

          {result.batters.length === 0 && (
            <Refused
              title="Batter projections"
              reason="The provider has not marked any batter as currently batting."
            />
          )}

          {result.batters.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {result.batters.map((batter) =>
                batter.status === "ok" ? (
                  <div
                    key={batter.name}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <p className="text-sm font-extrabold text-slate-800">
                      {batter.name}
                      <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        model estimate
                      </span>
                    </p>
                    <p className="mt-3 text-4xl font-black text-slate-900">
                      {round(batter.projectedFinal)}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      projected final score · now {batter.currentRuns} (
                      {batter.currentBalls} balls) · about{" "}
                      {round(batter.expectedMoreRuns)} more runs
                    </p>
                    {batter.adjusted && (
                      <p className="mt-2 text-xs text-amber-700">
                        The model gave a value below the current score, so the
                        current score is shown.
                      </p>
                    )}
                    <MetricsLine
                      metrics={batter.metrics}
                      typicalError={batter.typicalError}
                    />
                    <InputsDetails inputs={batter.inputs} />
                  </div>
                ) : (
                  <Refused
                    key={batter.name}
                    title={batter.name || "Batter"}
                    reason={batter.reason}
                  />
                )
              )}
            </div>
          )}

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <p className="text-sm font-extrabold text-amber-900">Limitations</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-amber-900">
              {result.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
              <li>
                Bowler and wicket-risk models are not shown: they need to know
                who is bowling and ball-by-ball inputs, which the live data
                provider does not supply.
              </li>
            </ul>
          </div>
        </>
      )}

      <Link
        to="/analytics"
        className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:text-emerald-900"
      >
        Explore analytics
        <ChevronRight size={16} />
      </Link>
    </div>
  );
}