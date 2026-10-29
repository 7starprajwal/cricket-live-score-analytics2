import {
  Activity,
  BarChart3,
  Bell,
  Home,
  Menu,
  Search,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { useAuth } from "../../context/AuthContext";

const navigation = [
  {
    label: "Home",
    path: "/",
    icon: Home,
  },
  {
    label: "Live",
    path: "/live",
    icon: Activity,
  },
  {
    label: "Matches",
    path: "/matches",
    icon: Trophy,
  },
  {
    label: "Players",
    path: "/players",
    icon: Users,
  },
  {
    label: "Analytics",
    path: "/analytics",
    icon: BarChart3,
  },
];

const Navbar = () => {
  const location = useLocation();

  const {
    mobileMenuOpen,
    toggleMobileMenu,
    closeMobileMenu,
    openSearch,
  } = useApp();

  const { user, isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleMobileMenu}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? (
              <X size={22} />
            ) : (
              <Menu size={22} />
            )}
          </button>

          <Link
            to="/"
            onClick={closeMobileMenu}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Activity size={22} />
            </div>

            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-950 sm:text-lg">
                Cricket Analytics
              </h1>

              <p className="hidden text-[10px] font-semibold tracking-[0.18em] text-slate-400 sm:block">
                LIVE • DATA • INSIGHTS
              </p>
            </div>
          </Link>
        </div>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navigation.map(({ label, path, icon: Icon }) => {
            const active =
              path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(path);

            return (
              <Link
                key={path}
                to={path}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon size={17} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1 sm:gap-2">

          <button
            type="button"
            onClick={openSearch}
            className="rounded-lg p-2.5 text-slate-600 hover:bg-slate-100"
            aria-label="Search"
          >
            <Search size={20} />
          </button>

          {isAuthenticated && (
            <Link
              to="/profile/notifications"
              className="hidden rounded-lg p-2.5 text-slate-600 hover:bg-slate-100 sm:block"
              aria-label="Notifications"
            >
              <Bell size={20} />
            </Link>
          )}

          {isAuthenticated ? (
            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 transition hover:bg-slate-50"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <span className="hidden max-w-24 truncate text-sm font-semibold text-slate-700 sm:block">
                {user?.name || "Profile"}
              </span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              Login
            </Link>
          )}
        </div>
      </div>

      {/* Mobile navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <nav className="mx-auto max-w-7xl space-y-1">
            {navigation.map(({ label, path, icon: Icon }) => {
              const active =
                path === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(path);

              return (
                <Link
                  key={path}
                  to={path}
                  onClick={closeMobileMenu}
                  className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium ${
                    active
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon size={18} />
                  {label}
                </Link>
              );
            })}

            {!isAuthenticated && (
              <Link
                to="/login"
                onClick={closeMobileMenu}
                className="mt-2 flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
              >
                Login
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Navbar;