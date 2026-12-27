import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ChevronRight, Search, Shield, Trophy } from "lucide-react";
import useMatchFeed from "../../hooks/useMatchFeed";
import { annotateMatches, getTeams, getMatchId, sortMatches } from "../../utils/matchUtils";
import FavoriteToggle from "../common/FavoriteToggle";
import MatchSummaryCard from "./MatchSummaryCard";

export function groupFixtures(matches, teams) {
  const groups = new Map();
  for (const match of matches) {
    const names = teams ? getTeams(match) : [match.seriesName || "Other fixtures"];
    for (const name of new Set(names.map(n => String(n || "").trim()).filter(Boolean))) {
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(match);
    }
  }
  return groups;
}

export default function FixtureDirectory({ teams = false }) {
  const { teamId, seriesId } = useParams();
  const selected = teams ? teamId : seriesId;
  const path = teams ? "/teams" : "/series";
  const title = teams ? "Teams" : "Series";
  const Icon = teams ? Shield : Trophy;
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const { matches, feedPaused, loading, refreshing, notice, error, refresh } = useMatchFeed({ autoRefresh: false });
  const groups = groupFixtures(sortMatches(annotateMatches(matches)), teams);
  const rows = selected ? groups.get(selected) || [] : [...groups.entries()]
    .filter(([name]) => name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort(([a, x], [b, y]) => y.length - x.length || a.localeCompare(b));

  return <main className="min-h-[65vh] bg-slate-50">
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-8">
      {selected && <Link to={path} className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800"><ArrowLeft size={16}/>All {title.toLowerCase()}</Link>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold tracking-tight">{selected || title}</h1>
          <p className="mt-2 text-sm text-slate-600">{selected ? "Matches in the current fixture list" : "From the current fixture list, sorted by match count"}</p>
        </div>
        {teams && selected && groups.has(selected) && <FavoriteToggle type="teams" id={selected}/>}
        <button onClick={refresh} disabled={loading || refreshing} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-800">{refreshing ? "Checking…" : "Refresh"}</button>
      </div>
      {(error || notice) && <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{error || notice}</p>}
      {!selected && <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 focus-within:ring-2 focus-within:ring-emerald-600">
        <Search size={18} className="text-slate-500"/>
        <input type="search" aria-label={"Search " + title} placeholder={"Search " + title.toLowerCase()} value={query}
          onChange={e => { setQuery(e.target.value); setLimit(12); }} className="w-full py-3 outline-none"/>
      </label>}
      {loading ? <p role="status">Loading fixtures…</p> : !rows.length ?
        <p className="rounded-xl bg-white p-6 text-slate-600">{selected ? "No fixtures for this selection in the current feed." : "No matching fixtures found."}</p> :
        <div className={"grid gap-4 [&>*]:min-w-0 [&>*]:rounded-2xl [&>*]:border [&>*]:border-slate-200 " + (selected ? "lg:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3")}>
          {selected ? rows.slice(0,limit).map(m => <MatchSummaryCard key={getMatchId(m)}
            match={feedPaused && m.liveState === "live" ? {...m, liveState:"stale", liveReason:m.liveConflicting ? m.liveReason : ""} : m}/>) :
            rows.slice(0,limit).map(([name, list]) => <Link key={name} to={path + "/" + encodeURIComponent(name)}
              className="flex items-center gap-3 bg-white p-5 transition hover:border-emerald-500 hover:shadow-sm">
              <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Icon size={21}/></span>
              <div className="min-w-0 flex-1"><h2 className="break-words font-semibold">{name}</h2>
                <p className="mt-1 text-sm text-slate-500">{list.length} {list.length === 1 ? "match" : "matches"}</p></div>
              <ChevronRight size={16} className="text-slate-400"/>
            </Link>)}
        </div>}
      {rows.length > limit && <button className="font-semibold text-emerald-800" onClick={() => setLimit(n => n+12)}>Show more ({rows.length-limit} remaining)</button>}
    </div>
  </main>;
}
