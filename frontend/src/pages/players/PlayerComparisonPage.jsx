 
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowLeftRight,
  AlertCircle,
  BarChart3,
  Check,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { comparePlayers, getTopPlayers } from "../../services/playerService";

const FORMATS = [
  { value: "career", label: "Career" },
  { value: "test", label: "Test" },
  { value: "odi", label: "ODI" },
  { value: "t20", label: "T20" },
];

const METRICS = [
  {
    key: "matches",
    label: "Matches",
    aliases: ["matches", "matchCount"],
    decimals: 0,
  },
  {
    key: "runs",
    label: "Runs",
    aliases: ["runs", "totalRuns"],
    decimals: 0,
  },
  {
    key: "highestScore",
    label: "Highest Score",
    aliases: ["highestScore", "highest", "highScore", "highest_score"],
    decimals: 0,
  },
  {
    key: "average",
    label: "Batting Average",
    aliases: ["average", "battingAverage", "avg", "batting_avg"],
    decimals: 2,
  },
  {
    key: "strikeRate",
    label: "Strike Rate",
    aliases: ["strikeRate", "battingStrikeRate", "strike_rate"],
    decimals: 2,
  },
  {
    key: "fifties",
    label: "Fifties",
    aliases: ["fifties", "halfCenturies"],
    decimals: 0,
  },
  {
    key: "hundreds",
    label: "Hundreds",
    aliases: ["hundreds", "centuries"],
    decimals: 0,
  },
  {
    key: "fours",
    label: "Fours",
    aliases: ["fours", "totalFours"],
    decimals: 0,
  },
  {
    key: "sixes",
    label: "Sixes",
    aliases: ["sixes", "totalSixes"],
    decimals: 0,
  },
  {
    key: "wickets",
    label: "Wickets",
    aliases: ["wickets", "totalWickets"],
    decimals: 0,
  },
  {
    key: "economy",
    label: "Bowling Economy",
    aliases: ["economy", "economyRate"],
    decimals: 2,
  },
  {
    key: "bowlingAverage",
    label: "Bowling Average",
    aliases: ["bowlingAverage", "bowling_avg"],
    decimals: 2,
  },
];

const getId = (player) =>
  String(player?.playerId ?? player?.id ?? player?._id ?? "");

const getName = (player) =>
  player?.playerName ||
  player?.name ||
  player?.playerId ||
  "Unknown Player";

const formatValue = (value, decimals = 0) => {
  if (value === null || value === undefined || value === "") return "—";

  const number = Number(value);

  if (!Number.isFinite(number)) return String(value);

  return decimals
    ? number.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : number.toLocaleString();
};

const getPlayerStats = (player, format) => {
  if (!player) return {};

  const formats = player.formats || {};

  if (format === "career") {
    return player.career || formats.career || player;
  }

  return formats[format] || player[format] || {};
};

