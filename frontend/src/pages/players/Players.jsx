
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Award,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
  Search,
  Shield,
  Star,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getTopPlayers } from "../../services/playerService";

const CATEGORIES = [
  { value: "runs", label: "Most Runs" },
  { value: "wickets", label: "Most Wickets" },
  { value: "average", label: "Batting Average" },
  { value: "strikeRate", label: "Batting Strike Rate" },
  { value: "hundreds", label: "Centuries" },
  { value: "fifties", label: "Half-Centuries" },
  { value: "highestScore", label: "Highest Score" },
  { value: "fours", label: "Most Fours" },
  { value: "sixes", label: "Most Sixes" },
  { value: "economy", label: "Bowling Economy" },
  { value: "fiveWickets", label: "Five-Wicket Hauls" },
  { value: "tenWickets", label: "Ten-Wicket Hauls" },
];

const FORMATS = [
  { value: "career", label: "Career" },
  { value: "test", label: "Test" },
  { value: "odi", label: "ODI" },
  { value: "t20", label: "T20" },
];

const getPlayerName = (player) =>
  player?.playerName ||
  player?.name ||
  player?.playerId ||
  "Unknown Player";

const getPlayerId = (player) =>
  player?.playerId || player?.id || player?._id || "";

const getMetricValue = (player, category) => {
  const aliases = {
    runs: ["runs", "totalRuns", "careerRuns"],
    wickets: ["wickets", "totalWickets"],
    average: ["average", "battingAverage", "avg"],
    strikeRate: ["strikeRate", "battingStrikeRate"],
    hundreds: ["hundreds", "centuries", "hundredsCount"],
    fifties: ["fifties", "halfCenturies"],
    highestScore: ["highestScore", "highest", "highScore"],
    fours: ["fours", "totalFours"],
    sixes: ["sixes", "totalSixes"],
    economy: ["economy", "economyRate"],
    fiveWickets: ["fiveWickets", "fiveWicketHauls"],
    tenWickets: ["tenWickets", "tenWicketHauls"],
  };

  for (const key of aliases[category] || [category]) {
    const value = player?.[key];

    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  const formats = player?.formats;
  const formatStats = formats?.[player?.format] || formats?.career;

  if (formatStats) {
    for (const key of aliases[category] || [category]) {
      if (
        formatStats[key] !== undefined &&
        formatStats[key] !== null
      ) {
        return formatStats[key];
      }
    }
  }

  return "—";
};

const formatMetric = (value) => {
  if (value === "—" || value === null || value === undefined) {
    return "—";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) return String(value);

  return Number.isInteger(number) ? number.toLocaleString() : number.toFixed(2);
};

const Players = () => {
  const [players, setPlayers] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("runs");
  const [format, setFormat] = useState("career");
  const [country, setCountry] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPlayers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getTopPlayers({
        category,
        format,
        limit: 50,
      });

      if (response?.success === false) {
        throw new Error(response.message || "Unable to load player statistics.");
      }

      const result = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.players)
          ? response.data.players
          : Array.isArray(response?.players)
            ? response.players
            : [];

      setPlayers(result);
    } catch (err) {
      setPlayers([]);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not load players. Check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }, [category, format]);

  useEffect(() => {
    loadPlayers();
  }, [loadPlayers]);

  const filteredPlayers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return players.filter((player) => {
      const name = getPlayerName(player).toLowerCase();
      const id = String(getPlayerId(player)).toLowerCase();
      const playerCountry = String(player?.country || "").toLowerCase();

      const matchesSearch =
        !query || name.includes(query) || id.includes(query);

      const matchesCountry =
        country === "all" ||
        playerCountry === country.toLowerCase();

      return matchesSearch && matchesCountry;
    });
  }, [players, search, country]);

  const selectedCategory =
    CATEGORIES.find((item) => item.value === category)?.label || "Statistics";

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <div className="mb-2 flex items-center gap-2">
            <Users className="h-6 w-6 text-blue-600" />
            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Cricket Players
            </span>
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Players
              </h1>
              <p className="mt-2 text-slate-500">
                Explore player rankings and career statistics from the database.
              </p>
            </div>

            <Link
              to="/players/compare"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Award className="h-4 w-4" />
              Compare Players
            </Link>
          </div>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Players displayed</p>
                <p className="text-2xl font-bold text-slate-900">
                  {loading ? "…" : filteredPlayers.length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-3">
                <Star className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Ranking category</p>
                <p className="text-lg font-bold text-slate-900">
                  {selectedCategory}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-green-50 p-3">
                <Shield className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Selected format</p>
                <p className="text-2xl font-bold uppercase text-slate-900">
                  {format}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search player name..."
                aria-label="Search players"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white"
              />
            </div>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Ranking category"
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
            >
              {CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <select
              value={format}
              onChange={(event) => setFormat(event.target.value)}
              aria-label="Cricket format"
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
            >
              {FORMATS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <select
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              aria-label="Filter by country"
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="all">All countries</option>
              <option value="india">India</option>
              <option value="australia">Australia</option>
              <option value="england">England</option>
              <option value="south africa">South Africa</option>
              <option value="new zealand">New Zealand</option>
              <option value="pakistan">Pakistan</option>
              <option value="sri lanka">Sri Lanka</option>
              <option value="west indies">West Indies</option>
            </select>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-slate-900">Player Leaderboard</h2>
              <p className="mt-1 text-sm text-slate-500">
                Ranked by {selectedCategory.toLowerCase()} ·{" "}
                {format === "career" ? "Career" : format.toUpperCase()}
              </p>
            </div>

            <button
              type="button"
              onClick={loadPlayers}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-blue-300 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <LoaderCircle className="mb-4 h-9 w-9 animate-spin text-blue-600" />
              <p className="font-semibold text-slate-800">Loading players…</p>
              <p className="mt-1 text-sm text-slate-500">
                Fetching statistics from your backend.
              </p>
            </div>
          ) : error ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 rounded-full bg-red-50 p-4">
                <AlertCircle className="h-7 w-7 text-red-600" />
              </div>
              <h3 className="font-bold text-slate-900">
                Unable to load players
              </h3>
              <p className="mt-2 max-w-lg text-sm text-slate-500">{error}</p>
              <button
                type="button"
                onClick={loadPlayers}
                className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Try again
              </button>
            </div>
          ) : filteredPlayers.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 rounded-full bg-slate-100 p-4">
                <Users className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="font-bold text-slate-900">No matching players</h3>
              <p className="mt-2 text-sm text-slate-500">
                Try another search or change the selected filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCountry("all");
                }}
                className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Clear search and country filter
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredPlayers.map((player, index) => {
                const id = getPlayerId(player);
                const name = getPlayerName(player);
                const metric = getMetricValue(player, category);
                const profilePath = id
                  ? `/players/${encodeURIComponent(id)}`
                  : "/players";

                return (
                  <div
                    key={`${id || name}-${index}`}
                    className="flex flex-col gap-4 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:px-6"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">
                        {index + 1}
                      </div>

                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100">
                        <Users className="h-6 w-6 text-slate-500" />
                      </div>

                      <div className="min-w-0">
                        <Link
                          to={profilePath}
                          className="truncate font-bold text-slate-900 hover:text-blue-600"
                        >
                          {name}
                        </Link>
                        <p className="mt-1 text-sm text-slate-500">
                          {player?.country || "Country not provided"}
                          {player?.role && player.role !== "unknown"
                            ? ` · ${player.role}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:min-w-40 sm:justify-end">
                      <div className="sm:text-right">
                        <p className="text-xs text-slate-500">{selectedCategory}</p>
                        <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
                          {formatMetric(metric)}
                        </p>
                      </div>

                      <Link
                        to={profilePath}
                        aria-label={`View ${name} profile`}
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-300 hover:text-blue-600"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loading && !error && filteredPlayers.length > 0 && (
            <div className="flex items-center gap-2 border-t border-slate-200 px-6 py-4 text-xs text-slate-500">
              <Activity className="h-4 w-4" />
              Showing up to 50 players returned by the selected ranking.
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default Players;
