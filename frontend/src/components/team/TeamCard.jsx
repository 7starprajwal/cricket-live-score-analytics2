import { Link } from "react-router-dom";
import { ArrowRight, Shield } from "lucide-react";

const TeamCard = ({ team }) => {
  if (!team) return null;

  const teamId =
    team.teamId ||
    team.id ||
    team._id ||
    team.name;

  const name =
    team.name ||
    "Unknown Team";

  const shortName =
    team.shortName ||
    "";

  const image =
    team.image ||
    team.teamImage ||
    "";

  const country =
    team.country ||
    "";

  return (
    <Link
      to={`/teams/${encodeURIComponent(teamId)}`}
      className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="flex items-center gap-4 p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100">
          {image ? (
            <img
              src={image}
              alt={name}
              className="h-full w-full object-contain p-2"
              loading="lazy"
            />
          ) : (
            <Shield
              size={30}
              className="text-slate-400"
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold text-slate-900 group-hover:text-emerald-700">
            {name}
          </h3>

          {shortName && (
            <p className="mt-1 text-sm font-semibold text-slate-500">
              {shortName}
            </p>
          )}

          {country && (
            <p className="mt-1 text-xs text-slate-400">
              {country}
            </p>
          )}
        </div>

        <ArrowRight
          size={18}
          className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-600"
        />
      </div>

      <div className="grid grid-cols-3 border-t border-slate-100 bg-slate-50">
        <div className="border-r border-slate-100 px-3 py-3 text-center">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Played
          </p>

          <p className="mt-1 font-black text-slate-800">
            {team.matchesPlayed ?? 0}
          </p>
        </div>

        <div className="border-r border-slate-100 px-3 py-3 text-center">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Won
          </p>

          <p className="mt-1 font-black text-emerald-700">
            {team.won ?? 0}
          </p>
        </div>

        <div className="px-3 py-3 text-center">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Lost
          </p>

          <p className="mt-1 font-black text-red-600">
            {team.lost ?? 0}
          </p>
        </div>
      </div>
    </Link>
  );
};

export default TeamCard;