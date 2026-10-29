import { Activity, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../common/Badge";
import {
  getMatchTypeLabel,
  getTeamName,
} from "../../utils/helpers";

const LiveMatchCard = ({ match }) => {
  const matchId = match?.matchId || match?.id;

  const teams = Array.isArray(match?.teams)
    ? match.teams
    : [];

  const team1 = teams[0];
  const team2 = teams[1];

  return (
    <Link
      to={`/matches/${matchId}`}
      className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>

          <span className="text-xs font-bold uppercase tracking-wide text-red-600">
            Live
          </span>
        </div>

        <Badge variant="default" size="sm">
          {getMatchTypeLabel(match?.matchType)}
        </Badge>
      </div>

      {/* Match name */}
      <h3 className="mt-4 line-clamp-2 text-sm font-bold leading-5 text-slate-900">
        {match?.name || "Cricket Match"}
      </h3>

      {/* Teams */}
      <div className="mt-4 space-y-2">
        {[team1, team2].map((team, index) => {
          if (!team) return null;

          return (
            <div
              key={`${getTeamName(team)}-${index}`}
              className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3"
            >
              <span className="text-sm font-semibold text-slate-700">
                {getTeamName(team)}
              </span>

              {match?.score?.[index] && (
                <span className="text-sm font-bold text-slate-900">
                  {match.score[index]?.r || 0}/
                  {match.score[index]?.w || 0}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Status */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Activity size={14} className="text-emerald-600" />
          <span>
            {match?.status || "Match in progress"}
          </span>
        </div>

        <ChevronRight
          size={17}
          className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-emerald-600"
        />
      </div>
    </Link>
  );
};

export default LiveMatchCard;