import {
  Activity,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  Shield,
  Star,
  Trophy,
  Users,
} from "lucide-react";

const TeamDetails = () => {
  const team = null;
  const squad = [];

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Back */}
        <button
          type="button"
          onClick={() => window.history.back()}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Teams
        </button>

        {/* Team Header */}
        <section className="mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

          <div className="h-32 bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600" />

          <div className="px-5 pb-7 sm:px-8">

            <div className="-mt-12 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">

                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-slate-100 shadow-md">
                  <Shield className="h-10 w-10 text-blue-600" />
                </div>

                <div className="pb-1">

                  <div className="flex flex-wrap items-center gap-2">

                    <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                      {team?.name || "Team Profile"}
                    </h1>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
                      Team
                    </span>

                  </div>

                  <p className="mt-2 text-sm text-slate-500">
                    Team profile, squad and performance information
                  </p>

                </div>

              </div>

              <button
                type="button"
                className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-600"
              >
                <Star className="h-4 w-4" />
                Follow Team
              </button>

            </div>

          </div>

        </section>

        {/* Team Information */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
              <Shield className="h-5 w-5 text-blue-600" />
            </div>

            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Country
            </p>

            <p className="mt-1 font-bold text-slate-900">
              {team?.country || "Not available"}
            </p>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
              <Users className="h-5 w-5 text-green-600" />
            </div>

            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Squad
            </p>

            <p className="mt-1 font-bold text-slate-900">
              {squad.length} Players
            </p>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-50">
              <Trophy className="h-5 w-5 text-yellow-600" />
            </div>

            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Matches
            </p>

            <p className="mt-1 font-bold text-slate-900">
              0
            </p>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50">
              <Activity className="h-5 w-5 text-purple-600" />
            </div>

            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Win Rate
            </p>

            <p className="mt-1 font-bold text-slate-900">
              0%
            </p>

          </div>

        </section>

        {/* Squad */}
        <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5">

            <div className="flex items-center gap-3">

              <Users className="h-5 w-5 text-blue-600" />

              <div>
                <h2 className="font-bold text-slate-900">
                  Squad
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Current team players and roles.
                </p>
              </div>

            </div>

          </div>

          {squad.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">

              <div className="mb-5 rounded-full bg-slate-100 p-5">
                <Users className="h-8 w-8 text-slate-400" />
              </div>

              <h3 className="text-lg font-bold text-slate-900">
                Squad information unavailable
              </h3>

              <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">
                Team players and roles will appear here when squad
                information is available from the cricket data source.
              </p>

            </div>
          ) : (
            <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

              {squad.map((player) => (
                <a
                  key={player.id}
                  href={`/players/${player.id}`}
                  className="rounded-2xl border border-slate-200 p-5 transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
                >

                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
                    <Users className="h-6 w-6 text-blue-600" />
                  </div>

                  <h3 className="font-bold text-slate-900">
                    {player.name}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {player.role || "Player"}
                  </p>

                </a>
              ))}

            </div>
          )}

        </section>

        {/* Performance */}
        <section className="mb-6 grid gap-6 lg:grid-cols-2">

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-5 flex items-center gap-3">

              <div className="rounded-xl bg-blue-50 p-3">
                <BarChart3 className="h-5 w-5 text-blue-600" />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Team Performance
                </h2>

                <p className="text-sm text-slate-500">
                  Overall match performance
                </p>
              </div>

            </div>

            <div className="space-y-4">

              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm text-slate-500">
                  Wins
                </span>

                <span className="font-bold text-slate-900">
                  0
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm text-slate-500">
                  Losses
                </span>

                <span className="font-bold text-slate-900">
                  0
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">
                  Win Rate
                </span>

                <span className="font-bold text-green-600">
                  0%
                </span>
              </div>

            </div>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-5 flex items-center gap-3">

              <div className="rounded-xl bg-purple-50 p-3">
                <Trophy className="h-5 w-5 text-purple-600" />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Team Statistics
                </h2>

                <p className="text-sm text-slate-500">
                  Historical team statistics
                </p>
              </div>

            </div>

            <div className="space-y-4">

              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm text-slate-500">
                  Matches Played
                </span>

                <span className="font-bold text-slate-900">
                  0
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm text-slate-500">
                  Runs Scored
                </span>

                <span className="font-bold text-slate-900">
                  0
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">
                  Wickets Taken
                </span>

                <span className="font-bold text-slate-900">
                  0
                </span>
              </div>

            </div>

          </div>

        </section>

        {/* Recent Matches */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5">

            <div className="flex items-center gap-3">

              <CalendarDays className="h-5 w-5 text-blue-600" />

              <div>
                <h2 className="font-bold text-slate-900">
                  Recent Matches
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Latest matches involving this team.
                </p>
              </div>

            </div>

          </div>

          <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">

            <div className="mb-4 rounded-full bg-slate-100 p-4">
              <CalendarDays className="h-7 w-7 text-slate-400" />
            </div>

            <h3 className="font-semibold text-slate-900">
              No recent matches available
            </h3>

            <p className="mt-2 max-w-md text-sm text-slate-500">
              Recent team matches will be displayed here when match
              history is loaded.
            </p>

          </div>

        </section>

      </div>
    </main>
  );
};

export default TeamDetails;