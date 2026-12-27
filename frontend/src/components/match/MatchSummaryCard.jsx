import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  MapPin,
  Trophy,
} from "lucide-react";
import {
  STATE_META,
  formatMatchDate,
  formatScore,
  getMatchId,
  getTeamScoreText,
  getTeamScores,
} from "../../utils/matchUtils";

const FORMAT_LABELS = { test: "TEST", odi: "ODI", t20: "T20" };

const STATUS_LINE = {
  live: "border-red-100 bg-red-50/60 text-red-800",
  upcoming: "border-emerald-100 bg-emerald-50/60 text-emerald-800",
  completed: "border-slate-200 bg-slate-50 text-slate-700",
  stale: "border-amber-200 bg-amber-50 text-amber-800",
  unknown: "border-slate-200 bg-slate-50 text-slate-600",
};

export default function MatchSummaryCard({ match, feedNoticeVisible = false }) {
  const id = getMatchId(match);
  const atStumps = match.liveState === "live" && /\bstumps\b/i.test(match?.status || "");
  const meta = STATE_META[match.liveState] || STATE_META.unknown;
  const parts = getTeamScores(match);

  const rows = parts.teams.length
    ? parts.teams.slice(0, 2)
    : [{ name: "Team information unavailable", innings: [], inferred: [] }];

  const international = match.category === "international";
  const unverified = match.categoryConfidence === "low";
  const format = FORMAT_LABELS[match.matchType];
  const showReason =
    match.liveState === "stale" ||
    match.liveState === "unknown" ||
    match.liveConflicting;
  const started = match.liveState === "live" || match.liveState === "stale";

  return (
    <Link
      to={`/matches/${encodeURIComponent(id)}`}
      className="group flex h-full min-w-0 flex-col overflow-hidden bg-white transition-colors duration-200 hover:bg-emerald-50/40 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-4 pb-1 sm:px-5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold tracking-wide ${atStumps ? "border-amber-200 bg-amber-50 text-amber-700" : meta.badge}`}
        >
          {!atStumps && match.liveState === "live" && (
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
          )}
          {atStumps ? "STUMPS" : meta.label.toUpperCase()}
        </span>

        <div className="flex items-center gap-1.5">
          <span
            title={match.categoryReason || undefined}
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
              international
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {international ? "International" : "Other"}
            {unverified ? " (unverified)" : ""}
          </span>

          {format && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
              {format}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-3 pb-4 pt-2 sm:px-5">
        <h3 className="text-sm font-semibold leading-6 text-slate-600 transition-colors group-hover:text-emerald-800 sm:text-base">
          {match.name || "Cricket match"}
        </h3>

        {/* MATCH INTERFACE 6P1 */}

        <div className="mt-3 space-y-2.5 lg:max-w-3xl">
          {rows.map((entry, index) => {
            const image = match.teamInfo?.find(
              (item) =>
                item?.name?.toLowerCase() === entry.name.toLowerCase() ||
                entry.name.toLowerCase().startsWith(item?.name?.toLowerCase())
            )?.image;

            const scoreText = getTeamScoreText(entry, parts, match.liveState);

            return (
              <div
                key={`${entry.name}-${index}`}
                className="flex min-w-0 items-center justify-between gap-3 py-0.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {image ? (
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      className="h-9 w-9 shrink-0 rounded-full border border-slate-100 bg-white object-contain"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100">
                      <Trophy size={15} className="text-slate-400" />
                    </span>
                  )}

                  <span className="break-words text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                    {entry.name}
                  </span>
                </div>

                {scoreText && (
                  <span className="max-w-[48%] text-right text-base font-bold tracking-tight tabular-nums text-slate-950 sm:text-xl">
                    {String(scoreText)
                      .split(/(\d+(?:\.\d+)? ov\b)/)
                      .map((part, i) =>

                        i % 2 ? (

                          <span
                            key={i}
                            className="ml-1 text-xs font-medium text-slate-500 sm:text-sm"
                          >
                            {part}
                          </span>

                        ) : (

                          <span
                            key={i}
                            className={
                              /yet to bat|not started/i.test(part)
                                ? "text-sm font-medium text-slate-500"
                                : ""
                            }
                          >
                            {part}
                          </span>

                        )

                      )}
                    {entry.inferred?.length > 0 && (
                      <span
                        title="The provider labelled this innings with both team names. It is assigned to this team by elimination."
                        className="ml-1.5 cursor-help rounded bg-slate-100 px-1 py-0.5 align-middle text-[9px] font-bold uppercase text-slate-500"
                      >
                        inferred
                      </span>
                    )}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {match.liveState !== "upcoming" && parts.unassigned.length > 0 && (
          <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <p className="font-semibold text-slate-600">
              Provider did not name a single team for:
            </p>
            {parts.unassigned.map((item, index) => (
              <p key={`${item?.innings}-${index}`} className="mt-1">
                {item?.innings || "Innings"}:{" "}
                <span className="font-bold text-slate-700">
                  {formatScore(item)}
                </span>
              </p>
            ))}
          </div>
        )}

        <p
          className={`mt-3 flex items-start gap-2 py-1 text-xs font-semibold leading-5 sm:text-sm ${
            atStumps
              ? "text-amber-700"
              : match.liveState === "live"
              ? "text-emerald-700"
              : match.liveState === "completed"
              ? "text-slate-700"
              : match.liveState === "upcoming"
              ? "text-blue-700"
              : "text-amber-700"
          }`}
        >
          <Activity size={14} className="mt-0.5 shrink-0" />
          <span>{match.status || "Match status unavailable"}</span>
        </p>

        {showReason && match.liveReason && !(feedNoticeVisible &&
          match.liveState === "stale" &&
          !match.liveConflicting &&
          match.liveReason?.trim() === "Stored score. Live updates are temporarily unavailable.") && (
          <p className="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>{match.liveReason}</span>
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs leading-5 text-slate-500">
          {match.venue && (
            <p className="flex items-start gap-2">
              <MapPin size={14} className="mt-0.5 shrink-0" />
              <span className="line-clamp-1">{match.venue}</span>
            </p>
          )}

          <p className="flex items-start gap-2">
            <CalendarDays size={14} className="mt-0.5 shrink-0" />
            <span>
              {started ? "Started " : ""}
              {formatMatchDate(match)}
            </span>
          </p>
        </div>
      </div>
    </Link>
  );
}