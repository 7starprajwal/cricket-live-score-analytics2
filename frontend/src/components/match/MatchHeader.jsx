import { ArrowLeft, CalendarDays, MapPin, Radio } from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../common/Badge";
import {
  getMatchTypeLabel,
  getMatchState,
  getTeamName,
} from "../../utils/helpers";
import { formatDateTime } from "../../utils/formatters";

const MatchHeader = ({ match }) => {
  if (!match) {
    return null;
  }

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

  const teams = Array.isArray(match.teams)
    ? match.teams
    : [];

  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">

        {/* Back */}
        <Link
          to="/matches"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-600"
        >
          <ArrowLeft size={17} />
          Back to matches
        </Link>

        {/* Top information */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={currentState.variant}
                size="sm"
              >
                {currentState.label}
              </Badge>

              <Badge variant="default" size="sm">
                {getMatchTypeLabel(match.matchType)}
              </Badge>
            </div>

            <h1 className="mt-3 max-w-3xl text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
              {match.name || "Cricket Match"}
            </h1>

            {match.seriesId && (
              <p className="mt-2 text-sm text-slate-500">
                Series ID: {match.seriesId}
              </p>
            )}
          </div>

          {state === "live" && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-bold text-red-600">
              <Radio size={17} />
              Live now
            </div>
          )}
        </div>

        {/* Teams */}
        <div className="mt-8 grid gap-3 sm:grid-cols-2">

          {teams.slice(0, 2).map((team, index) => {
            const score = match.score?.[index];

            return (
              <div
                key={`${getTeamName(team)}-${index}`}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Team {index + 1}
                </p>

                <div className="mt-2 flex items-center justify-between gap-4">
                  <h2 className="text-lg font-bold text-slate-900">
                    {getTeamName(team)}
                  </h2>

                  {score && (
                    <div className="text-right">
                      <p className="text-xl font-black text-slate-950">
                        {score.r ?? 0}/{score.w ?? 0}
                      </p>

                      {score.o !== undefined && (
                        <p className="text-xs text-slate-400">
                          {score.o} overs
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

        </div>

        {/* Match metadata */}
        <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 text-sm text-slate-500 sm:flex-row sm:flex-wrap sm:items-center">

          {match.venue && (
            <div className="flex items-center gap-2">
              <MapPin
                size={16}
                className="text-slate-400"
              />
              <span>{match.venue}</span>
            </div>
          )}

          {match.dateTimeGMT && (
            <div className="flex items-center gap-2">
              <CalendarDays
                size={16}
                className="text-slate-400"
              />
              <span>
                {formatDateTime(match.dateTimeGMT)}
              </span>
            </div>
          )}

        </div>

        {/* Status */}
        {match.status && (
          <div className="mt-5 rounded-xl bg-emerald-50 px-4 py-3">
            <p className="text-sm font-semibold text-emerald-700">
              {match.status}
            </p>
          </div>
        )}

      </div>
    </section>
  );
};

export default MatchHeader;