import { ArrowDown, ArrowUp, Minus, Users } from "lucide-react";

const getValue = (player, key) => {
  const value = player?.career?.[key];

  if (value === null || value === undefined) {
    return 0;
  }

  return Number(value) || 0;
};

const PlayerComparison = ({ players = [] }) => {
  if (!Array.isArray(players) || players.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <Users
          size={32}
          className="mx-auto text-slate-300"
        />

        <h3 className="mt-3 font-bold text-slate-800">
          No players to compare
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Select at least two players to compare their statistics.
        </p>
      </div>
    );
  }

  const statistics = [
    {
      key: "matches",
      label: "Matches",
      decimals: 0,
    },
    {
      key: "runs",
      label: "Runs",
      decimals: 0,
    },
    {
      key: "average",
      label: "Average",
      decimals: 2,
    },
    {
      key: "strikeRate",
      label: "Strike Rate",
      decimals: 2,
    },
    {
      key: "hundreds",
      label: "100s",
      decimals: 0,
    },
    {
      key: "fifties",
      label: "50s",
      decimals: 0,
    },
    {
      key: "highestScore",
      label: "Highest Score",
      decimals: 0,
    },
    {
      key: "wickets",
      label: "Wickets",
      decimals: 0,
    },
    {
      key: "economy",
      label: "Economy",
      decimals: 2,
      lowerIsBetter: true,
    },
  ];

  const getBestIndex = (stat) => {
    if (players.length < 2) return -1;

    const values = players.map((player) =>
      getValue(player, stat.key)
    );

    const validValues = values.filter(
      (value) => value !== 0
    );

    if (validValues.length === 0) {
      return -1;
    }

    return stat.lowerIsBetter
      ? values.indexOf(Math.min(...validValues))
      : values.indexOf(Math.max(...validValues));
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
        <div className="flex items-center gap-2">
          <Users
            size={18}
            className="text-emerald-600"
          />

          <h2 className="font-black text-slate-900">
            Player Comparison
          </h2>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px]">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="sticky left-0 bg-white px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400">
                Statistic
              </th>

              {players.map((player, index) => (
                <th
                  key={
                    player.playerId ||
                    player._id ||
                    index
                  }
                  className="px-5 py-4 text-center"
                >
                  <p className="font-bold text-slate-900">
                    {player.playerName ||
                      player.name ||
                      "Player"}
                  </p>

                  {player.country && (
                    <p className="mt-1 text-xs font-normal text-slate-400">
                      {player.country}
                    </p>
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {statistics.map((stat) => {
              const bestIndex = getBestIndex(stat);

              return (
                <tr
                  key={stat.key}
                  className="border-b border-slate-100 last:border-0"
                >
                  <td className="sticky left-0 bg-white px-5 py-4 text-sm font-semibold text-slate-600">
                    {stat.label}
                  </td>

                  {players.map((player, index) => {
                    const value = getValue(
                      player,
                      stat.key
                    );

                    const isBest =
                      index === bestIndex &&
                      value !== 0;

                    return (
                      <td
                        key={`${stat.key}-${index}`}
                        className={`px-5 py-4 text-center text-sm font-bold ${
                          isBest
                            ? "bg-emerald-50 text-emerald-700"
                            : "text-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          {value.toFixed(
                            stat.decimals
                          )}

                          {isBest && (
                            <ArrowUp size={13} />
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
        <span className="flex items-center gap-1">
          <ArrowUp size={13} className="text-emerald-600" />
          Better value
        </span>

        <span className="flex items-center gap-1">
          <Minus size={13} />
          Comparison
        </span>

        <span className="flex items-center gap-1">
          <ArrowDown size={13} />
          Lower is better for economy
        </span>
      </div>
    </div>
  );
};

export default PlayerComparison;