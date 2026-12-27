import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  BarChart3,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Trophy,
  Users,
} from "lucide-react";
import useMatchFeed from "../hooks/useMatchFeed";
import MatchCategoryFilter from "../components/match/MatchCategoryFilter";
import MatchSummaryCard from "../components/match/MatchSummaryCard";
import {
  annotateMatches,
  countMatches,
  filterMatches,
  getMatchId,
  sortMatches,
} from "../utils/matchUtils";

const PAGE_SIZE = 6;

const TABS = [
  {
    value: "live",
    label: "Live",
    eyebrow: "LIVE NOW",
    title: "Live matches",
    empty: "No live matches are currently reported for this selection.",
    href: "/live",
  },
  {
    value: "upcoming",
    label: "Upcoming",
    eyebrow: "COMING UP",
    title: "Upcoming matches",
    empty: "No upcoming fixtures are currently available for this selection.",
    href: "/live",
  },
  {
    value: "completed",
    label: "Completed",
    eyebrow: "LATEST RESULTS",
    title: "Completed matches",
    empty: "No completed match results are available for this selection.",
    href: "/matches",
  },
  {
    value: "review",
    label: "Needs refresh",
    eyebrow: "NOT VERIFIED",
    title: "Matches that could not be verified as current",
    empty: "Every match could be verified.",
    href: "/matches",
  },
];

