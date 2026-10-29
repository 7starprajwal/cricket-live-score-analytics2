import { Link } from "react-router-dom";
import { ArrowRight, UserRound } from "lucide-react";

const PlayerCard = ({ player }) => {
  if (!player) return null;

  const playerId =
    player.playerId ||
    player.id ||
    player._id;

  const name =
    player.name ||
    player.playerName ||
    "Unknown Player";

  const role =
    player.role ||
    "Cricketer";

  const country =
    player.country ||
    "";

  const image =
    player.playerImage ||
    player.image ||
    "";

  return (
    <Link
      to={`/players/${encodeURIComponent(playerId || name)}`}
      className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="flex items-center gap-4 p-5">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-slate-100">
          {image ? (
            <img
              src={image}
              alt={name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400">
              <UserRound size={28} />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold text-slate-900 group-hover:text-emerald-700">
            {name}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {role}
          </p>

          {country && (
            <p className="mt-1 text-xs text-slate-400">
              {country}
            </p>
          )}
        </div>

        <ArrowRight
          size={18}
          className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-600"
        />
      </div>

      {(player.battingStyle ||
        player.bowlingStyle) && (
        <div className="border-t border-slate-100 bg-slate-50 px-5 py-3">
          <div className="flex flex-wrap gap-2 text-xs text-slate-500">
            {player.battingStyle && (
              <span className="rounded-full bg-white px-3 py-1">
                Bat: {player.battingStyle}
              </span>
            )}

            {player.bowlingStyle && (
              <span className="rounded-full bg-white px-3 py-1">
                Bowl: {player.bowlingStyle}
              </span>
            )}
          </div>
        </div>
      )}
    </Link>
  );
};

export default PlayerCard;