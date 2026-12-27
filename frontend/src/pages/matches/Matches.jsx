import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  ChevronRight,
  Filter,
  RefreshCw,
  Search,
  Trophy,
} from "lucide-react";
import useMatchFeed from "../../hooks/useMatchFeed";
import MatchCategoryFilter from "../../components/match/MatchCategoryFilter";
import {
  STATE_META,
  STATUS_FILTERS,
  annotateMatches,
  countMatches,
  filterMatches,
  formatMatchDate,
  formatScore,
  getMatchId,
  getMatchTypeLabel,
  getTeamScoreText,
  getTeamScores,
  sortMatches,
} from "../../utils/matchUtils";

const SUMMARY_CARDS = [
  { value: "live", label: "Live", note: "Matches in progress", box: "border-red-100 bg-red-50", text: "text-red-700", big: "text-red-900" },
  { value: "upcoming", label: "Upcoming", note: "Scheduled fixtures", box: "border-emerald-100 bg-emerald-50", text: "text-emerald-700", big: "text-emerald-900" },
  { value: "completed", label: "Completed", note: "Finished matches", box: "border-slate-200 bg-slate-100", text: "text-slate-600", big: "text-slate-900" },
  { value: "review", label: "Needs refresh", note: "Not recently verified", box: "border-amber-200 bg-amber-50", text: "text-amber-800", big: "text-amber-900" },
];

