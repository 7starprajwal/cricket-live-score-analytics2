import { TrendingUp } from "lucide-react";

const PerformanceChart = ({
  data = [],
  labelKey = "label",
  valueKey = "value",
  title = "Performance",
}) => {
  if (!Array.isArray(data) || data.length === 0) {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-xl bg-slate-50">
        <p className="text-sm text-slate-400">
          No performance data available.
        </p>
      </div>
    );
  }

  const values = data.map((item) => {
    const value = Number(item?.[valueKey]);
    return Number.isFinite(value) ? value : 0;
  });

  const maxValue = Math.max(...values, 1);

  return (
    <div>
      <div className="mb-5 flex items-center gap-2">
        <TrendingUp
          size={17}
          className="text-emerald-600"
        />

        <h4 className="text-sm font-bold text-slate-800">
          {title}
        </h4>
      </div>

      <div className="flex h-64 items-end gap-2 overflow-x-auto border-b border-l border-slate-200 px-3 pb-0 pt-5">
        {data.map((item, index) => {
          const value = values[index];

          const height = Math.max(
            4,
            (value / maxValue) * 100
          );

          return (
            <div
              key={`${item?.[labelKey] || "item"}-${index}`}
              className="group flex h-full min-w-12 flex-1 flex-col items-center justify-end"
            >
              <div className="relative flex w-full flex-1 items-end justify-center">
                <div
                  className="w-7 rounded-t-lg bg-emerald-500 transition-all duration-300 group-hover:bg-emerald-600"
                  style={{
                    height: `${height}%`,
                  }}
                  title={`${value}`}
                >
                  <div className="flex -translate-y-6 justify-center opacity-0 transition group-hover:opacity-100">
                    <span className="rounded-md bg-slate-900 px-2 py-1 text-[10px] font-bold text-white">
                      {value}
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-3 max-w-16 truncate text-center text-[10px] font-medium text-slate-400">
                {item?.[labelKey] || `#${index + 1}`}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
        <span>Lowest</span>
        <span>Highest: {maxValue}</span>
      </div>
    </div>
  );
};

export default PerformanceChart;