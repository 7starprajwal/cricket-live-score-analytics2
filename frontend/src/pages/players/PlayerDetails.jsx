import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Award,
  BarChart3,
  CalendarDays,
  Cake,
  Info,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Shield,
  Star,
  Target,
  Trophy,
  User,
} from "lucide-react";
import { getPlayerStats, resolvePlayer } from "../../services/playerService";
import { getPlayerProfile } from "../../services/playerProfileService";

const FORMATS = [
  { value: "career", label: "Career" },
  { value: "test", label: "Test" },
  { value: "odi", label: "ODI" },
  { value: "t20", label: "T20" },
];

const PROVIDER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACCEPTED = ["exact", "abbreviated", "initial"];

const firstDefined = (...values) =>
  values.find((v) => v !== undefined && v !== null && String(v).trim() !== "");

const displayValue = (value, decimals = 0) => {
  if (value === undefined || value === null || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return decimals > 0 ? number.toFixed(decimals) : number.toLocaleString();
};

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
};

const PlayerDetails = () => {
  const { playerId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const nameFromLink = (searchParams.get("name") || "").trim();
  const teamFromLink = (searchParams.get("team") || "").trim();
  const fromProvider = PROVIDER_ID.test(playerId || "");

  const [player, setPlayer] = useState(null);
  const [matchedBy, setMatchedBy] = useState("id");
  const [countryChecked, setCountryChecked] = useState(false);
  const [unresolved, setUnresolved] = useState(null);
  const [format, setFormat] = useState("career");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Provider profile (picture, styles, birth details): "idle" | "loading" | "ok" | "error"
  const [bio, setBio] = useState(null);
  const [bioState, setBioState] = useState("idle");
  const [imageFailed, setImageFailed] = useState(false);

  const loadPlayer = useCallback(async () => {
    if (!playerId) {
      setError("A player ID was not provided in the URL.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setUnresolved(null);

    try {
      let datasetId = playerId;
      let how = "id";
      let checked = false;

      if (fromProvider) {
        if (!nameFromLink) {
          setPlayer(null);
          setUnresolved({
            reason: "This link has the provider's player ID but no player name, so the statistics dataset cannot be searched.",
            candidates: [],
          });
          return;
        }

        const found = await resolvePlayer(nameFromLink, teamFromLink);
        const result = found?.data;

        if (!result || !ACCEPTED.includes(result.status) || !result.match) {
          setPlayer(null);
          setUnresolved({
            reason:
              result?.status === "ambiguous"
                ? "More than one dataset player matches this name, so none was chosen."
                : "No player with this name exists in the statistics dataset.",
            candidates: result?.candidates || [],
          });
          return;
        }

        datasetId = result.match.playerId;
        how = result.status;
        checked = Boolean(result.countryChecked);
      }

      const response = await getPlayerStats(datasetId);
      if (response?.success === false) {
        throw new Error(response.message || "Unable to load player statistics.");
      }

      const data = response?.data?.player ?? response?.data;
      if (!data || typeof data !== "object") {
        throw new Error("No player statistics were found for this player.");
      }

      setPlayer(data);
      setMatchedBy(how);
      setCountryChecked(checked);
    } catch (err) {
      setPlayer(null);
      setError(
        err.response?.data?.message || err.message || "Could not load player details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [playerId, fromProvider, nameFromLink, teamFromLink]);

  useEffect(() => {
    loadPlayer();
  }, [loadPlayer]);

  // Provider profile is separate, so a provider failure never hides the statistics.
  useEffect(() => {
    setImageFailed(false);

    if (!fromProvider) {
      setBio(null);
      setBioState("idle");
      return undefined;
    }

    let alive = true;
    setBioState("loading");

    getPlayerProfile(playerId)
      .then((profile) => {
        if (!alive) return;
        setBio(profile);
        setBioState("ok");
      })
      .catch(() => {
        if (!alive) return;
        setBio(null);
        setBioState("error");
      });

    return () => {
      alive = false;
    };
  }, [playerId, fromProvider]);

  const stats = useMemo(() => {
    if (!player) return {};
    const formats = player.formats || {};
    const selected =
      format === "career"
        ? player.career || formats.career || player
        : formats[format] || player[format] || {};
    return selected && typeof selected === "object" ? selected : {};
  }, [player, format]);

  const name = firstDefined(bio?.name, player?.playerName, nameFromLink, "Player Profile");
  const country = firstDefined(bio?.country, player?.country, player?.nationality, teamFromLink);
  const rawRole = firstDefined(bio?.role, player?.role, player?.playingRole);
  const role = rawRole && String(rawRole).toLowerCase() !== "unknown" ? rawRole : "";
  const battingStyle = firstDefined(bio?.battingStyle, player?.battingStyle);
  const bowlingStyle = firstDefined(bio?.bowlingStyle, player?.bowlingStyle);
  const dateOfBirth = firstDefined(bio?.dateOfBirth, player?.dateOfBirth, player?.dob);
  const placeOfBirth = firstDefined(bio?.placeOfBirth, player?.placeOfBirth);
  const image = bio?.image || "";

  const matches = firstDefined(stats.matches, stats.matchCount, stats.Matches);
  const runs = firstDefined(stats.runs, stats.totalRuns, stats.Runs);
  const wickets = firstDefined(stats.wickets, stats.totalWickets, stats.Wickets);
  const average = firstDefined(stats.average, stats.battingAverage, stats.avg);
  const highestScore = firstDefined(stats.highestScore, stats.highest, stats.highScore);
  const strikeRate = firstDefined(stats.strikeRate, stats.battingStrikeRate);
  const fifties = firstDefined(stats.fifties, stats.halfCenturies);
  const hundreds = firstDefined(stats.hundreds, stats.centuries);
  const economy = firstDefined(stats.economy, stats.economyRate);
  const bestBowling = firstDefined(stats.bestBowling, stats.best_bowling);

  const formatLabel = FORMATS.find((i) => i.value === format)?.label || "Career";

  const profileCards = [
    { label: "Country", value: country, icon: Shield },
    { label: "Role", value: role, icon: Target },
    { label: "Batting Style", value: battingStyle, icon: Activity },
    { label: "Bowling Style", value: bowlingStyle, icon: Award },
    { label: "Date of Birth", value: formatDate(dateOfBirth), icon: Cake },
    { label: "Birthplace", value: placeOfBirth, icon: MapPin },
  ];

  const bioNote =
    bioState === "loading"
      ? "Loading profile details from the data provider…"
      : bioState === "error"
        ? "Profile details could not be loaded from the data provider just now (it may be rate-limited). Statistics below are unaffected."
        : bioState === "idle"
          ? "Open a player from a match page to load provider profile details such as the picture and playing styles."
          : "Profile details: data provider (cached for 7 days). Statistics: Cricsheet dataset.";

  const statRow = (label, value) => (
    <div key={label} className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="font-bold text-slate-900">
        {value === undefined || value === null || value === "" ? "—" : value}
      </span>
    </div>
  );

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-2 flex flex-wrap items-center gap-x-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <Link
            to="/players"
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-emerald-700"
          >
            All players
          </Link>
        </div>

        {loading ? (
          <section className="flex min-h-96 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 text-center">
            <LoaderCircle className="mb-4 h-9 w-9 animate-spin text-emerald-600" />
            <h1 className="font-bold text-slate-900">Loading player profile</h1>
          </section>
        ) : error ? (
          <section className="flex min-h-96 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 text-center">
            <div className="mb-4 rounded-full bg-red-50 p-4">
              <AlertCircle className="h-7 w-7 text-red-600" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Unable to load player</h1>
            <p className="mt-2 max-w-lg text-sm text-slate-500">{error}</p>
            <button
              type="button"
              onClick={loadPlayer}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          </section>
        ) : (
          <>
            {(matchedBy === "abbreviated" || matchedBy === "initial") && !unresolved && (
              <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                <Info size={18} className="mt-0.5 shrink-0" />
                <span>
                  Statistics matched by name, not by ID: the match lists <strong>{nameFromLink}</strong>, and the
                  dataset has exactly one player with{" "}
                  {matchedBy === "initial" ? "the same surname and first initial" : "the same initials and surname"}:{" "}
                  <strong>{player?.playerName}</strong>.{" "}
                  {countryChecked
                    ? "The team also matches the player's country."
                    : "The team could not be compared, because the dataset records no country for this player."}{" "}
                  Please check that this is the right player.
                </span>
              </div>
            )}

            {/* Hero */}
            <section className="mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="h-28 bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-800" />
              <div className="px-5 pb-6 sm:px-8">
                <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end">
                  <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow-md">
                    {image && !imageFailed ? (
                      <img
                        src={image}
                        alt={`${name}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                        onError={() => setImageFailed(true)}
                      />
                    ) : (
                      <User className="h-12 w-12 text-slate-400" />
                    )}
                  </div>
                  <div className="pb-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{name}</h1>
                      {role && (
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                          {role}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-slate-500">
                      {country || "Country not provided"}
                      {teamFromLink && country !== teamFromLink ? ` · playing for ${teamFromLink} in this match` : ""}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Profile cards */}
            <section className="mb-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {profileCards.map(({ label, value, icon: Icon }) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
                    <Icon className="h-5 w-5 text-emerald-700" />
                  </div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
                  <p className={`mt-1 font-bold ${value ? "text-slate-900" : "italic font-medium text-slate-400"}`}>
                    {value || "Not available"}
                  </p>
                </div>
              ))}
            </section>
            <p className="mb-6 text-xs text-slate-400">{bioNote}</p>

            {unresolved ? (
              <section className="mb-6 rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center shadow-sm">
                <p className="text-sm font-bold text-slate-800">No dataset statistics for this player</p>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  {unresolved.reason} No other player's statistics are shown instead.
                </p>
                {unresolved.candidates.length > 0 && (
                  <ul className="mx-auto mt-4 max-w-sm space-y-1 rounded-xl bg-slate-50 p-4 text-left text-sm text-slate-700">
                    {unresolved.candidates.map((c) => (
                      <li key={c.playerId}>
                        <Link
                          to={`/players/${encodeURIComponent(c.playerId)}`}
                          className="font-semibold hover:text-emerald-700 hover:underline"
                        >
                          {c.playerName}
                        </Link>
                        {c.country ? ` · ${c.country}` : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : (
              <>
                <section className="mb-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-5">
                    <div className="rounded-xl bg-emerald-50 p-3">
                      <BarChart3 className="h-5 w-5 text-emerald-700" />
                    </div>
                    <div>
                      <h2 className="font-bold text-slate-900">Career Statistics</h2>
                      <p className="mt-1 text-sm text-slate-500">Dataset-derived batting and bowling performance.</p>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="mb-6 flex flex-wrap gap-2">
                      {FORMATS.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => setFormat(item.value)}
                          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                            format === item.value
                              ? "bg-emerald-700 text-white"
                              : "border border-slate-200 text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                    <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {[
                        { label: "Matches", value: matches },
                        { label: "Runs", value: runs },
                        { label: "Wickets", value: wickets },
                        { label: "Batting Average", value: average, decimals: 2 },
                      ].map(({ label, value, decimals }) => (
                        <div key={label} className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs font-medium uppercase text-slate-400">{label}</p>
                          <p className="mt-2 text-2xl font-bold text-slate-900">{displayValue(value, decimals)}</p>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400">
                      Showing {formatLabel} statistics. A dash means the dataset has no value for that field.
                    </p>
                  </div>
                </section>

                <section className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="mb-5 flex items-center gap-3">
                      <Trophy className="h-5 w-5 text-emerald-700" />
                      <h2 className="font-bold text-slate-900">Batting Performance</h2>
                    </div>
                    <div className="space-y-4">
                      {statRow("Highest Score", highestScore)}
                      {statRow("Strike Rate", displayValue(strikeRate, 2))}
                      {statRow("50s / 100s", `${displayValue(fifties)} / ${displayValue(hundreds)}`)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="mb-5 flex items-center gap-3">
                      <Activity className="h-5 w-5 text-emerald-700" />
                      <h2 className="font-bold text-slate-900">Bowling Performance</h2>
                    </div>
                    <div className="space-y-4">
                      {statRow("Wickets", wickets)}
                      {statRow("Economy", displayValue(economy, 2))}
                      {statRow("Best Bowling", bestBowling)}
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* Match history */}
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-5">
                <CalendarDays className="h-5 w-5 text-emerald-700" />
                <div>
                  <h2 className="font-bold text-slate-900">Match History</h2>
                  <p className="mt-1 text-sm text-slate-500">Recent appearances and performances.</p>
                </div>
              </div>
              <div className="flex min-h-40 flex-col items-center justify-center px-6 py-6 text-center">
                <CalendarDays className="mb-3 h-7 w-7 text-slate-400" />
                <h3 className="font-semibold text-slate-900">Not available from the current data sources</h3>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                  The statistics dataset stores career totals, and the data provider's player profile stores totals
                  too. Neither lists individual matches, so none are shown rather than invented.
                </p>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
};

export default PlayerDetails;