import { ArrowUpRight, ShieldCheck } from "lucide-react";

const AdminCard = ({
  title,
  value,
  description,
  icon: Icon = ShieldCheck,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition ${
        onClick
          ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-md"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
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
        {title || "Admin Metric"}
      </p>

      <p className="mt-1 text-3xl font-black text-slate-950">
        {value ?? 0}
      </p>

      {description && (
        <p className="mt-2 text-xs leading-5 text-slate-400">
          {description}
        </p>
      )}
    </div>
  );
};

export default AdminCard;