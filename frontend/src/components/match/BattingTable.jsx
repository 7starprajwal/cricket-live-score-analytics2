const BattingTable = ({ innings }) => {
  if (!innings) {
    return null;
  }

  const batting = Array.isArray(innings.batting)
    ? innings.batting
    : [];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
        <h3 className="font-bold text-slate-900">
          {innings.team || "Batting"}
        </h3>
      </div>

      {batting.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-500">
          No batting data available.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                <th className="px-5 py-3">Batter</th>
                <th className="px-3 py-3 text-right">R</th>
                <th className="px-3 py-3 text-right">B</th>
                <th className="px-3 py-3 text-right">4s</th>
                <th className="px-3 py-3 text-right">6s</th>
                <th className="px-5 py-3 text-right">SR</th>
              </tr>
            </thead>

            <tbody>
              {batting.map((player, index) => {
                const runs =
                  player.runs ??
                  player.r ??
                  0;

                const balls =
                  player.balls ??
                  player.b ??
                  0;

                const fours =
                  player.fours ??
                  player['4s'] ??
                  0;

                const sixes =
                  player.sixes ??
                  player['6s'] ??
                  0;

                const strikeRate =
                  player.strikeRate ??
                  player.sr ??
                  (balls > 0
                    ? ((runs / balls) * 100).toFixed(2)
                    : "0.00");

                return (
                  <tr
                    key={`${player.playerId || player.name || index}-${index}`}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <div>
                        <p className="font-semibold text-slate-800">
                          {player.batter ||
                            player.name ||
                            player.playerName ||
                            "Unknown"}
                        </p>

                        {player.dismissal && (
                          <p className="mt-0.5 text-xs text-slate-400">
                            {player.dismissal}
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-4 text-right font-bold text-slate-900">
                      {runs}
                    </td>

                    <td className="px-3 py-4 text-right text-slate-600">
                      {balls}
                    </td>

                    <td className="px-3 py-4 text-right text-slate-600">
                      {fours}
                    </td>

                    <td className="px-3 py-4 text-right text-slate-600">
                      {sixes}
                    </td>

                    <td className="px-5 py-4 text-right font-semibold text-slate-700">
                      {Number(strikeRate).toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default BattingTable;