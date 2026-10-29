import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Trophy,
  Users,
} from "lucide-react";

const SeriesDetails = () => {
  const series = null;
  const matches = [];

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
          Back to Series
        </button>

        {/* Series Header */}
        <section className="mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

          <div className="h-32 bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600" />

          <div className="px-5 py-7 sm:px-8">

            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">

              <div className="flex items-center gap-4">

                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-50">
                  <Trophy className="h-8 w-8 text-blue-600" />
                </div>

                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-blue-600">
                      Series
                    </span>

                    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-600">
                      Active
                    </span>

                  </div>

                  <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    {series?.name || "Series Details"}
                  </h1>

                  <p className="mt-2 text-sm text-slate-500">
                    Series fixtures, results, teams and statistics
                  </p>
                </div>

              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

                <div className="rounded-xl bg-slate-50 px-4 py-3 text-center">
                  <p className="text-xs text-slate-400">
                    Matches
                  </p>

                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {matches.length}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 px-4 py-3 text-center">
                  <p className="text-xs text-slate-400">
                    Teams
                  </p>

                  <p className="mt-1 text-lg font-bold text-slate-900">
                    0
                  </p>
                </div>

                <div className="col-span-2 rounded-xl bg-slate-50 px-4 py-3 text-center sm:col-span-1">
                  <p className="text-xs text-slate-400">
                    Format
                  </p>

                  <p className="mt-1 text-lg font-bold text-slate-900">
                    T20
                  </p>
                </div>

              </div>

            </div>

          </div>

        </section>

        {/* Series information */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
              <CalendarDays className="h-5 w-5 text-blue-600" />
            </div>

            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Start Date
            </p>

            <p className="mt-1 font-bold text-slate-900">
              Not available
            </p>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50">
              <Clock3 className="h-5 w-5 text-purple-600" />
            </div>

            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              End Date
            </p>

            <p className="mt-1 font-bold text-slate-900">
              Not available
            </p>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </div>

            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Completed
            </p>

            <p className="mt-1 font-bold text-slate-900">
              0
            </p>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50">
              <Trophy className="h-5 w-5 text-orange-600" />
            </div>

            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Status
            </p>

            <p className="mt-1 font-bold text-slate-900">
              Not available
            </p>

          </div>

        </section>

        {/* Teams */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5">

            <div className="flex items-center gap-3">

              <Users className="h-5 w-5 text-blue-600" />

              <div>
                <h2 className="font-bold text-slate-900">
                  Participating Teams
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Teams participating in this series.
                </p>
              </div>

            </div>

          </div>

          <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">

            <div className="mb-4 rounded-full bg-slate-100 p-4">
              <Users className="h-7 w-7 text-slate-400" />
            </div>

            <h3 className="font-semibold text-slate-900">
              Team information unavailable
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              Participating teams will appear here when series data
              is loaded from the backend.
            </p>

          </div>

        </section>

        {/* Fixtures */}
        <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5">

            <div className="flex items-center gap-3">

              <CalendarDays className="h-5 w-5 text-blue-600" />

              <div>
                <h2 className="font-bold text-slate-900">
                  Fixtures & Results
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Matches scheduled or completed in this series.
                </p>
              </div>

            </div>

          </div>

          {matches.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">

              <div className="mb-5 rounded-full bg-slate-100 p-5">
                <CalendarDays className="h-8 w-8 text-slate-400" />
              </div>

              <h3 className="text-lg font-bold text-slate-900">
                No fixtures available
              </h3>

              <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">
                Series matches will be displayed here when fixture
                information is available.
              </p>

            </div>
          ) : (
            <div className="divide-y divide-slate-100">

              {matches.map((match) => (
                <a
                  key={match.id}
                  href={`/matches/${match.id}`}
                  className="block p-6 transition hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between">

                    <div>
                      <p className="font-bold text-slate-900">
                        {match.name}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        {match.date}
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
                      View
                    </span>

                  </div>
                </a>
              ))}

            </div>
          )}

        </section>

        {/* Series Analytics */}
        <section className="grid gap-6 lg:grid-cols-2">

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-5 flex items-center gap-3">

              <div className="rounded-xl bg-blue-50 p-3">
                <BarChart3 className="h-5 w-5 text-blue-600" />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Series Statistics
                </h2>

                <p className="text-sm text-slate-500">
                  Performance statistics
                </p>
              </div>

            </div>

            <div className="space-y-4">

              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm text-slate-500">
                  Total Matches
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
                  Wickets
                </span>

                <span className="font-bold text-slate-900">
                  0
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
                  Top Performers
                </h2>

                <p className="text-sm text-slate-500">
                  Leading players in this series
                </p>
              </div>

            </div>

            <div className="flex min-h-32 flex-col items-center justify-center text-center">

              <Trophy className="h-7 w-7 text-slate-300" />

              <p className="mt-3 text-sm text-slate-500">
                Performance data will appear here.
              </p>

            </div>

          </div>

        </section>

      </div>
    </main>
  );
};

export default SeriesDetails;