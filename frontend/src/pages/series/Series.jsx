import {
  CalendarDays,
  ChevronRight,
  Search,
  Trophy,
  Users,
} from "lucide-react";

const Series = () => {
  const series = [];

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-8">
          <div className="mb-2 flex items-center gap-2">
            <Trophy className="h-6 w-6 text-blue-600" />

            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Cricket Competitions
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Series
          </h1>

          <p className="mt-2 text-slate-500">
            Explore cricket series, tournaments, fixtures and results.
          </p>
        </div>

        {/* Search */}
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

            <input
              type="text"
              placeholder="Search series or tournaments..."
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
              All Status
            </option>

            <option value="ongoing">
              Ongoing
            </option>

            <option value="upcoming">
              Upcoming
            </option>

            <option value="completed">
              Completed
            </option>
          </select>

          <select
            defaultValue="all"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">
              All Types
            </option>

            <option value="international">
              International
            </option>

            <option value="domestic">
              Domestic
            </option>

            <option value="league">
              League
            </option>
          </select>

          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <CalendarDays className="h-4 w-4" />
            Fixtures
          </button>

        </section>

        {/* Series summary */}
        <section className="mb-8 grid gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-blue-50 p-3">
                <Trophy className="h-5 w-5 text-blue-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Total Series
                </p>

                <p className="text-2xl font-bold text-slate-900">
                  {series.length}
                </p>
              </div>

            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-green-50 p-3">
                <CalendarDays className="h-5 w-5 text-green-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Ongoing
                </p>

                <p className="text-2xl font-bold text-slate-900">
                  0
                </p>
              </div>

            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-purple-50 p-3">
                <Users className="h-5 w-5 text-purple-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Teams
                </p>

                <p className="text-2xl font-bold text-slate-900">
                  0
                </p>
              </div>

            </div>
          </div>

        </section>

        {/* Series directory */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5">

            <div className="flex items-center gap-3">

              <Trophy className="h-5 w-5 text-blue-600" />

              <div>
                <h2 className="font-bold text-slate-900">
                  Series Directory
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Available cricket series and competitions.
                </p>
              </div>

            </div>

          </div>

          {series.length === 0 ? (
            <div className="flex min-h-80 flex-col items-center justify-center px-6 text-center">

              <div className="mb-5 rounded-full bg-slate-100 p-5">
                <Trophy className="h-8 w-8 text-slate-400" />
              </div>

              <h3 className="text-xl font-bold text-slate-900">
                No series available
              </h3>

              <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">
                Cricket series and tournament information will appear
                here when series data is loaded from the backend.
              </p>

            </div>
          ) : (
            <div className="divide-y divide-slate-100">

              {series.map((item) => (
                <a
                  key={item.id}
                  href={`/series/${item.id}`}
                  className="group block p-6 transition hover:bg-slate-50"
                >

                  <div className="flex items-center justify-between gap-4">

                    <div className="flex min-w-0 items-center gap-4">

                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50">
                        <Trophy className="h-6 w-6 text-blue-600" />
                      </div>

                      <div className="min-w-0">

                        <h3 className="truncate font-bold text-slate-900">
                          {item.name}
                        </h3>

                        <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">

                          <span>
                            {item.type}
                          </span>

                          <span>
                            {item.status}
                          </span>

                          <span>
                            {item.matches || 0} matches
                          </span>

                        </div>

                      </div>

                    </div>

                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" />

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

export default Series;