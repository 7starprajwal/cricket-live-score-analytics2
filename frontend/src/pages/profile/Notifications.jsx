import {
  Bell,
  Check,
  CheckCheck,
  Clock3,
  Info,
  Settings2,
  Trophy,
  User,
  X,
} from "lucide-react";
import { useState } from "react";

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);

  const [settings, setSettings] = useState({
    matchStart: true,
    matchResult: true,
    wickets: true,
    milestones: true,
    favoritePlayers: true,
    favoriteTeams: true,
    aiUpdates: false,
  });

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const toggleSetting = (key) => {
    setSettings((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const markAllRead = () => {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        read: true,
      }))
    );
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const getNotificationIcon = (type) => {
    if (type === "match") {
      return Trophy;
    }

    if (type === "player") {
      return User;
    }

    if (type === "success") {
      return Check;
    }

    return Info;
  };

  const notificationSettings = [
    {
      key: "matchStart",
      title: "Match Start",
      description:
        "Get notified when a followed match begins.",
    },
    {
      key: "matchResult",
      title: "Match Results",
      description:
        "Receive results when followed matches are completed.",
    },
    {
      key: "wickets",
      title: "Wicket Alerts",
      description:
        "Receive important wicket notifications during live matches.",
    },
    {
      key: "milestones",
      title: "Player Milestones",
      description:
        "Get alerts for centuries, fifties and major bowling milestones.",
    },
    {
      key: "favoritePlayers",
      title: "Favorite Player Updates",
      description:
        "Receive updates related to your favorite players.",
    },
    {
      key: "favoriteTeams",
      title: "Favorite Team Updates",
      description:
        "Receive important updates from your favorite teams.",
    },
    {
      key: "aiUpdates",
      title: "AI Insights",
      description:
        "Receive important AI-generated cricket insights.",
    },
  ];

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-8">

          <div className="mb-2 flex items-center gap-2">
            <Bell className="h-6 w-6 text-blue-600" />

            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Alerts & Updates
            </span>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Notifications
              </h1>

              <p className="mt-2 text-slate-500">
                Stay updated with matches, players and cricket events.
              </p>
            </div>

            {unreadCount > 0 && (
              <div className="inline-flex w-fit items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600">
                <Bell className="h-4 w-4" />
                {unreadCount} unread
              </div>
            )}

          </div>

        </div>

        <div className="grid gap-6 lg:grid-cols-3">

          {/* Notification List */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">

            <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-blue-50 p-3">
                  <Bell className="h-5 w-5 text-blue-600" />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Your Notifications
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Recent alerts and updates
                  </p>
                </div>

              </div>

              <div className="flex gap-2">

                <button
                  type="button"
                  onClick={markAllRead}
                  disabled={notifications.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CheckCheck className="h-4 w-4" />
                  Mark all read
                </button>

                <button
                  type="button"
                  onClick={clearNotifications}
                  disabled={notifications.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-300 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <X className="h-4 w-4" />
                  Clear
                </button>

              </div>

            </div>

            {notifications.length === 0 ? (
              <div className="flex min-h-96 flex-col items-center justify-center px-6 text-center">

                <div className="mb-5 rounded-full bg-slate-100 p-5">
                  <Bell className="h-9 w-9 text-slate-300" />
                </div>

                <h3 className="text-xl font-bold text-slate-900">
                  No notifications yet
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Match alerts, player milestones and important cricket
                  updates will appear here.
                </p>

              </div>
            ) : (
              <div className="divide-y divide-slate-100">

                {notifications.map((notification) => {
                  const Icon = getNotificationIcon(
                    notification.type
                  );

                  return (
                    <div
                      key={notification.id}
                      className={`flex gap-4 p-5 transition hover:bg-slate-50 ${
                        !notification.read
                          ? "bg-blue-50/40"
                          : ""
                      }`}
                    >

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                        <Icon className="h-5 w-5 text-blue-600" />
                      </div>

                      <div className="min-w-0 flex-1">

                        <div className="flex items-start justify-between gap-3">

                          <div>
                            <h3 className="font-bold text-slate-900">
                              {notification.title}
                            </h3>

                            <p className="mt-1 text-sm leading-6 text-slate-500">
                              {notification.message}
                            </p>
                          </div>

                          {!notification.read && (
                            <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600" />
                          )}

                        </div>

                        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">

                          <Clock3 className="h-3.5 w-3.5" />

                          {notification.time}

                        </div>

                      </div>

                    </div>
                  );
                })}

              </div>
            )}

          </section>

          {/* Notification Settings */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-6 py-5">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-purple-50 p-3">
                  <Settings2 className="h-5 w-5 text-purple-600" />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Notification Settings
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Choose what you want to receive.
                  </p>
                </div>

              </div>

            </div>

            <div className="divide-y divide-slate-100">

              {notificationSettings.map((item) => (
                <div
                  key={item.key}
                  className="flex items-start justify-between gap-4 px-6 py-5"
                >

                  <div className="min-w-0">

                    <h3 className="text-sm font-bold text-slate-900">
                      {item.title}
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {item.description}
                    </p>

                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      toggleSetting(item.key)
                    }
                    aria-label={`Toggle ${item.title}`}
                    className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition ${
                      settings[item.key]
                        ? "bg-blue-600"
                        : "bg-slate-300"
                    }`}
                  >

                    <span
                      className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
                        settings[item.key]
                          ? "left-6"
                          : "left-1"
                      }`}
                    />

                  </button>

                </div>
              ))}

            </div>

          </section>

        </div>

        {/* Notification Information */}
        <section className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-5">

          <div className="flex items-start gap-3">

            <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />

            <div>

              <h3 className="font-bold text-blue-900">
                Real-Time Cricket Alerts
              </h3>

              <p className="mt-1 text-sm leading-6 text-blue-800">
                Notification preferences will be connected to the
                backend notification service. Future alerts can include
                live match events, wickets, milestones, match results,
                favorite-player updates and AI insights.
              </p>

            </div>

          </div>

        </section>

      </div>
    </main>
  );
};

export default Notifications;