import { Activity, CircleDot } from "lucide-react";
import EmptyState from "../common/EmptyState";

const Commentary = ({ balls = [], loading = false }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600" />
          Loading ball-by-ball commentary...
        </div>
      </div>
    );
  }

  if (!Array.isArray(balls) || balls.length === 0) {
    return (
      <EmptyState
        title="Commentary unavailable"
        message="Ball-by-ball commentary is not available for this match yet."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
        <div className="flex items-center gap-2">
          <Activity
            size={18}
            className="text-emerald-600"
          />

          <h2 className="font-bold text-slate-900">
            Ball-by-ball Commentary
          </h2>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {[...balls].reverse().map((ball, index) => {
          const runs =
            ball?.runs ||
            ball?.batterRuns ||
            {};

          const batterRuns =
            typeof runs === "number"
              ? runs
              : runs.runs ??
                runs.batter ??
                ball?.batterRuns ??
                0;

          const totalRuns =
            typeof runs === "number"
              ? runs
              : runs.total ??
                ball?.totalRuns ??
                batterRuns;

          const extras =
            ball?.extras || {};

          const wicket =
            ball?.wicket ||
            ball?.wickets;

          const over =
            ball?.overNumber ??
            ball?.over ??
            0;

          const delivery =
            ball?.deliveryNumber ??
            ball?.ball ??
            "";

          const batter =
            ball?.batter ||
            "Unknown batter";

          const bowler =
            ball?.bowler ||
            "Unknown bowler";

          const isBoundary =
            Number(batterRuns) === 4 ||
            Number(batterRuns) === 6;

          const isWicket = Boolean(wicket);

          return (
            <div
              key={`${over}-${delivery}-${index}`}
              className={`px-5 py-4 ${
                isWicket
                  ? "bg-red-50/50"
                  : isBoundary
                    ? "bg-emerald-50/40"
                    : ""
              }`}
            >
              <div className="flex gap-4">

                {/* Ball number */}
                <div className="w-14 shrink-0">
                  <div className="flex items-center gap-1 text-xs font-bold text-slate-500">
                    <CircleDot size={12} />
                    {over}.{delivery}
                  </div>
                </div>

                {/* Commentary */}
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-6 text-slate-700">
                    <span className="font-bold text-slate-900">
                      {bowler}
                    </span>

                    {" to "}

                    <span className="font-bold text-slate-900">
                      {batter}
                    </span>

                    {": "}

                    {isWicket ? (
                      <span className="font-semibold text-red-700">
                        Wicket
                        {wicket?.kind
                          ? `, ${wicket.kind}`
                          : ""}
                        {wicket?.playerOut
                          ? ` - ${wicket.playerOut}`
                          : ""}
                      </span>
                    ) : isBoundary ? (
                      <span className="font-semibold text-emerald-700">
                        {batterRuns === 6
                          ? "Six!"
                          : "Four!"}
                      </span>
                    ) : (
                      <span>
                        {totalRuns === 0
                          ? "No run."
                          : `${totalRuns} run${
                              totalRuns === 1
                                ? ""
                                : "s"
                            }.`}
                      </span>
                    )}
                  </p>

                  {/* Extras */}
                  {Object.keys(extras).length > 0 && (
                    <p className="mt-1 text-xs text-slate-400">
                      Extras:{" "}
                      {Object.entries(extras)
                        .map(
                          ([key, value]) =>
                            `${key}: ${value}`
                        )
                        .join(" • ")}
                    </p>
                  )}
                </div>

                {/* Runs */}
                <div className="shrink-0 text-right">
                  <span
                    className={`inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-xs font-black ${
                      isWicket
                        ? "bg-red-100 text-red-700"
                        : isBoundary
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {isWicket
                      ? "W"
                      : totalRuns}
                  </span>
                </div>

              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Commentary;