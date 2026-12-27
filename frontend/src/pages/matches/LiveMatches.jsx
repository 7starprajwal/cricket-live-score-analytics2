import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Search,
} from "lucide-react";
import useMatchFeed from "../../hooks/useMatchFeed";
import MatchCategoryFilter from "../../components/match/MatchCategoryFilter";
import MatchSummaryCard from "../../components/match/MatchSummaryCard";
import {
  STATUS_FILTERS,
  annotateMatches,
  countMatches,
  filterMatches,
  formatAge,
  getMatchId,
  groupBySeries,
  sortMatches,
} from "../../utils/matchUtils";

const PAGE_SIZE = 24;
const GROUP_COLLAPSE_AT = 6;
const GROUP_PREVIEW = 4;

function SeriesGroup({ group, expanded, onToggle }) {
  const collapsible = group.matches.length > GROUP_COLLAPSE_AT;
  const shown =
    collapsible && !expanded
      ? group.matches.slice(0, GROUP_PREVIEW)
      : group.matches;

  return (
    <section className="mb-8">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-black tracking-tight text-slate-900">
          {group.title}
        </h2>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-extrabold text-slate-600">
          {group.matches.length}
        </span>
        {group.international && (
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
            International
          </span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((match) => (
          <MatchSummaryCard key={getMatchId(match)} match={match} />
        ))}
      </div>

      {collapsible && (
        <button
          type="button"
          onClick={onToggle}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-900"
        >
          {expanded ? (
            <>
              Show fewer <ChevronUp size={16} />
            </>
          ) : (
            <>
              Show all {group.matches.length} matches <ChevronDown size={16} />
            </>
          )}
        </button>
      )}
    </section>
  );
}

export default function LiveMatches() {
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("live");
  const [search, setSearch] = useState("");
  const [grouped, setGrouped] = useState(true);
  const [expanded, setExpanded] = useState(() => new Set());
  const [visible, setVisible] = useState(PAGE_SIZE);

  const {
    matches,
    loading,
    refreshing,
    error,
    notice, feedPaused,
    updatedAt,
    refresh,
    providerFetchedAt,
  } = useMatchFeed();

  const annotated = useMemo(
    () =>
      annotateMatches(matches, {
        now: updatedAt ? updatedAt.getTime() : Date.now(),
      }),
    [matches, updatedAt]
  );

  const base = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return annotated;

    return annotated.filter((match) =>
      [match.name, match.status, match.venue, match.seriesName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [annotated, search]);

  const counts = useMemo(
    () => countMatches(base, { category, status }),
    [base, category, status]
  );

  const filtered = useMemo(
    () => sortMatches(filterMatches(base, { category, status })).map(match =>
      feedPaused && match.liveState === "live"
        ? { ...match, liveState: "stale", liveReason: match.liveConflicting ? match.liveReason : "" }
        : match
    ),
    [base, category, status, feedPaused]
  );

  const groups = useMemo(() => groupBySeries(filtered), [filtered]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [category, status, search, grouped]);

  const toggleGroup = (key) =>
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const initialLoading = loading && matches.length === 0;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-700">
              <Activity size={17} />
              Cricket center
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              Cricket Matches
            </h1>

            <p className="mt-2 text-sm text-slate-500 sm:text-base">
              Live scores, upcoming fixtures and completed match results.
            </p>

            <p className="mt-2 text-xs text-slate-500">
              {updatedAt
                ? `Last checked ${updatedAt.toLocaleTimeString()}`
                : "Connecting to cricket service..."}
              {providerFetchedAt &&
                ` · Provider data from ${new Date(
                  providerFetchedAt
                ).toLocaleTimeString()} (${formatAge(
                  Date.now() - Date.parse(providerFetchedAt)
                )})`}
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold shadow-sm hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {notice && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">Could not refresh matches</p>
              <p className="mt-1">{error}</p>
              <button
                type="button"
                onClick={refresh}
                className="mt-3 font-bold underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        <section className="mb-4">
          <MatchCategoryFilter
            value={category}
            onChange={setCategory}
            counts={counts.category}
            loading={initialLoading}
          />
        </section>

        <section className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {STATUS_FILTERS.filter(
            (item) =>
              item.value !== "review" ||
              counts.status.review > 0 ||
              status === "review"
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={status === item.value}
              onClick={() => setStatus(item.value)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${
                status === item.value
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {feedPaused && item.value === "live" ? "Last known live" : item.label} ({initialLoading ? "—" : counts.status[item.value]})
            </button>
          ))}
        </section>

        <section className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search teams, series or venue..."
              aria-label="Search matches"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={grouped}
              onChange={(event) => setGrouped(event.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            Group by series
          </label>
        </section>

        <p className="mb-4 text-sm text-slate-500">
          {filtered.length} {filtered.length === 1 ? "match" : "matches"}
          {grouped && groups.length > 0 ? ` in ${groups.length} series` : ""}
        </p>

        {initialLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : error && matches.length === 0 ? null : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <CalendarDays className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-4 text-xl font-black">No matches found</h3>
            <p className="mt-2 text-sm text-slate-500">
              No matches fit the selected filters. Try another category or
              status.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setStatus("all");
                setSearch("");
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              Show all matches
            </button>
          </div>
        ) : grouped ? (
          groups.map((group) => (
            <SeriesGroup
              key={group.key}
              group={group}
              expanded={expanded.has(group.key)}
              onToggle={() => toggleGroup(group.key)}
            />
          ))
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.slice(0, visible).map((match) => (
                <MatchSummaryCard key={getMatchId(match)} match={match} />
              ))}
            </div>

            {visible < filtered.length && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setVisible((count) => count + PAGE_SIZE)}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 shadow-sm hover:border-emerald-300 hover:text-emerald-700"
                >
                  Show more matches
                </button>
              </div>
            )}
          </>
        )}

        <p className="mt-6 text-xs text-slate-400">
          Status is interpreted from provider data. A match whose data has not
          been refreshed recently is labelled "Last known live", not live.
          Scores marked "inferred" were assigned by elimination because the
          provider named both teams on the innings.
        </p>
      </div>
    </main>
  );
}