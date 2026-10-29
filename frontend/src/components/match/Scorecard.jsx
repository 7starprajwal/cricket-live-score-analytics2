import BattingTable from "./BattingTable";
import BowlingTable from "./BowlingTable";
import EmptyState from "../common/EmptyState";

const Scorecard = ({ scorecard }) => {
  if (!scorecard) {
    return (
      <EmptyState
        title="Scorecard unavailable"
        message="Scorecard data is not available for this match yet."
      />
    );
  }

  const innings = Array.isArray(scorecard.innings)
    ? scorecard.innings
    : [];

  if (innings.length === 0) {
    return (
      <EmptyState
        title="No innings available"
        message="There is no scorecard data available for this match."
      />
    );
  }

  return (
    <div className="space-y-6">
      {innings.map((inning, index) => (
        <section
          key={`${inning.team || "innings"}-${index}`}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                INNINGS {index + 1}
              </p>

              <h2 className="mt-1 text-xl font-black text-slate-950">
                {inning.team || `Innings ${index + 1}`}
              </h2>
            </div>

            {(inning.score !== undefined ||
              inning.runs !== undefined) && (
              <div className="text-right">
                <p className="text-2xl font-black text-slate-950">
                  {inning.score ??
                    inning.runs ??
                    0}
                  /
                  {inning.wickets ?? 0}
                </p>

                {inning.overs !== undefined && (
                  <p className="text-xs text-slate-400">
                    {inning.overs} overs
                  </p>
                )}
              </div>
            )}
          </div>

          <BattingTable innings={inning} />

          <BowlingTable innings={inning} />

          {inning.extras && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-bold text-slate-900">
                Extras
              </h3>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Object.entries(inning.extras).map(
                  ([key, value]) => (
                    <div
                      key={key}
                      className="rounded-xl bg-slate-50 p-3"
                    >
                      <p className="text-xs capitalize text-slate-400">
                        {key}
                      </p>

                      <p className="mt-1 font-bold text-slate-800">
                        {value ?? 0}
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </section>
      ))}
    </div>
  );
};

export default Scorecard;