
const mongoose = require("mongoose");

const formatStatsSchema = new mongoose.Schema(
  {
    matches: { type: Number, default: 0 },
    innings: { type: Number, default: 0 },

    runs: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    highestScore: { type: Number, default: 0 },
    average: { type: Number, default: 0 },
    strikeRate: { type: Number, default: 0 },

    hundreds: { type: Number, default: 0 },
    fifties: { type: Number, default: 0 },
    fours: { type: Number, default: 0 },
    sixes: { type: Number, default: 0 },

    wickets: { type: Number, default: 0 },
    runsConceded: { type: Number, default: 0 },
    ballsBowled: { type: Number, default: 0 },
    bowlingAverage: { type: Number, default: 0 },
    economy: { type: Number, default: 0 },
    bowlingStrikeRate: { type: Number, default: 0 },

    fiveWickets: { type: Number, default: 0 },
    tenWickets: { type: Number, default: 0 },

    catches: { type: Number, default: 0 },
    stumpings: { type: Number, default: 0 },
  },
  { _id: false }
);

const playerStatisticsSchema = new mongoose.Schema(
  {
    playerId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },

    playerName: {
      type: String,
      required: true,
      trim: true,
    },

    // Player profile metadata
    country: {
      type: String,
      default: "",
      trim: true,
    },

    role: {
      type: String,
      default: "",
      trim: true,
    },

    battingStyle: {
      type: String,
      default: "",
      trim: true,
    },

    bowlingStyle: {
      type: String,
      default: "",
      trim: true,
    },

    playerImage: {
      type: String,
      default: "",
      trim: true,
    },

    dateOfBirth: {
      type: String,
      default: "",
      trim: true,
    },

    placeOfBirth: {
      type: String,
      default: "",
      trim: true,
    },

    formats: {
      test: {
        type: formatStatsSchema,
        default: () => ({}),
      },

      odi: {
        type: formatStatsSchema,
        default: () => ({}),
      },

      t20: {
        type: formatStatsSchema,
        default: () => ({}),
      },
    },

    career: {
      type: formatStatsSchema,
      default: () => ({}),
    },

    recentForm: {
      matches: { type: Number, default: 0 },
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      average: { type: Number, default: 0 },
      strikeRate: { type: Number, default: 0 },
      formScore: { type: Number, default: 0 },
    },

    lastUpdated: {
      type: Date,
      default: null,
    },

    source: {
      type: String,
      default: "cricsheet",
    },
  },
  {
    timestamps: true,
  }
);

playerStatisticsSchema.index({ playerName: 1 });
playerStatisticsSchema.index({ country: 1 });
playerStatisticsSchema.index({ "recentForm.formScore": -1 });

const PlayerStatistics =
  mongoose.models.PlayerStatistics ||
  mongoose.model("PlayerStatistics", playerStatisticsSchema);

module.exports = PlayerStatistics;
