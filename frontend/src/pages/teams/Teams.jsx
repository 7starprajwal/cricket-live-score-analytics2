import {
  Globe2,
  Search,
  Shield,
  Star,
  Trophy,
  Users,
} from "lucide-react";

const Teams = () => {
  const teams = [];

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-8">
          <div className="mb-2 flex items-center gap-2">
            <Shield className="h-6 w-6 text-blue-600" />

            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Cricket Teams
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Teams
          </h1>

          <p className="mt-2 text-slate-500">
            Explore international and domestic cricket teams,
            squads and performance.
          </p>
        </div>

        {/* Search */}
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

            <input
              type="text"
              placeholder="Search teams..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white"
            />
          </div>

        </section>

        {/* Filters */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <select
            defaultValue="all"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">
              All Regions
            </option>

            <option value="asia">
              Asia
            </option>

            <option value="europe">
              Europe
            </option>

            <option value="africa">
              Africa
            </option>

            <option value="oceania">
              Oceania
            </option>
          </select>

          <select
            defaultValue="all"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">
              All Formats
            </option>

            <option value="test">
              Test
            </option>

            <option value="odi">
              ODI
            </option>

            <option value="t20">
              T20
            </option>
          </select>

          <select
            defaultValue="all"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">
              Team Type
            </option>

            <option value="international">
              International
            </option>

            <option value="domestic">
              Domestic
            </option>
          </select>

          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Trophy className="h-4 w-4" />
            Rankings
          </button>

        </section>

        {/* Team statistics */}
        <section className="mb-8 grid gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-blue-50 p-3">
                <Shield className="h-5 w-5 text-blue-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Teams
                </p>

                <p className="text-2xl font-bold text-slate-900">
                  {teams.length}
                </p>
              </div>

            </div>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-yellow-50 p-3">
                <Trophy className="h-5 w-5 text-yellow-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Top Teams
                </p>

                <p className="text-2xl font-bold text-slate-900">
                  0
                </p>
              </div>

            </div>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-green-50 p-3">
                <Globe2 className="h-5 w-5 text-green-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Countries
                </p>

                <p className="text-2xl font-bold text-slate-900">
                  0
                </p>
              </div>

            </div>

          </div>

        </section>

        {/* Team directory */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5">

            <div className="flex items-center gap-3">

              <Users className="h-5 w-5 text-blue-600" />

              <div>
                <h2 className="font-bold text-slate-900">
                  Team Directory
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Cricket teams available in the platform.
                </p>
              </div>

            </div>

          </div>

          {teams.length === 0 ? (
            <div className="flex min-h-80 flex-col items-center justify-center px-6 text-center">

              <div className="mb-5 rounded-full bg-slate-100 p-5">
                <Shield className="h-8 w-8 text-slate-400" />
              </div>

              <h3 className="text-xl font-bold text-slate-900">
                No teams available
              </h3>

              <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">
                Team information will appear here when team data is
                loaded from the cricket database.
              </p>

            </div>
          ) : (
            <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

              {teams.map((team) => (
                <a
                  key={team.id}
                  href={`/teams/${team.id}`}
                  className="group rounded-2xl border border-slate-200 p-5 transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
                >

                  <div className="mb-4 flex items-center justify-between">

                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
                      <Shield className="h-7 w-7 text-blue-600" />
                    </div>

                    <Star className="h-5 w-5 text-slate-300 transition group-hover:text-yellow-500" />

                  </div>

                  <h3 className="font-bold text-slate-900">
                    {team.name}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {team.country}
                  </p>

                  <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-3">

                    <span className="text-xs text-slate-400">
                      Players
                    </span>

                    <span className="text-sm font-semibold text-slate-700">
                      {team.players || 0}
                    </span>

                  </div>

                </a>
              ))}

            </div>
          )}

        </section>

      </div>
    </main>
  );
};

export default Teams;