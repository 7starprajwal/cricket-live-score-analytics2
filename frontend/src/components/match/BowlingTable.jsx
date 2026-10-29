const BowlingTable = ({ innings }) => {
  if (!innings) {
    return null;
  }

  const bowling = Array.isArray(innings.bowling)
    ? innings.bowling
    : [];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
        <h3 className="font-bold text-slate-900">
          Bowling
        </h3>
      </div>

      {bowling.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-500">
          No bowling data available.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                <th className="px-5 py-3">Bowler</th>
                <th className="px-3 py-3 text-right">O</th>
                <th className="px-3 py-3 text-right">M</th>
                <th className="px-3 py-3 text-right">R</th>
                <th className="px-3 py-3 text-right">W</th>
                <th className="px-3 py-3 text-right">Econ</th>
                <th className="px-5 py-3 text-right">WD</th>
              </tr>
            </thead>

            <tbody>
              {bowling.map((player, index) => {
                const overs =
                  player.overs ??
                  player.o ??
                  "0.0";

                const maidens =
                  player.maidens ??
                  player.m ??
                  0;

                const runs =
                  player.runs ??
                  player.r ??
                  0;

                const wickets =
                  player.wickets ??
                  player.w ??
                  0;

                const wides =
                  player.wides ??
                  player.wd ??
                  0;

                const numericOvers = Number(overs);

                const economy =
                  player.economy ??
                  player.eco ??
                  (numericOvers > 0
                    ? (Number(runs) / numericOvers).toFixed(2)
                    : "0.00");

                return (
                  <tr
                    key={`${player.playerId || player.name || player.playerName || index}-${index}`}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {player.bowler ||
                          player.name ||
                          player.playerName ||
                          "Unknown"}
                      </p>
                    </td>

                    <td className="px-3 py-4 text-right text-slate-600">
                      {overs}
                    </td>

                    <td className="px-3 py-4 text-right text-slate-600">
                      {maidens}
                    </td>

                    <td className="px-3 py-4 text-right text-slate-600">
                      {runs}
                    </td>

                    <td className="px-3 py-4 text-right font-bold text-slate-900">
                      {wickets}
                    </td>

                    <td className="px-3 py-4 text-right font-semibold text-slate-700">
                      {Number(economy).toFixed(2)}
                    </td>

                    <td className="px-5 py-4 text-right text-slate-600">
                      {wides}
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

export default BowlingTable;