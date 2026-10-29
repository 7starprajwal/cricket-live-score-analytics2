import { CATEGORY_FILTERS } from "../../utils/matchUtils";

export default function MatchCategoryFilter({
  value,
  onChange,
  counts,
  loading = false,
}) {
  return (
    <div
      role="group"
      aria-label="Filter matches by category"
      className="flex gap-2 overflow-x-auto pb-1"
    >
      {CATEGORY_FILTERS.map((item) => {
        const selected = value === item.value;
        const count = counts?.[item.value];

        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(item.value)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
              selected
                ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
            }`}
          >
            {item.label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${
                selected
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {loading && count === undefined ? "—" : count ?? 0}
            </span>
          </button>
        );
      })}
    </div>
  );
}