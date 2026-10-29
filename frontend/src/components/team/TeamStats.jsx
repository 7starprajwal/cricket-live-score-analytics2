import {
  Activity,
  Award,
  Shield,
  Target,
  Trophy,
} from "lucide-react";

const StatBox = ({ label, value, icon: Icon }) => {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
        <Icon size={14} />
        <span>{label}</span>
      </div>

      <p className="mt-2 text-2xl font-black text-slate-900">
        {value ?? 0}
      </p>
    </div>
  );
};

const TeamStats = ({ team }) => {
  if (!team) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
        Team statistics are not available.
      </div>
    );
  }

  const played = Number(team.matchesPlayed || 0);
  const won = Number(team.won || 0);
  const lost = Number(team.lost || 0);
  const tied = Number(team.tied || 0);
  const noResults = Number(team.noResults || 0);

  const winRate =
    played > 0
      ? ((won / played) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Shield size={22} />
        </div>

        <div>
          <h2 className="text-lg font-black text-slate-900">
            Team Statistics
          </h2>

          <p className="text-xs text-slate-400">
            Overall recorded performance
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <StatBox
          label="Matches"
          value={played}
          icon={Trophy}
        />

        <StatBox
          label="Won"
          value={won}
          icon={Award}
        />

        <StatBox
          label="Lost"
          value={lost}
          icon={Target}
        />

        <StatBox
          label="Win Rate"
          value={`${winRate}%`}
          icon={Activity}
        />

        <StatBox
          label="Tied"
          value={tied}
          icon={Activity}
        />

        <StatBox
          label="No Result"
          value={noResults}
          icon={Activity}
        />
      </div>
    </div>
  );
};

export default TeamStats;