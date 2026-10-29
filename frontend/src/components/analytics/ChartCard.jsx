import { BarChart3, Maximize2 } from "lucide-react";

const ChartCard = ({
  title,
  description,
  children,
  action,
  className = "",
}) => {
  return (
    <section
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <BarChart3 size={19} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              {title || "Analytics Chart"}
            </h3>

            {description && (
              <p className="mt-0.5 text-xs text-slate-400">
                {description}
              </p>
            )}
          </div>
        </div>

        {action ? (
          action
        ) : (
          <button
            type="button"
            className="hidden rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 sm:block"
            aria-label="Expand chart"
          >
            <Maximize2 size={16} />
          </button>
        )}
      </div>

      <div className="p-5">
        {children || (
          <div className="flex min-h-64 items-center justify-center rounded-xl bg-slate-50">
            <p className="text-sm text-slate-400">
              No chart data available.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default ChartCard;