const getMetric = (player, format, metric) => {
  const stats = getPlayerStats(player, format);

  for (const key of metric.aliases) {
    const value = stats?.[key];

    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return null;
};

const PlayerComparison = () => {
  const [availablePlayers, setAvailablePlayers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [format, setFormat] = useState("career");
  const [comparison, setComparison] = useState([]);
  const [loadingPlayers, setLoadingPlayers] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState("");
  const [playerLoadError, setPlayerLoadError] = useState("");

  const loadAvailablePlayers = useCallback(async () => {
    setLoadingPlayers(true);
    setPlayerLoadError("");

    try {
      const response = await getTopPlayers({
        category: "runs",
        format: "career",
        limit: 100,
      });

      if (response?.success === false) {
        throw new Error(response.message || "Unable to load players.");
      }

      const list = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.players)
          ? response.data.players
          : Array.isArray(response?.players)
            ? response.players
            : [];

      setAvailablePlayers(list);

      setSelectedIds((previous) =>
        previous.filter((id) => list.some((player) => getId(player) === id))
      );
    } catch (err) {
      setPlayerLoadError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load the player list."
      );
    } finally {
      setLoadingPlayers(false);
    }
  }, []);

  useEffect(() => {
    loadAvailablePlayers();
  }, [loadAvailablePlayers]);

  const filteredPlayers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return availablePlayers.filter((player) => {
      const id = getId(player);
      const name = getName(player).toLowerCase();

      return (
        id &&
        (name.includes(query) || id.toLowerCase().includes(query))
      );
    });
  }, [availablePlayers, search]);

  const togglePlayer = (id) => {
    setError("");
    setComparison([]);

    setSelectedIds((previous) => {
      if (previous.includes(id)) {
        return previous.filter((item) => item !== id);
      }

      if (previous.length >= 5) {
        setError("You can compare a maximum of five players at a time.");
        return previous;
      }

      return [...previous, id];
    });
  };

  const runComparison = async () => {
    if (selectedIds.length < 2) {
      setError("Select at least two players to compare.");
      return;
    }

    setComparing(true);
    setError("");
    setComparison([]);

    try {
      const response = await comparePlayers(selectedIds);

      if (response?.success === false) {
        throw new Error(response.message || "Player comparison failed.");
      }

      const result = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.players)
          ? response.data.players
          : Array.isArray(response?.players)
            ? response.players
            : [];

      if (result.length === 0) {
        throw new Error(
          "The API returned no comparison data for the selected players."
        );
      }

      setComparison(result);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to compare players. Please try again."
      );
    } finally {
      setComparing(false);
    }
  };

  const comparisonPlayers = useMemo(() => {
    return comparison.map((player) => {
      const id = getId(player);

      const sourcePlayer = availablePlayers.find(
        (candidate) => getId(candidate) === id
      );

      return {
        ...sourcePlayer,
        ...player,
        playerId: id || player.playerId,
        playerName: getName(player) !== "Unknown Player"
          ? getName(player)
          : getName(sourcePlayer || {}),
      };
    });
  }, [comparison, availablePlayers]);

  const clearSelection = () => {
    setSelectedIds([]);
    setComparison([]);
    setError("");
  };

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/players"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Players
        </Link>

        <header className="mb-8">
          <div className="mb-2 flex items-center gap-2">
            <ArrowLeftRight className="h-6 w-6 text-blue-600" />
            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Player Analytics
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Compare Players
          </h1>

          <p className="mt-2 max-w-2xl text-slate-500">
            Select players to compare their available batting and bowling
            statistics across cricket formats.
          </p>
        </header>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-slate-900">Choose Players</h2>
              <p className="mt-1 text-sm text-slate-500">
                Select at least two players and up to five.
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
              <Users className="h-4 w-4" />
              {selectedIds.length} / 5 selected
            </div>
          </div>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search players..."
              aria-label="Search players to compare"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          {loadingPlayers ? (
            <div className="flex min-h-40 items-center justify-center gap-3 text-slate-500">
              <LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />
              Loading players…
            </div>
          ) : playerLoadError ? (
            <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              <p>{playerLoadError}</p>
              <button
                type="button"
                onClick={loadAvailablePlayers}
                className="mt-3 inline-flex items-center gap-2 font-semibold"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </button>
            </div>
          ) : filteredPlayers.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No players found.
            </p>
          ) : (
            <div className="grid max-h-96 gap-3 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
              {filteredPlayers.map((player) => {
                const id = getId(player);
                const selected = selectedIds.includes(id);

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => togglePlayer(id)}
                    aria-pressed={selected}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-blue-500 bg-blue-50 ring-1 ring-blue-200"
                        : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        selected
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {selected ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <Users className="h-5 w-5" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">
                        {getName(player)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {player.country || "Country not provided"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {selectedIds.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap gap-2">
                {selectedIds.map((id) => {
                  const player = availablePlayers.find(
                    (item) => getId(item) === id
                  );

                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"
                    >
                      {getName(player || { playerId: id })}
                      <button
                        type="button"
                        onClick={() => togglePlayer(id)}
                        aria-label={`Remove ${getName(player || { playerId: id })}`}
                        className="rounded-full hover:text-red-600"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
                Clear selection
              </button>
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={runComparison}
              disabled={comparing || loadingPlayers || selectedIds.length < 2}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {comparing ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <BarChart3 className="h-4 w-4" />
              )}
              {comparing ? "Comparing…" : "Compare Selected Players"}
            </button>

            <button
              type="button"
              onClick={loadAvailablePlayers}
              disabled={loadingPlayers}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-600 disabled:opacity-50"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh Players
            </button>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}
        </section>

        {comparisonPlayers.length > 0 && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-bold text-slate-900">
                  Head-to-Head Statistics
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Compare the statistics returned by the backend.
                </p>
              </div>

              <select
                value={format}
                onChange={(event) => setFormat(event.target.value)}
                aria-label="Statistics format"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
              >
                {FORMATS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Statistic
                    </th>
                    {comparisonPlayers.map((player, index) => (
                      <th
                        key={getId(player) || index}
                        className="px-5 py-4 text-sm font-bold text-slate-900"
                      >
                        {getName(player)}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {METRICS.map((metric) => {
                    const values = comparisonPlayers.map((player) =>
                      getMetric(player, format, metric)
                    );

                    const numericValues = values.map((value) =>
                      value === null ? null : Number(value)
                    );

                    const validValues = numericValues.filter(
                      (value) => value !== null && Number.isFinite(value)
                    );

                    const maxValue =
                      validValues.length > 1
                        ? Math.max(...validValues)
                        : null;

                    return (
                      <tr
                        key={metric.key}
                        className="border-t border-slate-100 hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 text-sm font-medium text-slate-600">
                          {metric.label}
                        </td>

                        {comparisonPlayers.map((player, index) => {
                          const value = values[index];
                          const numericValue = numericValues[index];

                          const isBest =
                            maxValue !== null &&
                            numericValue !== null &&
                            Number.isFinite(numericValue) &&
                            numericValue === maxValue;

                          return (
                            <td
                              key={`${getId(player) || index}-${metric.key}`}
                              className="px-5 py-4"
                            >
                              <span
                                className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                                  isBest
                                    ? "text-green-700"
                                    : "text-slate-900"
                                }`}
                              >
                                {formatValue(value, metric.decimals)}
                                {isBest && (
                                  <Trophy
                                    className="h-3.5 w-3.5 text-amber-500"
                                    aria-label="Highest value"
                                  />
                                )}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-200 px-6 py-4 text-xs text-slate-500">
              Green highlights the highest available numeric value in each row.
              A dash indicates missing data; it is not treated as zero.
            </div>
          </section>
        )}

        {!loadingPlayers && comparisonPlayers.length === 0 && !error && (
          <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
              <Plus className="h-7 w-7 text-blue-600" />
            </div>
            <h2 className="font-bold text-slate-900">
              Ready to compare?
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Select at least two players above and click Compare Selected Players.
            </p>
          </section>
        )}
      </div>
    </main>
  );
};

export default PlayerComparison;