export default function Home() {
  const [category, setCategory] = useState("all");
  const [tab, setTab] = useState("live");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const matchesRef = useRef(null);

  const {
    matches,
    loading,
    refreshing,
    error,
    notice,
    feedPaused,
    updatedAt,
    refresh,
  } = useMatchFeed();

  const annotated = useMemo(
    () =>
      annotateMatches(matches, {
        now: updatedAt ? updatedAt.getTime() : Date.now(),
      }),
    [matches, updatedAt]
  );

  const counts = useMemo(
    () => countMatches(annotated, { category, status: "all" }),
    [annotated, category]
  );

  const sections = useMemo(() => {
    const inCategory = filterMatches(annotated, { category });
    const pick = (status) =>
      sortMatches(filterMatches(inCategory, { status }));

    return {
      live: pick("live"),
      upcoming: pick("upcoming"),
      completed: pick("completed"),
      review: pick("review"),
    };
  }, [annotated, category]);

  const initialLoading = loading && matches.length === 0;
  const degraded = feedPaused;

  // The "Needs refresh" tab only exists when there is something in it.
  const visibleTabs = TABS.filter(
    (item) => (item.value !== "review" || counts.status.review > 0) &&
      !(item.value === "live" && degraded && !sections.live.length && sections.review.length)
  );
  const activeTab =
    visibleTabs.find((item) => item.value === (
      tab === "live" && degraded && !sections.live.length && sections.review.length ? "review" : tab
    )) || visibleTabs[0];
  const activeMatches = sections[activeTab.value] || [];

  const selectTab = (value, scroll = false) => {
    setTab(value);
    setVisible(PAGE_SIZE);

    if (scroll && matchesRef.current) {
      matchesRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const selectCategory = (value) => {
    setCategory(value);
    setVisible(PAGE_SIZE);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      
      {/* CRICKET UI 6P */}

      <section
        className="bg-slate-950 text-white"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 85% 120%, #065f55, transparent 65%)"
        }}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-5 py-7 sm:px-8 sm:py-10">

          <div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Match centre
            </h1>

            <p
              className="mt-2 text-sm text-slate-300"
              role="status"
            >

              {initialLoading
                ? "Loading matches..."
                : degraded
                ? "Showing saved scores"
                : counts.status.all + " matches"}

              {updatedAt &&
                " / Checked " +
                updatedAt.toLocaleTimeString(
                  "en-IN",
                  {
                    hour: "2-digit",
                    minute: "2-digit"
                  }
                )
              }

            </p>

          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm font-semibold">

            <button
              type="button"
              onClick={refresh}
              disabled={refreshing || initialLoading}
              className="flex items-center gap-2 py-3 text-emerald-100 transition hover:text-white disabled:opacity-60"
            >

              <RefreshCw
                size={16}
                className={
                  refreshing ? "animate-spin" : ""
                }
              />

              {refreshing
                ? "Refreshing..."
                : "Refresh"}

            </button>

            <Link
              to="/ai"
              className="flex items-center gap-2 rounded-full bg-emerald-300 px-5 py-3 text-slate-950 transition hover:bg-emerald-200"
            >

              <Activity size={17} />

              Ask Cricket AI

            </Link>

          </div>

        </div>

      </section>

      <section
        ref={matchesRef}
        className="mx-auto max-w-7xl scroll-mt-24 pt-6 space-y-4 px-5 pb-16 sm:px-8"
      >
        <MatchCategoryFilter
          value={category}
          onChange={selectCategory}
          counts={counts.category}
          loading={initialLoading}
        />

        {notice && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <p className="font-bold">Could not refresh cricket data</p>
            <p className="mt-1">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-2 font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Match tabs: only the selected list is shown */}
        <div
          role="tablist"
          aria-label="Match status"
          className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-3"
        >
          {visibleTabs.map((item) => {
            const selected = activeTab.value === item.value;

            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => selectTab(item.value)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
                  selected
                    ? "bg-slate-900 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                }`}
              >
                {item.value === "live" && !degraded && (
                  <span
                    className={`h-2 w-2 rounded-full ${
                      counts.status.live > 0
                        ? "animate-pulse bg-red-500"
                        : "bg-slate-300"
                    }`}
                  />
                )}
                {degraded && item.value === "live"
                  ? "Last known live"
                  : item.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${
                    selected
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {initialLoading ? "—" : counts.status[item.value]}
                </span>
              </button>
            );
          })}
        </div>

        {initialLoading ? (
          <div className="divide-y divide-slate-200">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-slate-50"
              />
            ))}
          </div>
        ) : (
          <section role="tabpanel" aria-label={
              degraded && activeTab.value === "live"
                ? "Previously live matches"
                : activeTab.title
            }>
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-widest text-emerald-700">
                  {activeTab.value === "live"
                    ? degraded
                      ? "LAST AVAILABLE UPDATE"
                      : "IN PROGRESS"
                    : activeTab.eyebrow}
                </p>
                <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
                  {degraded && activeTab.value === "live"
                    ? "Previously live matches"
                    : activeTab.title}{" "}
                  <span className="text-slate-400">
                    ({activeMatches.length})
                  </span>
                </h2>
              </div>

              <Link
                to={activeTab.href}
                className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
              >
                View all <ChevronRight size={16} />
              </Link>
            </div>

            {activeMatches.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-9 text-center text-sm text-slate-500">
                {degraded && activeTab.value === "live"
                  ? "Live scores cannot be verified right now. The feed will be checked again automatically."
                  : activeTab.empty}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0 [&>*]:rounded-2xl [&>*]:border [&>*]:border-slate-200 [&>*]:shadow-sm [&>*:hover]:border-emerald-400">
                  {activeMatches.slice(0, visible).map((match) => (
                    <MatchSummaryCard feedNoticeVisible={Boolean(notice)}
                      key={getMatchId(match)}
                      match={
                        degraded && match.liveState === "live"
                          ? {
                              ...match,
                              liveState: "stale",
                              liveReason:
                                "Stored score. Live updates are temporarily unavailable."
                            }
                          : match
                      }
                    />
                  ))}
                </div>

                {visible < activeMatches.length && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() => setVisible((count) => count + PAGE_SIZE)}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 shadow-sm hover:border-emerald-300 hover:text-emerald-700"
                    >
                      Show more matches
                      <ChevronDown size={16} />
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </section>
    </div>
  );
}

function SummaryCount({ label, value, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-xl p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
        active
          ? "bg-emerald-50 ring-1 ring-emerald-300"
          : "bg-slate-50 hover:bg-emerald-50/60"
      }`}
    >
      <p className="text-xl font-black text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{label}</p>
    </button>
  );
}

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="mb-6">
      <p className="text-xs font-bold tracking-widest text-emerald-700">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
        {title}
      </h2>
      {description && (
        <p className="mt-2 text-sm text-slate-500">{description}</p>
      )}
    </div>
  );
}

function FeatureCard({ icon, title, description, to }) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-md"
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-600 group-hover:text-white">
        {icon}
      </div>
      <h3 className="font-bold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
    </Link>
  );
}