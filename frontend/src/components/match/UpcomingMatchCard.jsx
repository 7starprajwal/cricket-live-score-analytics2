import { CalendarDays, Clock, MapPin, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../common/Badge";
import { getMatchTypeLabel, getTeamName } from "../../utils/helpers";
import { formatDateTime } from "../../utils/formatters";

const UpcomingMatchCard = ({ match }) => {
  const matchId = match?.matchId || match?.id;

  const teams = Array.isArray(match?.teams)
    ? match.teams
    : [];

  return (
    <Link
      to={`/matches/${matchId}`}
      className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
    >
      <div className="flex items-center justify-between gap-3">
        <Badge variant="info" size="sm">
          UPCOMING
        </Badge>

        <Badge variant="default" size="sm">
          {getMatchTypeLabel(match?.matchType)}
        </Badge>
      </div>

      <h3 className="mt-4 line-clamp-2 text-sm font-bold leading-5 text-slate-900">
        {match?.name || "Upcoming Cricket Match"}
      </h3>

      <div className="mt-4 space-y-2">
        {teams.slice(0, 2).map((team, index) => (
          <div
            key={`${getTeamName(team)}-${index}`}
            className="rounded-xl bg-slate-50 px-4 py-3"
          >
            <span className="text-sm font-semibold text-slate-700">
              {getTeamName(team)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
        {match?.dateTimeGMT && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CalendarDays
              size={14}
              className="text-emerald-600"
            />

            <span>
              {formatDateTime(match.dateTimeGMT)}
            </span>
          </div>
        )}

        {match?.venue && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <MapPin
              size={14}
              className="text-slate-400"
            />

            <span className="truncate">
              {match.venue}
            </span>
          </div>
        )}

        {match?.status && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Clock
              size={14}
              className="text-slate-400"
            />

            <span className="line-clamp-1">
              {match.status}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-end">
        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
          Match details
          <ChevronRight
            size={15}
            className="transition group-hover:translate-x-1"
          />
        </span>
      </div>
    </Link>
  );
};

export default UpcomingMatchCard;