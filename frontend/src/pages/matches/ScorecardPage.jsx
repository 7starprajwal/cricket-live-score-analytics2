import {
  Activity,
  ArrowLeft,
  BarChart3,
  CircleDot,
  Trophy,
  Users,
} from "lucide-react";

const ScorecardPage = () => {
  const innings = [];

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
          Back to Match
        </button>

        {/* Header */}
        <section className="mb-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <div className="mb-3 flex items-center gap-2">
                <Trophy className="h-5 w-5 text-blue-600" />

                <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                  Match Scorecard
                </span>
              </div>

              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                Scorecard
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Detailed batting, bowling and innings information.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-3">
              <CircleDot className="h-4 w-4 text-slate-500" />

              <span className="text-sm font-medium text-slate-600">
                Match data
              </span>
            </div>

          </div>
        </section>

        {/* Match summary */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="grid gap-4 md:grid-cols-2">

            <div className="rounded-2xl bg-slate-50 p-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50">
                <Users className="h-6 w-6 text-blue-600" />
              </div>

              <p className="text-sm font-medium text-slate-500">
                Team 1
              </p>

              <p className="mt-1 text-xl font-bold text-slate-900">
                Team 1
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Score will appear here
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-purple-50">
                <Users className="h-6 w-6 text-purple-600" />
              </div>

              <p className="text-sm font-medium text-slate-500">
                Team 2
              </p>

              <p className="mt-1 text-xl font-bold text-slate-900">
                Team 2
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Score will appear here
              </p>
            </div>

          </div>

        </section>

        {/* Scorecard */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5">
            <div className="flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-blue-600" />

              <div>
                <h2 className="font-bold text-slate-900">
                  Innings Scorecard
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Batting and bowling performance for each innings.
                </p>
              </div>
            </div>
          </div>

          {innings.length === 0 ? (
            <div className="flex min-h-80 flex-col items-center justify-center px-6 text-center">

              <div className="mb-5 rounded-full bg-slate-100 p-5">
                <Activity className="h-8 w-8 text-slate-400" />
              </div>

              <h3 className="text-xl font-bold text-slate-900">
                Scorecard not available
              </h3>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                Detailed scorecard information will be displayed here
                when the match data source provides the innings,
                batting and bowling records.
              </p>

            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {innings.map((inning) => (
                <div
                  key={inning.id}
                  className="p-6"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        {inning.team}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {inning.score}
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
                      {inning.overs} overs
                    </span>
                  </div>

                  {/* Batting table */}
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[650px] text-left text-sm">

                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-4 py-3 font-semibold text-slate-600">
                            Batter
                          </th>

                          <th className="px-4 py-3 text-center font-semibold text-slate-600">
                            R
                          </th>

                          <th className="px-4 py-3 text-center font-semibold text-slate-600">
                            B
                          </th>

                          <th className="px-4 py-3 text-center font-semibold text-slate-600">
                            4s
                          </th>

                          <th className="px-4 py-3 text-center font-semibold text-slate-600">
                            6s
                          </th>

                          <th className="px-4 py-3 text-center font-semibold text-slate-600">
                            SR
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {inning.batters?.map((batter) => (
                          <tr
                            key={batter.id}
                            className="border-t border-slate-100"
                          >
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {batter.name}
                            </td>

                            <td className="px-4 py-3 text-center font-semibold">
                              {batter.runs}
                            </td>

                            <td className="px-4 py-3 text-center text-slate-600">
                              {batter.balls}
                            </td>

                            <td className="px-4 py-3 text-center text-slate-600">
                              {batter.fours}
                            </td>

                            <td className="px-4 py-3 text-center text-slate-600">
                              {batter.sixes}
                            </td>

                            <td className="px-4 py-3 text-center text-slate-600">
                              {batter.strikeRate}
                            </td>
                          </tr>
                        ))}
                      </tbody>

                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}

        </section>

      </div>
    </main>
  );
};

export default ScorecardPage;