const Matches = () => {
  const { search: params } = useLocation();
  const [search, setSearch] = useState(() => new URLSearchParams(params).get("q") || "");
  const [format, setFormat] = useState("all");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");

  const { matches, loading, refreshing, error, notice, feedPaused, updatedAt, refresh } =
    useMatchFeed({ autoRefresh: false });

  const annotated = useMemo(
    () =>
      annotateMatches(matches, {
        now: updatedAt ? updatedAt.getTime() : Date.now(),
      }),
    [matches, updatedAt]
  );

  // Search and format narrow the list first, so every count shown
  // reflects the matches the user would actually see.
  const base = useMemo(() => {
    const query = search.trim().toLowerCase();

    return annotated.filter((match) => {
      const matchesFormat = format === "all" || match.matchType === format;

      const matchesSearch =
        !query ||
        [match.name, match.status, match.venue, match.seriesName]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      return matchesFormat && matchesSearch;
    });
  }, [annotated, search, format]);

  const counts = useMemo(
    () => countMatches(base, { category, status }),
    [base, category, status]
  );

  const filtered = useMemo(
    () => sortMatches(filterMatches(base, { category, status })),
    [base, category, status]
  );

  const initialLoading = loading && matches.length === 0;

  return (
    <main className="min-h-[calc(100vh-160px)] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <div className="mb-2 flex items-center gap-2">
            <Trophy className="h-6 w-6 text-emerald-600" />
            <span className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
              Cricket Matches
            </span>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Match Center
              </h1>
              <p className="mt-2 text-slate-500">
                Follow live action, upcoming fixtures and completed matches.
              </p>
              {updatedAt && (
                <p className="mt-1 text-xs text-slate-400">
                  Last checked {updatedAt.toLocaleTimeString()}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh matches
            </button>
          </div>
        </header>

        {notice && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {SUMMARY_CARDS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setStatus(item.value)}
              className={`rounded-2xl border p-5 text-left transition hover:shadow-sm ${item.box} ${
                status === item.value ? "ring-2 ring-emerald-500" : ""
              }`}
            >
              <p className={`text-sm font-semibold ${item.text}`}>
                {feedPaused && item.value === "live" ? "Last known live" : item.label}
              </p>
              <p className={`mt-2 text-3xl font-bold ${item.big}`}>
                {initialLoading ? "—" : counts.status[item.value]}
              </p>
              <p className={`mt-1 text-xs ${item.text}`}>{feedPaused && item.value === "live" ? "Saved scores" : item.note}</p>
            </button>
          ))}
        </section>

        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-4">
            <MatchCategoryFilter
              value={category}
              onChange={setCategory}
              counts={counts.category}
              loading={initialLoading}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search teams, matches or series..."
                aria-label="Search matches"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <select
              value={format}
              onChange={(event) => setFormat(event.target.value)}
              aria-label="Filter by format"
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="all">All Formats</option>
              <option value="test">Test</option>
              <option value="odi">ODI</option>
              <option value="t20">T20</option>
            </select>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label="Filter by match status"
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
            >
              {STATUS_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {feedPaused && option.value === "live" ? "Last known live" : option.label} ({counts.status[option.value]})
                </option>
              ))}
            </select>
          </div>

          <p className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <Filter className="h-4 w-4" />
            Showing {filtered.length} of {annotated.length} matches
          </p>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-5 sm:px-6">
            <div>
              <h2 className="font-bold text-slate-900">Available Matches</h2>
              <p className="mt-1 text-sm text-slate-500">
                Select a match to view its details.
              </p>
            </div>
            <CalendarDays className="h-5 w-5 text-slate-400" />
          </div>

          {initialLoading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-6 text-center">
              <RefreshCw className="h-8 w-8 animate-spin text-emerald-600" />
              <p className="font-semibold text-slate-700">Loading matches…</p>
            </div>
          ) : error && matches.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <p className="font-semibold text-red-700">{error}</p>
              <button
                type="button"
                onClick={refresh}
                className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Try again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 rounded-full bg-slate-100 p-5">
                <Trophy className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                No matching matches
              </h3>
              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                No matches fit the current filters, or the data sources have
                not returned any records yet.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFormat("all");
                  setStatus("all");
                  setCategory("all");
                }}
                className="mt-4 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((match) => {
                const parts = getTeamScores(match);
                const meta = STATE_META[feedPaused && match.liveState === "live" ? "stale" : match.liveState] || STATE_META.unknown;
                const international = match.category === "international";

                return (
                  <Link
                    to={`/matches/${encodeURIComponent(getMatchId(match))}`}
                    key={getMatchId(match)}
                    className="group block p-5 transition hover:bg-slate-50 sm:p-6"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-bold ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                            {getMatchTypeLabel(match.matchType)}
                          </span>
                          <span
                            title={match.categoryReason || undefined}
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              international
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {international ? "International" : "Other"}
                            {match.categoryConfidence === "low"
                              ? " (unverified)"
                              : ""}
                          </span>
                        </div>

                        <h3 className="font-bold text-slate-900">
                          {match.name}
                        </h3>

                        {match.seriesName && (
                          <p className="mt-1 text-xs text-slate-500">
                            {match.seriesName}
                          </p>
                        )}

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          {parts.teams.slice(0, 2).map((entry) => (
                            <div
                              key={`${getMatchId(match)}-${entry.name}`}
                              className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                            >
                              <p className="font-semibold text-slate-800">
                                {entry.name}
                              </p>
                              <p className="mt-1 text-sm text-slate-600">
                                {getTeamScoreText(entry, parts, feedPaused && match.liveState === "live" ? "stale" : match.liveState) ||
                                  "Not started"}
                              </p>
                            </div>
                          ))}
                        </div>

                        {match.liveState !== "upcoming" &&
                          parts.unassigned.length > 0 && (
                            <p className="mt-2 text-xs text-slate-500">
                              Provider did not name a single team for:{" "}
                              {parts.unassigned
                                .map(
                                  (item) =>
                                    `${item.innings || "Innings"} ${formatScore(item)}`
                                )
                                .join(" · ")}
                            </p>
                          )}

                        {(match.liveState === "stale" ||
                          match.liveState === "unknown" ||
                          match.liveConflicting) && (
                          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                            {match.liveReason}
                          </p>
                        )}

                        <p className="mt-3 text-xs text-slate-500">
                          {[formatMatchDate(match), match.venue]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>

                        {match.status && (
                          <p className="mt-2 text-sm text-slate-600">
                            {match.status}
                          </p>
                        )}
                      </div>

                      <ChevronRight className="hidden h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-emerald-600 lg:block" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default Matches;