import { lazy, Suspense } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";

// Public pages
import Home from "../pages/Home";

const LiveMatches = lazy(() => import("../pages/matches/LiveMatches"));
const Matches = lazy(() => import("../pages/matches/Matches"));
const MatchDetails = lazy(() => import("../pages/matches/MatchDetails"));
const ScorecardPage = lazy(() => import("../pages/matches/ScorecardPage"));
const CommentaryPage = lazy(() => import("../pages/matches/CommentaryPage"));

const Players = lazy(() => import("../pages/players/Players"));
const PlayerDetails = lazy(() => import("../pages/players/PlayerDetails"));
const PlayerComparisonPage = lazy(() => import("../pages/players/PlayerComparisonPage"));

const Teams = lazy(() => import("../pages/teams/Teams"));
const TeamDetails = lazy(() => import("../pages/teams/TeamDetails"));

const Series = lazy(() => import("../pages/series/Series"));
const SeriesDetails = lazy(() => import("../pages/series/SeriesDetails"));

const Analytics = lazy(() => import("../pages/analytics/Analytics"));
const Predictions = lazy(() => import("../pages/analytics/Predictions"));

const AIAssistant = lazy(() => import("../pages/ai/AIAssistant"));

// Authentication
const Login = lazy(() => import("../pages/auth/Login"));
const Register = lazy(() => import("../pages/auth/Register"));
const ForgotPassword = lazy(() => import("../pages/auth/ForgotPassword"));

// Logged-in user
const Profile = lazy(() => import("../pages/profile/Profile"));
const Favorites = lazy(() => import("../pages/profile/Favorites"));
const Notifications = lazy(() => import("../pages/profile/Notifications"));
const Settings = lazy(() => import("../pages/profile/Settings"));

// Admin
const AdminDashboard = lazy(() => import("../pages/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("../pages/admin/AdminUsers"));
const AdminMatches = lazy(() => import("../pages/admin/AdminMatches"));
const AdminAnalytics = lazy(() => import("../pages/admin/AdminAnalytics"));

// Route guards
import ProtectedRoute from "./ProtectedRoute";
import AdminRoute from "./AdminRoute";

const AppRoutes = () => {
  const location = useLocation();
  return (
    <Suspense fallback={<main role="status" className="mx-auto min-h-80 max-w-6xl p-8 text-slate-600">Loading page…</main>}>
    <Routes>

      {/* =====================================================
          PUBLIC ROUTES
      ===================================================== */}

      <Route
        path="/"
        element={<Home />}
      />

      {/* Matches */}
      <Route
        path="/live"
        element={<LiveMatches />}
      />

      <Route
        path="/matches"
        element={<Matches key={location.key} />}
      />

      <Route
        path="/matches/:matchId"
        element={<MatchDetails />}
      />

      <Route
        path="/matches/:matchId/scorecard"
        element={<ScorecardPage />}
      />

      <Route
        path="/matches/:matchId/commentary"
        element={<CommentaryPage />}
      />

      {/* Players */}
      <Route
        path="/players"
        element={<Players key={location.key} />}
      />

      <Route
        path="/players/compare"
        element={<PlayerComparisonPage />}
      />

      <Route
        path="/players/:playerId"
        element={<PlayerDetails />}
      />

      {/* Teams */}
      <Route
        path="/teams"
        element={<Teams />}
      />

      <Route
        path="/teams/:teamId"
        element={<TeamDetails />}
      />

      {/* Series */}
      <Route
        path="/series"
        element={<Series />}
      />

      <Route
        path="/series/:seriesId"
        element={<SeriesDetails />}
      />

      {/* Analytics */}
      <Route
        path="/analytics"
        element={<Analytics />}
      />

      <Route
        path="/analytics/predictions"
        element={<Predictions />}
      />

      {/* AI */}
      <Route
        path="/ai"
        element={<AIAssistant />}
      />

      {/* =====================================================
          AUTHENTICATION ROUTES
      ===================================================== */}

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/register"
        element={<Register />}
      />

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      {/* =====================================================
          PROTECTED USER ROUTES
      ===================================================== */}

      <Route element={<ProtectedRoute />}>

        <Route
          path="/profile"
          element={<Profile />}
        />

        <Route
          path="/profile/favorites"
          element={<Favorites />}
        />

        <Route
          path="/profile/notifications"
          element={<Notifications />}
        />

        <Route
          path="/profile/settings"
          element={<Settings />}
        />

      </Route>

      {/* =====================================================
          ADMIN ROUTES
      ===================================================== */}

      <Route element={<AdminRoute />}>

        <Route
          path="/admin"
          element={<AdminDashboard />}
        />

        <Route
          path="/admin/users"
          element={<AdminUsers />}
        />

        <Route
          path="/admin/matches"
          element={<AdminMatches />}
        />

        <Route
          path="/admin/analytics"
          element={<AdminAnalytics />}
        />

      </Route>

      <Route path="*" element={
        <main className="mx-auto max-w-4xl px-5 py-24 text-center">
          <h1 className="mb-6 text-3xl font-bold">Page not found</h1>
          <Link className="font-semibold text-emerald-700 underline" to="/">Return to match centre</Link>
        </main>
      } />
    </Routes>
    </Suspense>
  );
};

export default AppRoutes;