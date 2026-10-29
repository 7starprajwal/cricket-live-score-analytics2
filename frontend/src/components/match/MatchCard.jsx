import { ChevronRight, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../common/Badge";
import {
  getMatchTypeLabel,
  getMatchState,
  getTeamName,
} from "../../utils/helpers";
import { formatDateTime } from "../../utils/formatters";

const MatchCard = ({ match }) => {
  const matchId = match?.matchId || match?.id;
  const state = getMatchState(match);

  const stateConfig = {
    live: {
      label: "LIVE",
      variant: "live",
    },
    completed: {
      label: "COMPLETED",
      variant: "success",
    },
    upcoming: {
      label: "UPCOMING",
      variant: "info",
    },
  };

  const currentState =
    stateConfig[state] || stateConfig.upcoming;

  const teams = Array.isArray(match?.teams)
    ? match.teams
    : [];

  return (
    <Link
      to={`/matches/${matchId}`}
      className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <Badge
          variant={currentState.variant}
          size="sm"
        >
          {currentState.label}
        </Badge>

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
        {teams.slice(0, 2).map((team, index) => {
          const score = match?.score?.[index];

          return (
            <div
              key={`${getTeamName(team)}-${index}`}
              className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3"
            >
              <span className="text-sm font-semibold text-slate-700">
                {getTeamName(team)}
              </span>

              {score && (
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-900">
                    {score.r ?? 0}/{score.w ?? 0}
                  </p>

                  {score.o !== undefined && (
                    <p className="text-[11px] text-slate-400">
                      {score.o} overs
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Venue / date */}
      <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
        {match?.venue && (
          <p className="truncate text-xs text-slate-500">
            {match.venue}
          </p>
        )}

        {match?.dateTimeGMT && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CalendarDays size={14} />
            {formatDateTime(match.dateTimeGMT)}
          </div>
        )}
      </div>

      {/* Status */}
      {match?.status && (
        <p className="mt-3 line-clamp-2 text-xs font-medium text-slate-600">
          {match.status}
        </p>
      )}

      {/* Footer */}
      <div className="mt-4 flex items-center justify-end">
        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
          View match
          <ChevronRight
            size={15}
            className="transition group-hover:translate-x-1"
          />
        </span>
      </div>
    </Link>
  );
};

export default MatchCard;