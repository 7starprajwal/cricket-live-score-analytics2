import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Database,
  Search,
  Trophy,
} from "lucide-react";

const AdminMatches = () => {
  const matches = [];

  return (
    <main className="min-h-[calc(100vh-160px)] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2">
            <Trophy className="h-6 w-6 text-blue-600" />

            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Administration
            </span>
          </div>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Manage Matches
          </h1>

          <p className="mt-2 text-slate-500">
            Monitor and manage cricket match data.
          </p>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Total Matches
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {matches.length}
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-3">
                <Trophy className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Live Matches
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  0
                </p>
              </div>

              <div className="rounded-xl bg-red-50 p-3">
                <Clock3 className="h-5 w-5 text-red-600" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Completed
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  0
                </p>
              </div>

              <div className="rounded-xl bg-green-50 p-3">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Database
                </p>

                <p className="mt-2 text-lg font-bold text-green-600">
                  Connected
                </p>
              </div>

              <div className="rounded-xl bg-purple-50 p-3">
                <Database className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </div>

        </div>

        {/* Search and Filters */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-4 md:grid-cols-3">

            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

              <input
                type="text"
                placeholder="Search matches, teams or series..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white"
              />
            </div>

            <select
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
              defaultValue="all"
            >
              <option value="all">
                All Match Types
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

          </div>
        </div>

        {/* Match Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5">
            <div className="flex items-center gap-3">
              <CalendarDays className="h-5 w-5 text-blue-600" />

              <div>
                <h2 className="font-bold text-slate-900">
                  Match Database
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Cricket matches available in the platform.
                </p>
              </div>
            </div>
          </div>

          {matches.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">

              <div className="mb-4 rounded-full bg-slate-100 p-4">
                <Trophy className="h-8 w-8 text-slate-400" />
              </div>

              <h3 className="text-lg font-semibold text-slate-900">
                No matches to display
              </h3>

              <p className="mt-2 max-w-md text-sm text-slate-500">
                Match management is ready. Connect this page to
                the cricket database API to display match records.
              </p>

            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 font-semibold text-slate-600">
                      Match
                    </th>

                    <th className="px-6 py-4 font-semibold text-slate-600">
                      Type
                    </th>

                    <th className="px-6 py-4 font-semibold text-slate-600">
                      Status
                    </th>

                    <th className="px-6 py-4 font-semibold text-slate-600">
                      Date
                    </th>

                    <th className="px-6 py-4 font-semibold text-slate-600">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {matches.map((match) => (
                    <tr
                      key={match.id}
                      className="border-t border-slate-100"
                    >
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {match.name}
                      </td>

                      <td className="px-6 py-4 uppercase text-slate-500">
                        {match.type}
                      </td>

                      <td className="px-6 py-4">
                        {match.status}
                      </td>

                      <td className="px-6 py-4 text-slate-500">
                        {match.date}
                      </td>

                      <td className="px-6 py-4">
                        <button
                          type="button"
                          className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>

            </div>
          )}

        </div>

      </div>
    </main>
  );
};

export default AdminMatches;