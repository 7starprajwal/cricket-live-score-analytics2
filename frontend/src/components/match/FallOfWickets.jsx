import { AlertTriangle } from "lucide-react";
import EmptyState from "../common/EmptyState";

const FallOfWickets = ({ wickets = [] }) => {
  if (!Array.isArray(wickets) || wickets.length === 0) {
    return (
      <EmptyState
        title="Fall of wickets unavailable"
        message="Fall of wickets information is not available for this match yet."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
        <div className="flex items-center gap-2">
          <AlertTriangle
            size={18}
            className="text-amber-600"
          />

          <h2 className="font-bold text-slate-900">
            Fall of Wickets
          </h2>
        </div>
      </div>

      <div className="p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {wickets.map((wicket, index) => {
            const player =
              wicket.playerOut ||
              wicket.player ||
              wicket.batter ||
              wicket.name ||
              "Unknown";

            const score =
              wicket.score ??
              wicket.runs ??
              wicket.teamScore ??
              "-";

            const over =
              wicket.over ??
              wicket.overNumber ??
              wicket.ball ??
              "-";

            return (
              <div
                key={`${player}-${index}`}
                className="rounded-xl border border-slate-100 bg-slate-50 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Wicket {index + 1}
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {player}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-black text-slate-900">
                      {score}
                    </p>

                    <p className="text-xs text-slate-400">
                      {typeof over === "number"
                        ? `Over ${over}`
                        : over}
                    </p>
                  </div>
                </div>

                {wicket.kind && (
                  <p className="mt-3 text-xs font-medium capitalize text-red-600">
                    {wicket.kind}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FallOfWickets;