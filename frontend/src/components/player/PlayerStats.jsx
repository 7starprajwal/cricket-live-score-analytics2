import {
  Activity,
  Award,
  CircleDot,
  Target,
  Trophy,
} from "lucide-react";

const StatItem = ({ label, value, icon: Icon }) => {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
        {Icon && <Icon size={14} />}
        <span>{label}</span>
      </div>

      <p className="mt-2 text-xl font-black text-slate-900">
        {value ?? 0}
      </p>
    </div>
  );
};

const FormatStats = ({ title, stats }) => {
  if (!stats) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="text-lg font-black text-slate-900">
        {title}
      </h3>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <StatItem
          label="Matches"
          value={stats.matches}
          icon={Trophy}
        />

        <StatItem
          label="Innings"
          value={stats.innings}
          icon={Activity}
        />

        <StatItem
          label="Runs"
          value={stats.runs}
          icon={Award}
        />

        <StatItem
          label="Highest"
          value={stats.highestScore}
          icon={Award}
        />

        <StatItem
          label="Average"
          value={Number(stats.average || 0).toFixed(2)}
          icon={Target}
        />

        <StatItem
          label="Strike Rate"
          value={Number(stats.strikeRate || 0).toFixed(2)}
          icon={Activity}
        />

        <StatItem
          label="100s"
          value={stats.hundreds}
          icon={Award}
        />

        <StatItem
          label="50s"
          value={stats.fifties}
          icon={CircleDot}
        />

        <StatItem
          label="4s"
          value={stats.fours}
          icon={CircleDot}
        />

        <StatItem
          label="6s"
          value={stats.sixes}
          icon={CircleDot}
        />

        <StatItem
          label="Wickets"
          value={stats.wickets}
          icon={Target}
        />

        <StatItem
          label="Economy"
          value={Number(stats.economy || 0).toFixed(2)}
          icon={Activity}
        />
      </div>
    </div>
  );
};

const PlayerStats = ({ stats }) => {
  if (!stats) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
        Player statistics are not available.
      </div>
    );
  }

  const formats = stats.formats || {};

  return (
    <div className="space-y-5">
      {stats.career && (
        <FormatStats
          title="Career Statistics"
          stats={stats.career}
        />
      )}

      {formats.test && (
        <FormatStats
          title="Test"
          stats={formats.test}
        />
      )}

      {formats.odi && (
        <FormatStats
          title="ODI"
          stats={formats.odi}
        />
      )}

      {formats.t20 && (
        <FormatStats
          title="T20"
          stats={formats.t20}
        />
      )}
    </div>
  );
};

export default PlayerStats;