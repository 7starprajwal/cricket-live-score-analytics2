import { Routes, Route } from "react-router-dom";

// Public pages
import Home from "../pages/Home";

import LiveMatches from "../pages/matches/LiveMatches";
import Matches from "../pages/matches/Matches";
import MatchDetails from "../pages/matches/MatchDetails";
import ScorecardPage from "../pages/matches/ScorecardPage";
import CommentaryPage from "../pages/matches/CommentaryPage";

import Players from "../pages/players/Players";
import PlayerDetails from "../pages/players/PlayerDetails";
import PlayerComparisonPage from "../pages/players/PlayerComparisonPage";

import Teams from "../pages/teams/Teams";
import TeamDetails from "../pages/teams/TeamDetails";

import Series from "../pages/series/Series";
import SeriesDetails from "../pages/series/SeriesDetails";

import Analytics from "../pages/analytics/Analytics";
import Predictions from "../pages/analytics/Predictions";

import AIAssistant from "../pages/ai/AIAssistant";

// Authentication
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import ForgotPassword from "../pages/auth/ForgotPassword";

// Logged-in user
import Profile from "../pages/profile/Profile";
import Favorites from "../pages/profile/Favorites";
import Notifications from "../pages/profile/Notifications";
import Settings from "../pages/profile/Settings";

// Admin
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminUsers from "../pages/admin/AdminUsers";
import AdminMatches from "../pages/admin/AdminMatches";
import AdminAnalytics from "../pages/admin/AdminAnalytics";

// Route guards
import ProtectedRoute from "./ProtectedRoute";
import AdminRoute from "./AdminRoute";

const AppRoutes = () => {
  return (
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
        element={<Matches />}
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
        element={<Players />}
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

    </Routes>
  );
};

export default AppRoutes;