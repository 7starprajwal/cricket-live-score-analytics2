import { Link } from "react-router-dom";
import { ChevronRight, Trophy } from "lucide-react";

const ballsFrom = (overs) => {
  const m = String(overs ?? "").match(/^(\d+)(?:\.([0-5]))?$/);
  return m ? Number(m[1]) * 6 + Number(m[2] || 0) : null;
};

const atCrease = (b) =>
  String(b?.dismissalText ?? "").trim().toLowerCase() === "batting";

function PlayerName({ b, team }) {
  if (!b?.id) return <span>{b?.name}</span>;
  const q = new URLSearchParams({ name: b.name });
  if (team) q.set("team", team);
  return (
    <Link
      to={`/players/${encodeURIComponent(b.id)}?${q}`}
      className="hover:text-emerald-700 hover:underline"
    >
      {b.name}
    </Link>
  );
}

export default function SummaryPanel({ match, inningsInfo, toss, isLive, onOpenTab }) {
  const rows = inningsInfo.filter((i) => i.total && i.total.runs !== null);
  const last = rows[rows.length - 1];

  let crease = null;
  for (let i = inningsInfo.length - 1; i >= 0; i -= 1) {
    const list = (inningsInfo[i].innings?.batting || []).filter(atCrease);
    if (list.length) {
      crease = { team: inningsInfo[i].title, list };
      break;
    }
  }

  const balls = last ? ballsFrom(last.total.overs) : null;
  const rate =
    last && balls > 0 ? ((last.total.runs / balls) * 6).toFixed(2) : null;

  const links = [
    ["scorecard", "Full scorecard"],
    ["info", "Match information"],
    ["squads", "Squads"],
    ["analytics", "ML predictions"],
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-700">
          Current situation
        </p>
        <p className="mt-2 text-lg font-black text-slate-900">
          {match?.status || "Status not provided"}
        </p>
        {toss?.available && (
          <p className="mt-1 text-sm text-slate-500">{toss.text}</p>
        )}

        {rows.length === 0 ? (
          <p className="mt-4 text-sm italic text-slate-400">
            No innings score has been reported yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {rows.map((r, i) => (
              <div key={`${r.title}-${i}`} className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase text-slate-400">
                  {r.title} · innings {i + 1}
                </p>
                <p className="mt-1 text-2xl font-black text-slate-900">
                  {r.total.runs}/{r.total.wickets ?? "—"}
                  <span className="ml-2 text-sm font-semibold text-slate-500">
                    {r.total.overs ? `${r.total.overs} ov` : ""}
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}

        {rate && (
          <p className="mt-3 text-sm text-slate-600">
            Run rate in the latest innings: <strong>{rate}</strong>{" "}
            <span className="text-xs text-slate-400">
              (calculated from the provider's runs and overs)
            </span>
          </p>
        )}
      </div>

      {isLive && crease && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-800">
            At the crease · {crease.team}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
            {crease.list.map((b) => (
              <p key={b.id || b.name} className="text-base font-extrabold text-slate-900">
                <PlayerName b={b} team={crease.team} />
                <span className="ml-2 text-sm font-bold text-emerald-800">
                  {b.runs} ({b.balls})
                </span>
              </p>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Marked by the provider's "batting" status. The provider does not say
            who is on strike or who is bowling.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {links.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onOpenTab(id)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm hover:border-emerald-300 hover:text-emerald-700"
          >
            <Trophy size={14} />
            {label}
            <ChevronRight size={14} />
          </button>
        ))}
      </div>
    </div>
  );
}