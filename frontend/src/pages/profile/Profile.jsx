import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Globe2,
  LogOut,
  Mail,
  Palette,
  ShieldCheck,
  Star,
  User,
  UserCircle2,
} from "lucide-react";
import { updatePreferences } from "../../services/authService";
import { setStoredUser, getAccessToken } from "../../utils/storage";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

const Profile = () => {
  const { user, logout, setUser } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [language, setLanguage] = useState(
    user?.preferences?.language || "en"
  );
  const [theme, setTheme] = useState(
    user?.preferences?.theme || "light"
  );
  const [accentColor, setAccentColor] = useState(
    user?.preferences?.accentColor || "blue"
  );

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const displayName = user?.name || "Cricket User";

  const initials = displayName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const [problem, setProblem] = useState("");
  const handleSave = async () => {
    const token = getAccessToken();
    setProblem("");
    setSaving(true);
    setSaved(false);

    try {
      const response = await updatePreferences({ name: name.trim(), theme, accentColor, language });
      if (!token || getAccessToken() !== token) return;
      const account = response?.data?.user;
      if (!response?.success || !account || account.name !== name.trim()) {
        throw new Error("Could not confirm your changes. Check the backend.");
      }
      setStoredUser(account);
      setUser(account);
      setName(account.name);
      setSaved(true);
    } catch (error) {
      setProblem(error.response?.data?.message || error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <main onChange={() => { setSaved(false); setProblem(""); }} className="min-h-[calc(100vh-160px)] bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-8">

          <div className="mb-2 flex items-center gap-2">
            <UserCircle2 className="h-6 w-6 text-emerald-700" />

            <span className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
              Account
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            My Profile
          </h1>

          <p className="mt-2 text-slate-500">
            Manage your cricket analytics account and personal preferences.
          </p>

        </div>

        <div className="grid gap-6 lg:grid-cols-3">

          {/* Profile Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="flex flex-col items-center text-center">

              {/* Profile Image */}
              <div className="relative">

                <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-emerald-500 to-teal-800 text-3xl font-bold text-white ring-4 ring-blue-50">
                  {initials}
                </div>

              </div>

              <h2 className="mt-5 text-xl font-bold text-slate-900">
                {displayName}
              </h2>

              <p className="mt-1 break-all text-sm text-slate-500">
                {user?.email || "No email available"}
              </p>

              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-bold capitalize text-green-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {user?.role || "user"}
              </span>

            </div>

            {/* Account summary */}
            <div className="mt-8 space-y-4 border-t border-slate-100 pt-6">

              <div className="flex items-center justify-between">

                <div className="flex items-center gap-3">
                  <Star className="h-4 w-4 text-amber-500" />

                  <span className="text-sm text-slate-500">
                    Favorite Teams
                  </span>
                </div>

                <span className="font-bold text-slate-900">
                  {user?.favorites?.teams?.length || 0}
                </span>

              </div>

              <div className="flex items-center justify-between">

                <div className="flex items-center gap-3">
                  <User className="h-4 w-4 text-blue-500" />

                  <span className="text-sm text-slate-500">
                    Favorite Players
                  </span>
                </div>

                <span className="font-bold text-slate-900">
                  {user?.favorites?.players?.length || 0}
                </span>

              </div>

              <div className="flex items-center justify-between">

                <div className="flex items-center gap-3">
                  <Star className="h-4 w-4 text-purple-500" />

                  <span className="text-sm text-slate-500">
                    Saved Matches
                  </span>
                </div>

                <span className="font-bold text-slate-900">
                  {user?.favorites?.matches?.length || 0}
                </span>

              </div>

            </div>

            {user?.role === "admin" && <Link className="mt-5 block rounded-xl bg-slate-900 p-3 text-center font-semibold text-white" to="/admin">Open admin dashboard</Link>}
            {/* Logout */}
            <Link className="my-3 block text-center font-semibold text-emerald-700" to="/profile/favorites">My favorites</Link>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>

          </section>

          {/* Profile Settings */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">

            <div className="mb-7">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-blue-50 p-3">
                  <User className="h-5 w-5 text-emerald-700" />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Profile Information
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Update your account information.
                  </p>
                </div>

              </div>

            </div>

            <div className="grid gap-5 sm:grid-cols-2">

              {/* Name */}
              <div className="sm:col-span-2">

                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Full Name
                </label>

                <div className="relative">

                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                  <input
                    type="text"
                    disabled={saving} maxLength={80} value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white"
                  />

                </div>

              </div>

              {/* Email */}
              <div className="sm:col-span-2">

                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Email Address
                </label>

                <div className="relative">

                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                  <input
                    type="email"
                    value={user?.email || ""}
                    disabled
                    className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 py-3 pl-10 pr-4 text-sm text-slate-500 outline-none"
                  />

                </div>

                <p className="mt-2 text-xs text-slate-400">
                  Email address cannot be changed from this page.
                </p>

              </div>

            </div>

            {/* Preferences */}
            <div className="mt-9 border-t border-slate-100 pt-7">

              <div className="mb-6 flex items-center gap-3">

                <div className="rounded-xl bg-purple-50 p-3">
                  <Palette className="h-5 w-5 text-purple-600" />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Personalization
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Customize your cricket analytics experience.
                  </p>
                </div>

              </div>

              <div className="grid gap-5 sm:grid-cols-2">

                {/* Theme */}
                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Theme
                  </label>

                  <select disabled={saving}
                    value={theme}
                    onChange={(event) =>
                      setTheme(event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
                  >
                    <option value="light">
                      Light
                    </option>

                    <option value="dark">
                      Dark
                    </option>
                  </select>

                </div>

                {/* Language */}
                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Language
                  </label>

                  <div className="relative">

                    <Globe2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <select disabled={saving}
                      value={language}
                      onChange={(event) =>
                        setLanguage(event.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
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

                </div>

              </div>

              {/* Accent Colors */}
              <div className="mt-6">

                <label className="mb-3 block text-sm font-semibold text-slate-700">
                  Accent Color
                </label>

                <div className="flex flex-wrap gap-3">

                  {[
                    {
                      name: "blue",
                      className: "bg-blue-600",
                    },
                    {
                      name: "green",
                      className: "bg-green-600",
                    },
                    {
                      name: "purple",
                      className: "bg-purple-600",
                    },
                    {
                      name: "orange",
                      className: "bg-orange-500",
                    },
                    {
                      name: "red",
                      className: "bg-red-600",
                    },
                  ].map((color) => (
                    <button
                      key={color.name} aria-label={color.name} aria-pressed={accentColor === color.name} disabled={saving}
                      type="button"
                      onClick={() =>
                        (setSaved(false), setAccentColor(color.name))
                      }
                      className={`flex h-10 w-10 items-center justify-center rounded-full ${color.className} ring-offset-2 transition ${
                        accentColor === color.name
                          ? "ring-2 ring-slate-900"
                          : ""
                      }`}
                      title={`${color.name} accent`}
                    >
                      {accentColor === color.name && (
                        <CheckCircle2 className="h-5 w-5 text-white" />
                      )}
                    </button>
                  ))}

                </div>

              </div>

            </div>

            {/* Security */}
            <div className="mt-9 rounded-2xl border border-slate-200 bg-slate-50 p-5">

              <div className="flex items-start gap-3">

                <div className="rounded-xl bg-white p-3 shadow-sm">
                  <ShieldCheck className="h-5 w-5 text-green-600" />
                </div>

                <div>

                  <h3 className="font-bold text-slate-900">
                    Account Security
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Your account is protected using authenticated
                    sessions and secure password hashing.
                  </p>

                  <a
                    href="/forgot-password"
                    className="mt-3 inline-block text-sm font-semibold text-emerald-700 hover:text-blue-700"
                  >
                    Change or reset password
                  </a>

                </div>

              </div>

            </div>

            {/* Save */}
            <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-end">

              {problem && <p role="alert" className="text-sm text-red-700">{problem}</p>}
              {saved && (
                <span className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-green-600">
                  <CheckCircle2 className="h-4 w-4" />
                  Changes saved
                </span>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : "Save Changes"}
              </button>

            </div>

          </section>

        </div>

      </div>
    </main>
  );
};

export default Profile;