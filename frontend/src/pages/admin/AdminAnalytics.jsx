import {
  Activity,
  BarChart3,
  Brain,
  Database,
  TrendingUp,
} from "lucide-react";

const AdminAnalytics = () => {
  return (
    <main className="min-h-[calc(100vh-160px)] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-8">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
            <BarChart3 size={28} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-950">
            Admin Analytics
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Monitor platform activity, cricket data,
            machine-learning models, and system performance.
          </p>
        </div>

        {/* Analytics Cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          {/* Activity */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Platform Activity
              </p>

              <Activity
                size={20}
                className="text-emerald-600"
              />
            </div>

            <p className="mt-4 text-2xl font-bold text-slate-950">
              Active
            </p>

            <p className="mt-1 text-xs text-slate-400">
              System monitoring
            </p>
          </div>

          {/* Cricket Data */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Cricket Data
              </p>

              <Database
                size={20}
                className="text-emerald-600"
              />
            </div>

            <p className="mt-4 text-2xl font-bold text-slate-950">
              Connected
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Historical and live data
            </p>
          </div>

          {/* ML Models */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                ML Models
              </p>

              <Brain
                size={20}
                className="text-emerald-600"
              />
            </div>

            <p className="mt-4 text-2xl font-bold text-slate-950">
              6
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Prediction models
            </p>
          </div>

          {/* Analytics */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Analytics
              </p>

              <TrendingUp
                size={20}
                className="text-emerald-600"
              />
            </div>

            <p className="mt-4 text-2xl font-bold text-slate-950">
              Ready
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Dashboard analytics
            </p>
          </div>

        </div>

        {/* Analytics Overview */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <BarChart3 size={20} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Analytics Overview
              </h2>

              <p className="text-sm text-slate-500">
                Platform analytics and performance monitoring
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">

            {/* System Status */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-800">
                  System Status
                </h3>

                <span className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Operational
                </span>
              </div>

              <div className="mt-5 space-y-4">

                <div>
                  <div className="mb-2 flex justify-between text-xs">
                    <span className="text-slate-500">
                      Backend API
                    </span>

                    <span className="font-semibold text-slate-700">
                      Connected
                    </span>
                  </div>

                  <div className="h-2 rounded-full bg-slate-200">
                    <div className="h-2 w-full rounded-full bg-emerald-500" />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-xs">
                    <span className="text-slate-500">
                      Database
                    </span>

                    <span className="font-semibold text-slate-700">
                      Connected
                    </span>
                  </div>

                  <div className="h-2 rounded-full bg-slate-200">
                    <div className="h-2 w-full rounded-full bg-emerald-500" />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-xs">
                    <span className="text-slate-500">
                      ML Service
                    </span>

                    <span className="font-semibold text-slate-700">
                      Available
                    </span>
                  </div>

                  <div className="h-2 rounded-full bg-slate-200">
                    <div className="h-2 w-full rounded-full bg-emerald-500" />
                  </div>
                </div>

              </div>
            </div>

            {/* ML Overview */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                  <Brain size={20} />
                </div>

                <div>
                  <h3 className="font-semibold text-slate-800">
                    Machine Learning
                  </h3>

                  <p className="text-xs text-slate-500">
                    Prediction services
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">

                <div className="rounded-xl bg-white p-4">
                  <p className="text-xs text-slate-500">
                    Models
                  </p>

                  <p className="mt-1 text-xl font-bold text-slate-900">
                    6
                  </p>
                </div>

                <div className="rounded-xl bg-white p-4">
                  <p className="text-xs text-slate-500">
                    Service
                  </p>

                  <p className="mt-1 text-xl font-bold text-emerald-600">
                    Online
                  </p>
                </div>

              </div>
            </div>

          </div>
        </section>

        {/* Data Analytics */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="text-lg font-bold text-slate-900">
            Data Analytics
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Cricket data infrastructure available to the platform.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            <div className="rounded-xl border border-slate-200 p-5">
              <Database
                size={20}
                className="text-emerald-600"
              />

              <p className="mt-4 text-2xl font-bold text-slate-900">
                22K+
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Historical matches
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-5">
              <Activity
                size={20}
                className="text-emerald-600"
              />

              <p className="mt-4 text-2xl font-bold text-slate-900">
                11M+
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Deliveries processed
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-5">
              <TrendingUp
                size={20}
                className="text-emerald-600"
              />

              <p className="mt-4 text-2xl font-bold text-slate-900">
                12K+
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Players analyzed
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-5">
              <Brain
                size={20}
                className="text-emerald-600"
              />

              <p className="mt-4 text-2xl font-bold text-slate-900">
                6
              </p>

              <p className="mt-1 text-xs text-slate-500">
                ML prediction models
              </p>
            </div>

          </div>
        </section>

      </div>
    </main>
  );
};

export default AdminAnalytics;