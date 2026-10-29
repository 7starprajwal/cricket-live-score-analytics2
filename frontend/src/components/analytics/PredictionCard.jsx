import {
  Brain,
  CheckCircle2,
  Info,
  TrendingUp,
} from "lucide-react";

const PredictionCard = ({
  title,
  prediction,
  unit = "",
  confidence,
  description,
  modelName,
}) => {
  const numericPrediction =
    typeof prediction === "number"
      ? prediction
      : Number(prediction);

  const displayPrediction = Number.isFinite(
    numericPrediction
  )
    ? numericPrediction.toFixed(2)
    : prediction ?? "N/A";

  const numericConfidence =
    confidence !== undefined &&
    confidence !== null
      ? Number(confidence)
      : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Brain size={19} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              {title || "ML Prediction"}
            </h3>

            {modelName && (
              <p className="mt-0.5 text-[11px] text-slate-400">
                {modelName}
              </p>
            )}
          </div>
        </div>

        <TrendingUp
          size={18}
          className="text-slate-300"
        />
      </div>

      <div className="p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Predicted Value
        </p>

        <div className="mt-2 flex items-end gap-2">
          <p className="text-4xl font-black tracking-tight text-slate-950">
            {displayPrediction}
          </p>

          {unit && (
            <span className="mb-1 text-sm font-semibold text-slate-500">
              {unit}
            </span>
          )}
        </div>

        {description && (
          <div className="mt-4 flex gap-2 rounded-xl bg-slate-50 p-3">
            <Info
              size={15}
              className="mt-0.5 shrink-0 text-slate-400"
            />

            <p className="text-xs leading-5 text-slate-500">
              {description}
            </p>
          </div>
        )}

        {numericConfidence !== null && (
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-500">
                Confidence
              </span>

              <span className="font-bold text-emerald-700">
                {numericConfidence.toFixed(1)}%
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(0, numericConfidence)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
          <CheckCircle2
            size={14}
            className="text-emerald-500"
          />

          <span>
            Generated using the cricket ML prediction service
          </span>
        </div>
      </div>
    </div>
  );
};

export default PredictionCard;