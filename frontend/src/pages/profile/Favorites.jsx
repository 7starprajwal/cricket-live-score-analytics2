import { Link } from "react-router-dom";
import FavoriteToggle from "../../components/common/FavoriteToggle";
import { getFavorites } from "../../services/userService";
import { getAccessToken } from "../../utils/storage";
import {
  ArrowRight,
  Heart,
  RefreshCw,
  Star,
  Trophy,
  User,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

const Favorites = () => {
  const { user, setUser } = useAuth();

  const [activeTab, setActiveTab] = useState("matches");
  const [loading, setLoading] = useState(false);

  const favorites = {
    matches: user?.favorites?.matches || [],
    players: user?.favorites?.players || [],
    teams: user?.favorites?.teams || [],
  };

  const tabs = [
    {
      id: "matches",
      label: "Matches",
      icon: Trophy,
      count: favorites.matches.length,
    },
    {
      id: "players",
      label: "Players",
      icon: User,
      count: favorites.players.length,
    },
    {
      id: "teams",
      label: "Teams",
      icon: Users,
      count: favorites.teams.length,
    },
  ];

  const [error, setError] = useState("");
  const handleRefresh = async () => {
    const token = getAccessToken();
    setLoading(true);
    setError("");
    try {
      const response = await getFavorites();
      const updated = response?.data?.favorites;
      if (!updated) throw new Error();
      if (token && token === getAccessToken()) setUser(current => current && ({ ...current, favorites: updated }));
    } catch {
      setError("Unable to refresh favorites.");
    } finally {
      setLoading(false);
    }
  };

  const currentItems = favorites[activeTab];

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {error && <p role="alert" className="text-red-700">{error}</p>}
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

          <div>

            <div className="mb-2 flex items-center gap-2">
              <Heart className="h-6 w-6 text-red-500" />

              <span className="text-sm font-semibold uppercase tracking-wider text-red-500">
                Personal Library
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Favorites
            </h1>

            <p className="mt-2 text-slate-500">
              Keep track of your favorite matches, players and teams.
            </p>

          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loading ? "animate-spin" : ""
              }`}
            />

            Refresh
          </button>

        </div>

        {/* Summary */}
        <section className="mb-6 grid gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center justify-between">

              <div>
                <p className="text-sm text-slate-500">
                  Favorite Matches
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {favorites.matches.length}
                </p>
              </div>

              <div className="rounded-xl bg-emerald-50 p-3">
                <Trophy className="h-5 w-5 text-emerald-600" />
              </div>

            </div>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center justify-between">

              <div>
                <p className="text-sm text-slate-500">
                  Favorite Players
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {favorites.players.length}
                </p>
              </div>

              <div className="rounded-xl bg-purple-50 p-3">
                <User className="h-5 w-5 text-purple-600" />
              </div>

            </div>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center justify-between">

              <div>
                <p className="text-sm text-slate-500">
                  Favorite Teams
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {favorites.teams.length}
                </p>
              </div>

              <div className="rounded-xl bg-green-50 p-3">
                <Users className="h-5 w-5 text-green-600" />
              </div>

            </div>

          </div>

        </section>

        {/* Favorites Container */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* Tabs */}
          <div className="border-b border-slate-200">

            <div className="flex overflow-x-auto">

              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex min-w-fit items-center gap-2 border-b-2 px-5 py-4 text-sm font-semibold transition ${
                      active
                        ? "border-emerald-600 text-emerald-600"
                        : "border-transparent text-slate-500 hover:text-slate-900"
                    }`}
                  >

                    <Icon className="h-4 w-4" />

                    {tab.label}

                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        active
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {tab.count}
                    </span>

                  </button>
                );
              })}

            </div>

          </div>

          {/* Content */}
          {currentItems.length === 0 ? (
            <div className="flex min-h-96 flex-col items-center justify-center px-6 text-center">

              <div className="mb-5 rounded-full bg-slate-100 p-5">
                <Heart className="h-9 w-9 text-slate-300" />
              </div>

              <h2 className="text-xl font-bold text-slate-900">
                No favorite{" "}
                {activeTab === "matches"
                  ? "matches"
                  : activeTab === "players"
                  ? "players"
                  : "teams"}
              </h2>

              <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">
                Add{" "}
                {activeTab === "matches"
                  ? "matches"
                  : activeTab === "players"
                  ? "players"
                  : "teams"}{" "}
                to your favorites and they will appear here.
              </p>

              <a
                href={
                  activeTab === "matches"
                    ? "/matches"
                    : activeTab === "players"
                    ? "/players"
                    : "/teams"
                }
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                Explore{" "}
                {activeTab === "matches"
                  ? "Matches"
                  : activeTab === "players"
                  ? "Players"
                  : "Teams"}

                <ArrowRight className="h-4 w-4" />
              </a>

            </div>
          ) : (
            <div className="divide-y divide-slate-100">

              {currentItems.map((item, index) => (
                <div
                  key={`${item}-${index}`}
                  className="flex items-center justify-between gap-4 p-5 transition hover:bg-slate-50 sm:p-6"
                >

                  <div className="flex min-w-0 items-center gap-4">

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50">

                      {activeTab === "matches" && (
                        <Trophy className="h-5 w-5 text-emerald-600" />
                      )}

                      {activeTab === "players" && (
                        <User className="h-5 w-5 text-purple-600" />
                      )}

                      {activeTab === "teams" && (
                        <Users className="h-5 w-5 text-green-600" />
                      )}

                    </div>

                    <div className="min-w-0">

                      <p className="truncate font-bold text-slate-900">
                        <Link className="hover:underline" to={"/" + activeTab + "/" + encodeURIComponent(item)}>{item}</Link>
                      </p>

                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">

                        <Star className="h-3.5 w-3.5 fill-current text-amber-400" />

                        <span>
                          Saved to favorites
                        </span>

                      </div>

                    </div>

                  </div>

                  <FavoriteToggle type={activeTab} id={item} />

                </div>
              ))}

            </div>
          )}

        </section>

        {/* Information */}
        <section className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-5">

          <div className="flex items-start gap-3">

            <Star className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />

            <div>

              <h3 className="font-bold text-emerald-900">
                Your Favorites
              </h3>

              <p className="mt-1 text-sm leading-6 text-emerald-800">
                Favorite matches, players and teams are associated
                with your account and can be used for personalized
                notifications and cricket updates.

              </p>

            </div>

          </div>

        </section>

      </div>
    </main>
  );
};

export default Favorites;