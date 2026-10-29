import {
  Activity,
  Code2,
  Mail,
} from "lucide-react";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

        <div className="grid gap-10 md:grid-cols-4">

          {/* Brand */}
          <div className="md:col-span-2">
            <Link
              to="/"
              className="flex items-center gap-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Activity size={21} />
              </div>

              <div>
                <p className="font-bold text-slate-950">
                  Cricket Analytics
                </p>

                <p className="text-[10px] font-semibold tracking-[0.18em] text-slate-400">
                  LIVE • DATA • INSIGHTS
                </p>
              </div>
            </Link>

            <p className="mt-5 max-w-md text-sm leading-6 text-slate-500">
              A data-driven cricket platform for live scores,
              historical cricket data, player statistics,
              analytics, and machine-learning-powered insights.
            </p>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Explore
            </h3>

            <div className="mt-4 space-y-3">
              <Link
                to="/live"
                className="block text-sm text-slate-500 transition hover:text-emerald-600"
              >
                Live Matches
              </Link>

              <Link
                to="/matches"
                className="block text-sm text-slate-500 transition hover:text-emerald-600"
              >
                Matches
              </Link>

              <Link
                to="/players"
                className="block text-sm text-slate-500 transition hover:text-emerald-600"
              >
                Players
              </Link>

              <Link
                to="/teams"
                className="block text-sm text-slate-500 transition hover:text-emerald-600"
              >
                Teams
              </Link>

              <Link
                to="/series"
                className="block text-sm text-slate-500 transition hover:text-emerald-600"
              >
                Series
              </Link>
            </div>
          </div>

          {/* Platform */}
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Platform
            </h3>

            <div className="mt-4 space-y-3">
              <Link
                to="/analytics"
                className="block text-sm text-slate-500 transition hover:text-emerald-600"
              >
                Analytics
              </Link>

              <Link
                to="/ai"
                className="block text-sm text-slate-500 transition hover:text-emerald-600"
              >
                AI Assistant
              </Link>

              <Link
                to="/login"
                className="block text-sm text-slate-500 transition hover:text-emerald-600"
              >
                Login
              </Link>

              <Link
                to="/register"
                className="block text-sm text-slate-500 transition hover:text-emerald-600"
              >
                Create Account
              </Link>
            </div>
          </div>

        </div>

        {/* Bottom */}
        <div className="mt-10 flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">

          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} Cricket Analytics.
            All rights reserved.
          </p>

          <div className="flex items-center gap-2">

            {/* Project */}
            <button
              type="button"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-slate-700"
              aria-label="Project code"
              title="Project code"
            >
              <Code2 size={17} />
            </button>

            {/* Email */}
            <a
              href="mailto:7starprajwal1718@gmail.com"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-slate-700"
              aria-label="Email"
              title="Email"
            >
              <Mail size={17} />
            </a>

          </div>

        </div>

      </div>
    </footer>
  );
};

export default Footer;