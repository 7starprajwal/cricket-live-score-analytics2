import { ArrowUpRight, BarChart3 } from "lucide-react";

const AnalyticsCard = ({
  title,
  value,
  description,
  icon: Icon = BarChart3,
  trend,
  onClick,
}) => {
  const content = (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Icon size={21} />
        </div>

        {onClick && (
          <ArrowUpRight
            size={18}
            className="text-slate-300"
          />
        )}
      </div>

      <p className="mt-5 text-sm font-medium text-slate-500">
        {title || "Analytics"}
      </p>

      <p className="mt-1 text-2xl font-black text-slate-950">
        {value ?? "0"}
      </p>

      {description && (
        <p className="mt-2 text-xs leading-5 text-slate-400">
          {description}
        </p>
      )}

      {trend !== undefined && trend !== null && (
        <div className="mt-4 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          {trend}
        </div>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="block w-full text-left"
      >
        {content}
      </button>
    );
  }

  return content;
};

export default AnalyticsCard;