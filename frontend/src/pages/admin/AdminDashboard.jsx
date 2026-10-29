import {
  Activity,
  BarChart3,
  Brain,
  CalendarDays,
  Database,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";

const AdminDashboard = () => {
  const stats = [
    {
      title: "Total Users",
      value: "0",
      icon: Users,
      description: "Registered users",
    },
    {
      title: "Matches",
      value: "0",
      icon: Trophy,
      description: "Matches in database",
    },
    {
      title: "ML Predictions",
      value: "0",
      icon: Brain,
      description: "Predictions generated",
    },
    {
      title: "System Activity",
      value: "Active",
      icon: Activity,
      description: "Backend services",
    },
  ];

  const quickActions = [
    {
      title: "Manage Users",
      description: "View and manage registered users",
      icon: Users,
      path: "/admin/users",
    },
    {
      title: "Manage Matches",
      description: "Manage cricket match data",
      icon: CalendarDays,
      path: "/admin/matches",
    },
    {
      title: "Analytics",
      description: "View platform analytics",
      icon: BarChart3,
      path: "/admin/analytics",
    },
  ];

  return (
    <main className="min-h-[calc(100vh-160px)] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-blue-600" />

                <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                  Administration
                </span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Admin Dashboard
              </h1>

              <p className="mt-2 text-slate-500">
                Manage the Cricket Analytics platform.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />

              <span className="text-sm font-medium text-green-700">
                System Online
              </span>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <section className="mb-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500">
                        {stat.title}
                      </p>

                      <p className="mt-2 text-3xl font-bold text-slate-900">
                        {stat.value}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {stat.description}
                      </p>
                    </div>

                    <div className="rounded-xl bg-blue-50 p-3">
                      <Icon className="h-5 w-5 text-blue-600" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Actions */}
        <section className="mb-8">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-slate-900">
              Quick Actions
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Access the main administration modules.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <a
                  key={action.title}
                  href={action.path}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50">
                    <Icon className="h-5 w-5 text-blue-600" />
                  </div>

                  <h3 className="font-semibold text-slate-900">
                    {action.title}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {action.description}
                  </p>

                  <div className="mt-4 text-sm font-semibold text-blue-600">
                    Open →
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        {/* Platform Overview */}
        <section className="grid gap-6 lg:grid-cols-2">

          {/* Database */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-purple-50 p-3">
                <Database className="h-5 w-5 text-purple-600" />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Cricket Database
                </h2>

                <p className="text-sm text-slate-500">
                  Data platform status
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm text-slate-600">
                  Live matches
                </span>

                <span className="font-semibold text-slate-900">
                  Available
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm text-slate-600">
                  Historical data
                </span>

                <span className="font-semibold text-slate-900">
                  Available
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">
                  Database
                </span>

                <span className="flex items-center gap-2 font-semibold text-green-600">
                  <span className="h-2 w-2 rounded-full bg-green-500" />
                  Connected
                </span>
              </div>
            </div>
          </div>

          {/* ML System */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-3">
                <Brain className="h-5 w-5 text-indigo-600" />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Machine Learning
                </h2>

                <p className="text-sm text-slate-500">
                  Prediction service status
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm text-slate-600">
                  Prediction API
                </span>

                <span className="flex items-center gap-2 font-semibold text-green-600">
                  <span className="h-2 w-2 rounded-full bg-green-500" />
                  Online
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm text-slate-600">
                  Models
                </span>

                <span className="font-semibold text-slate-900">
                  6
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">
                  Prediction status
                </span>

                <span className="font-semibold text-blue-600">
                  Ready
                </span>
              </div>
            </div>
          </div>

        </section>

        {/* Footer information */}
        <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <ShieldCheck className="h-6 w-6 shrink-0 text-blue-600" />

            <div>
              <p className="font-semibold text-blue-900">
                Administrator Access
              </p>

              <p className="text-sm text-blue-700">
                This dashboard is available only to authenticated
                administrator accounts.
              </p>
            </div>
          </div>
        </div>

      </div>
    </main>
  );
};

export default AdminDashboard;