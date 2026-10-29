import {
  Bell,
  CheckCircle2,
  Globe2,
  Lock,
  Moon,
  Palette,
  Save,
  Shield,
  Sun,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import {
  updatePreferences,
} from "../../services/authService";
import { useAuth } from "../../context/AuthContext";

const Settings = () => {
  const { user } = useAuth();

  const [theme, setTheme] = useState(
    user?.preferences?.theme || "light"
  );

  const [accentColor, setAccentColor] = useState(
    user?.preferences?.accentColor || "blue"
  );

  const [language, setLanguage] = useState(
    user?.preferences?.language || "en"
  );

  const [emailNotifications, setEmailNotifications] =
    useState(true);

  const [matchNotifications, setMatchNotifications] =
    useState(true);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const accentColors = [
    {
      name: "blue",
      label: "Blue",
      className: "bg-blue-600",
    },
    {
      name: "green",
      label: "Green",
      className: "bg-green-600",
    },
    {
      name: "purple",
      label: "Purple",
      className: "bg-purple-600",
    },
    {
      name: "orange",
      label: "Orange",
      className: "bg-orange-500",
    },
    {
      name: "red",
      label: "Red",
      className: "bg-red-600",
    },
  ];

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setError("");

    try {
      await updatePreferences({
        theme,
        accentColor,
        language,
      });

      setSaved(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save your preferences."
      );
    } finally {
      setSaving(false);
    }
  };

  const Toggle = ({
    enabled,
    onChange,
    label,
  }) => (
    <button
      type="button"
      onClick={() => onChange(!enabled)}
      aria-label={`Toggle ${label}`}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        enabled
          ? "bg-blue-600"
          : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
          enabled ? "left-6" : "left-1"
        }`}
      />
    </button>
  );

  return (
    <main className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-8">

          <div className="mb-2 flex items-center gap-2">
            <Palette className="h-6 w-6 text-blue-600" />

            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Account Preferences
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Settings
          </h1>

          <p className="mt-2 text-slate-500">
            Customize your cricket analytics experience.
          </p>

        </div>

        {/* Settings */}
        <div className="space-y-6">

          {/* Appearance */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-6 py-5">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-purple-50 p-3">
                  <Palette className="h-5 w-5 text-purple-600" />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Appearance
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Customize how the application looks.
                  </p>
                </div>

              </div>

            </div>

            <div className="space-y-7 p-6">

              {/* Theme */}
              <div>

                <label className="mb-3 block text-sm font-bold text-slate-700">
                  Theme
                </label>

                <div className="grid gap-4 sm:grid-cols-2">

                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    className={`rounded-2xl border p-5 text-left transition ${
                      theme === "light"
                        ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                        : "border-slate-200 hover:border-blue-300"
                    }`}
                  >

                    <div className="flex items-center gap-4">

                      <div className="rounded-xl bg-white p-3 shadow-sm">
                        <Sun className="h-5 w-5 text-orange-500" />
                      </div>

                      <div>
                        <p className="font-bold text-slate-900">
                          Light
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Bright and clean interface
                        </p>
                      </div>

                    </div>

                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    className={`rounded-2xl border p-5 text-left transition ${
                      theme === "dark"
                        ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                        : "border-slate-200 hover:border-blue-300"
                    }`}
                  >

                    <div className="flex items-center gap-4">

                      <div className="rounded-xl bg-slate-900 p-3">
                        <Moon className="h-5 w-5 text-blue-300" />
                      </div>

                      <div>
                        <p className="font-bold text-slate-900">
                          Dark
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Comfortable low-light interface
                        </p>
                      </div>

                    </div>

                  </button>

                </div>

              </div>

              {/* Accent Color */}
              <div>

                <label className="mb-3 block text-sm font-bold text-slate-700">
                  Accent Color
                </label>

                <div className="flex flex-wrap gap-3">

                  {accentColors.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() =>
                        setAccentColor(color.name)
                      }
                      className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                        accentColor === color.name
                          ? "border-slate-900 bg-slate-50"
                          : "border-slate-200 bg-white hover:border-slate-400"
                      }`}
                    >

                      <span
                        className={`h-4 w-4 rounded-full ${color.className}`}
                      />

                      {color.label}

                      {accentColor === color.name && (
                        <CheckCircle2 className="h-4 w-4 text-slate-700" />
                      )}

                    </button>
                  ))}

                </div>

              </div>

            </div>

          </section>

          {/* Language */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-6 py-5">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-blue-50 p-3">
                  <Globe2 className="h-5 w-5 text-blue-600" />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Language
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Select your preferred application language.
                  </p>
                </div>

              </div>

            </div>

            <div className="p-6">

              <select
                value={language}
                onChange={(event) =>
                  setLanguage(event.target.value)
                }
                className="w-full max-w-md rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              >
                <option value="en">
                  English
                </option>

                <option value="kn">
                  ಕನ್ನಡ
                </option>

                <option value="te">
                  తెలుగు
                </option>
              </select>

            </div>

          </section>

          {/* Notifications */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-6 py-5">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-green-50 p-3">
                  <Bell className="h-5 w-5 text-green-600" />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Notifications
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Control how you receive cricket updates.
                  </p>
                </div>

              </div>

            </div>

            <div className="divide-y divide-slate-100">

              <div className="flex items-center justify-between gap-5 p-6">

                <div className="flex items-start gap-4">

                  <div className="rounded-xl bg-slate-100 p-3">
                    <Bell className="h-5 w-5 text-slate-600" />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      Email Notifications
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Receive important cricket updates through email.
                    </p>
                  </div>

                </div>

                <Toggle
                  enabled={emailNotifications}
                  onChange={setEmailNotifications}
                  label="email notifications"
                />

              </div>

              <div className="flex items-center justify-between gap-5 p-6">

                <div className="flex items-start gap-4">

                  <div className="rounded-xl bg-slate-100 p-3">
                    <Bell className="h-5 w-5 text-slate-600" />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      Live Match Notifications
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Receive important events from matches you follow.
                    </p>
                  </div>

                </div>

                <Toggle
                  enabled={matchNotifications}
                  onChange={setMatchNotifications}
                  label="live match notifications"
                />

              </div>

            </div>

          </section>

          {/* Privacy & Security */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-6 py-5">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-green-50 p-3">
                  <Shield className="h-5 w-5 text-green-600" />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Privacy & Security
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Manage your account security.
                  </p>
                </div>

              </div>

            </div>

            <div className="space-y-4 p-6">

              <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-4">

                <div className="flex items-center gap-3">

                  <Lock className="h-5 w-5 text-slate-500" />

                  <div>
                    <p className="font-semibold text-slate-900">
                      Password
                    </p>

                    <p className="text-xs text-slate-500">
                      Keep your account password secure.
                    </p>
                  </div>

                </div>

                <a
                  href="/forgot-password"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-blue-600 transition hover:border-blue-300"
                >
                  Reset
                </a>

              </div>

              <div className="flex items-center gap-3 rounded-xl border border-green-100 bg-green-50 p-4">

                <Shield className="h-5 w-5 text-green-600" />

                <div>
                  <p className="font-semibold text-green-800">
                    Account Protected
                  </p>

                  <p className="mt-1 text-xs text-green-700">
                    Authentication and password protection are enabled.
                  </p>
                </div>

              </div>

            </div>

          </section>

          {/* Save */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                {error}
              </div>
            )}

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

              <div>

                {saved ? (
                  <div className="flex items-center gap-2 text-sm font-semibold text-green-600">
                    <CheckCircle2 className="h-5 w-5" />
                    Preferences saved successfully.
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    Save your changes to update your account preferences.
                  </p>
                )}

              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save className="h-4 w-4" />

                {saving
                  ? "Saving..."
                  : "Save Preferences"}
              </button>

            </div>

          </section>

          {/* Account note */}
          <section className="rounded-2xl border border-blue-100 bg-blue-50 p-5">

            <div className="flex items-start gap-3">

              <UserRound className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />

              <div>

                <h3 className="font-bold text-blue-900">
                  Personalization is available after login
                </h3>

                <p className="mt-1 text-sm leading-6 text-blue-800">
                  Guest users always receive the default light theme.
                  Registered users can customize theme, accent color,
                  language and notification preferences.
                </p>

              </div>

            </div>

          </section>

        </div>

      </div>
    </main>
  );
};

export default Settings;