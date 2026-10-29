import { Users } from "lucide-react";
import EmptyState from "../common/EmptyState";

const Partnerships = ({ partnerships = [] }) => {
  if (!Array.isArray(partnerships) || partnerships.length === 0) {
    return (
      <EmptyState
        title="Partnership data unavailable"
        message="Partnership information is not available for this match yet."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
        <div className="flex items-center gap-2">
          <Users
            size={18}
            className="text-emerald-600"
          />

          <h2 className="font-bold text-slate-900">
            Partnerships
          </h2>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {partnerships.map((partnership, index) => {
          const playerOne =
            partnership.playerOne ||
            partnership.batter1 ||
            partnership.batterA ||
            partnership.players?.[0] ||
            "Batter 1";

          const playerTwo =
            partnership.playerTwo ||
            partnership.batter2 ||
            partnership.batterB ||
            partnership.players?.[1] ||
            "Batter 2";

          const runs =
            partnership.runs ??
            partnership.totalRuns ??
            partnership.score ??
            0;

          const balls =
            partnership.balls ??
            partnership.totalBalls ??
            0;

          const fours =
            partnership.fours ??
            partnership.boundaries4 ??
            0;

          const sixes =
            partnership.sixes ??
            partnership.boundaries6 ??
            0;

          const isCurrent =
            partnership.current === true ||
            partnership.isCurrent === true;

          return (
            <div
              key={`${playerOne}-${playerTwo}-${index}`}
              className="px-5 py-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-900">
                      {playerOne}
                    </p>

                    <span className="text-slate-300">
                      &
                    </span>

                    <p className="font-bold text-slate-900">
                      {playerTwo}
                    </p>

                    {isCurrent && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                        Current
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-slate-400">
                    Partnership {index + 1}
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-3 text-center">
                  <div>
                    <p className="text-xs text-slate-400">
                      Runs
                    </p>
                    <p className="mt-1 font-black text-slate-900">
                      {runs}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Balls
                    </p>
                    <p className="mt-1 font-bold text-slate-700">
                      {balls}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      4s
                    </p>
                    <p className="mt-1 font-bold text-slate-700">
                      {fours}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      6s
                    </p>
                    <p className="mt-1 font-bold text-slate-700">
                      {sixes}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Partnerships;