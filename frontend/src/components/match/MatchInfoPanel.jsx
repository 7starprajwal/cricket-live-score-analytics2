import { ArrowLeft, ChevronRight, Clock3, Info, MapPin, Trophy, Users } from "lucide-react";
import { formatInningsTotal } from "../../utils/scorecardUtils";

const NA = "Not provided by the data source";

function Row({ label, value, mono = false }) {
  const missing = value === null || value === undefined || value === "";
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-3 last:border-b-0 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="w-40 shrink-0 text-xs font-bold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className={`min-w-0 break-words text-sm font-semibold ${missing ? "font-medium italic text-slate-400" : "text-slate-800"} ${mono && !missing ? "font-mono text-xs" : ""}`}>
        {missing ? NA : value}
      </dd>
    </div>
  );
}

function Card({ title, icon: Icon, children, note }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-slate-900">
        <span className="rounded-lg bg-emerald-50 p-1.5"><Icon size={15} className="text-emerald-700" /></span>
        {title}
      </h3>
      <dl>{children}</dl>
      {note && <p className="mt-3 text-xs leading-5 text-slate-400">{note}</p>}
    </section>
  );
}

const utcText = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : `${d.toISOString().slice(0, 16).replace("T", " ")} UTC`;
};

// "Newlands, Cape Town" -> ground "Newlands", city "Cape Town"
const splitVenue = (venue) => {
  const parts = String(venue || "").split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return { ground: parts[0] || "", city: "" };
  return { ground: parts.slice(0, -1).join(", "), city: parts[parts.length - 1] };
};

const TYPICAL = { test: "Up to 5 days", odi: "1 day (50 overs a side)", t20: "1 day (20 overs a side)" };

export default function MatchInfoPanel({
  match, matchId, title, toss, meta, result, startTime, teams, logoFor, shortFor,
  inningsInfo, scorecardPlayers, hasAnnouncedSquad, onOpenTab, onBack,
}) {
  const { ground, city } = splitVenue(match?.venue);
  const format = match?.matchType && match.matchType !== "unknown" ? String(match.matchType).toUpperCase() : "";
  const dayMatch = /day (\d+)/i.exec(match?.status || "");
  const international = match?.category === "international";

  const scoreOf = (team) =>
    inningsInfo
      .filter((i) => String(i.title).toLowerCase() === String(team).toLowerCase())
      .map((i) => formatInningsTotal(i.total))
      .filter(Boolean)
      .join(" & ");

  const bowlingFirst = toss?.battingFirst && teams.length === 2
    ? teams.find((t) => t.toLowerCase() !== toss.battingFirst.toLowerCase())
    : "";

  const seen = (name) =>
    scorecardPlayers.find((g) => g.name.toLowerCase() === String(name).toLowerCase())?.players.length ?? 0;

  return (
    <section className="mt-7">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-700">Selected match</p>
          <h2 className="mt-1 text-xl font-black text-slate-900 sm:text-2xl">Match Information</h2>
          <p className="mt-1 text-sm text-slate-500">Provider data, plus values worked out from it. Anything the provider does not send is marked.</p>
        </div>
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm hover:border-emerald-300 hover:text-emerald-700">
          <ArrowLeft size={15} /> Back to Summary
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Match Overview" icon={Info}>
          <Row label="Match" value={match?.name} />
          <Row label="Match ID" value={match?.id || match?.matchId || matchId} mono />
          <Row label="Series" value={title.series || match?.seriesName} />
          <Row label="Format" value={format} />
          <Row label="Match number / stage" value={title.stage} />
          <Row label="Category" value={international ? "International" : match?.category ? "Other (domestic / non-senior)" : ""} />
          <Row label="Status" value={meta.label} />
          <Row label="Provider status" value={match?.status} />
          <Row label="Result" value={result} />
        </Card>

        <Card title="Venue and Time" icon={MapPin} note="Times are shown in Indian Standard Time (IST). City is read from the provider's venue text.">
          <Row label="Ground" value={ground} />
          <Row label="City" value={city} />
          <Row label="Country" value="" />
          <Row label="Start time (IST)" value={startTime} />
          <Row label="Start time (UTC)" value={match?.dateTimeGMT ? utcText(match.dateTimeGMT) : ""} />
          <Row label="Match day" value={dayMatch ? `Day ${dayMatch[1]}` : ""} />
          <Row label="Typical duration" value={international ? TYPICAL[match?.matchType] : "Varies by competition"} />
        </Card>

        <Card title="Toss" icon={Trophy}>
          {toss?.available ? (
            <>
              <Row label="Toss won by" value={toss.winner} />
              <Row label="Decision" value={toss.decision === "bat" ? "Chose to bat" : toss.decision === "bowl" ? "Chose to bowl" : ""} />
              <Row label="Batting first" value={toss.battingFirst} />
              <Row label="Bowling first" value={bowlingFirst} />
            </>
          ) : (
            <p className="py-3 text-sm italic text-slate-400">The toss has not been reported by the data source for this match.</p>
          )}
        </Card>

        <Card title="Match Officials" icon={Users} note="The cricket data provider used by this project does not include officials, so none are shown rather than invented.">
          <Row label="On-field umpires" value="" />
          <Row label="Third umpire" value="" />
          <Row label="Match referee" value="" />
        </Card>

        <Card title="Match Conditions" icon={Clock3} note="Weather and pitch reports are not part of the provider's data.">
          <Row label="Weather" value="" />
          <Row label="Pitch" value="" />
          <Row label="Innings recorded" value={inningsInfo.length ? String(inningsInfo.length) : ""} />
          {inningsInfo.map((i, n) => (
            <Row key={n} label={`Innings ${n + 1}`} value={`${i.title}: ${formatInningsTotal(i.total) || "score not available"}`} />
          ))}
        </Card>

        <Card title="Teams and Squads" icon={Users}>
          <div className="space-y-4 py-3">
            {teams.map((name) => (
              <div key={name} className="flex items-center gap-3">
                {logoFor(name) ? (
                  <img src={logoFor(name)} alt="" className="h-9 w-9 rounded-full border border-slate-100 bg-white object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100"><Trophy size={15} className="text-slate-400" /></span>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900">
                    {name}
                    {shortFor(name) && <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">{shortFor(name)}</span>}
                  </p>
                  <p className="text-xs text-slate-500">
                    {scoreOf(name) || "No score yet"} · {seen(name)} players seen in the scorecard
                  </p>
                </div>
              </div>
            ))}
            {teams.length === 0 && <p className="text-sm italic text-slate-400">{NA}</p>}
          </div>
          <Row label="Announced squad" value={hasAnnouncedSquad ? "Available — open Squads" : ""} />
          <Row label="Playing XI" value="" />
          <Row label="Captain / keeper" value="" />
          <button type="button" onClick={() => onOpenTab("squads")} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:text-emerald-900">
            Open Squads <ChevronRight size={15} />
          </button>
        </Card>
      </div>
    </section>
  );
}