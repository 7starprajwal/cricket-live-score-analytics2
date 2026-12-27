const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");

const cricketRoutes = require("./routes/cricketRoutes");
const mlRoutes = require("./routes/mlRoutes");
const authRoutes = require("./routes/authRoutes");
const passwordResetRoutes = require("./routes/passwordResetRoutes");
const userRoutes = require("./routes/userRoutes");
const playerStatisticsRoutes = require("./routes/playerStatisticsRoutes");
const teamRoutes = require("./routes/teamRoutes");
const seriesRoutes = require("./routes/seriesRoutes");
const competitionStatisticsRoutes = require("./routes/competitionStatisticsRoutes");
const competitionRoutes = require("./routes/competitionRoutes");
const historicalRoutes = require("./routes/historicalRoutes");
const historicalScorecardRoutes = require("./routes/historicalScorecardRoutes");
const historicalBallRoutes = require("./routes/historicalBallRoutes");
const livePredictionRoutes = require("./routes/livePredictionRoutes");
const assistantRoutes = require("./routes/assistantRoutes");

const app = express();

/*
 * CORS
 */
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

/*
 * Security headers
 */
app.use(helmet());

/*
 * API rate limiting
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

/*
 * Body parsers
 */
app.use(
  express.json({
    limit: "2mb",
  })
);

app.use(
  express.urlencoded({
    extended: true,
  })
);

app.use(cookieParser());

/*
 * Request logging
 */
app.use(morgan("dev"));

/*
 * Health check
 */
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Cricket Analytics Backend is running",
    timestamp: new Date().toISOString(),
  });
});

/*
 * Authentication
 */
app.use("/api/auth", authRoutes);

/*
 * Password reset
 */
app.use("/api/auth", passwordResetRoutes);

/*
 * User
 */
app.use("/api/user", userRoutes);
app.use("/api/admin", require("./routes/adminRoutes"));

/*
 * Player statistics
 *
 * Primary endpoints:
 * /api/players/statistics/players/top
 * /api/players/statistics/players/compare
 * /api/players/statistics/players/:playerId
 *
 * Keep /api/stats for backward compatibility.
 */
app.use("/api/players/statistics", playerStatisticsRoutes);
app.use("/api/stats", playerStatisticsRoutes);

/*
 * Competition statistics
 */
app.use("/api/competition-stats", competitionStatisticsRoutes);

/*
 * Cricket
 */
app.use("/api/cricket", cricketRoutes);

/*
 * Live predictions and machine learning
 */
app.use("/api/ml", livePredictionRoutes);
app.use("/api/ml", mlRoutes);

/*
 * AI assistant
 */
app.use("/api/ai", assistantRoutes);

/*
 * Teams
 */
app.use("/api/teams", teamRoutes);

/*
 * Series
 */
app.use("/api/series", seriesRoutes);

/*
 * Competitions
 */
app.use("/api/competitions", competitionRoutes);

/*
 * Historical cricket data
 */
app.use("/api/cricket/historical", historicalRoutes);
app.use("/api/cricket/historical", historicalScorecardRoutes);
app.use("/api/cricket/historical", historicalBallRoutes);

/*
 * Root API
 */
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Cricket Analytics Platform API",
    version: "1.0.0",
  });
});

/*
 * 404 handler
 */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.originalUrl,
  });
});

/*
 * Global error handler
 */
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || 500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message,
  });
});

module.exports = app;