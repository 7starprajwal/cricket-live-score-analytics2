const mongoose = require("mongoose");

const {
  COMPETITION_STATISTICS_COLLECTION,
} = require("../config/competitionCollections");


const statisticsSchema = new mongoose.Schema(
  {
    matches: { type: Number, default: 0 },
    innings: { type: Number, default: 0 },

    runs: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    highestScore: { type: Number, default: 0 },
    average: { type: Number, default: null, min: 0 },
    strikeRate: { type: Number, default: null, min: 0 },

    hundreds: { type: Number, default: 0 },
    fifties: { type: Number, default: 0 },
    fours: { type: Number, default: 0 },
    sixes: { type: Number, default: 0 },

    wickets: { type: Number, default: 0 },
    runsConceded: { type: Number, default: 0 },
    ballsBowled: { type: Number, default: 0 },
    bowlingAverage: { type: Number, default: null, min: 0 },
    economy: { type: Number, default: null, min: 0 },
    bowlingStrikeRate: { type: Number, default: null, min: 0 },

    fiveWickets: { type: Number, default: 0 },
    tenWickets: { type: Number, default: 0 },

    catches: { type: Number, default: 0 },
    stumpings: { type: Number, default: 0 },
  },
  { _id: false }
);


// ============================================================
// BATTING SPECIFIC STATISTICS
// ============================================================

const battingStatisticsSchema = statisticsSchema.clone();

battingStatisticsSchema.add({

  outs: {

    type: Number,

    default: null,

    min: 0,

    validate: {

      validator: function (value) {

        return value == null || Number.isInteger(value);

      },

      message: "Batting outs must be a non-negative integer"

    }

  }

});

const competitionStatisticsSchema = new mongoose.Schema(
  {
    playerId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },

    playerName: {
      type: String,
      required: true,
      trim: true,
    },

    competitionId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },

    competitionName: {
      type: String,
      required: true,
      trim: true,
    },

    season: {
      type: String,
      default: "",
      index: true,
      trim: true,
    },

    format: {
      type: String,
      enum: ["test", "odi", "t20", "mdm", "unknown"],
      default: "unknown",
      index: true,
    },

    team: {
      id: { type: String, default: "" },
      name: { type: String, default: "" },
      shortName: { type: String, default: "" },
    },

    batting: {
      type: battingStatisticsSchema,
      default: () => ({}),
    },

    bowling: {
      type: statisticsSchema,
      default: () => ({}),
    },

    fielding: {
      catches: { type: Number, default: 0 },
      stumpings: { type: Number, default: 0 },
    },

    source: {
      type: String,
      default: "cricsheet",
    },

    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

competitionStatisticsSchema.index(
  { playerId: 1, competitionId: 1, season: 1 },
  { unique: true }
);

competitionStatisticsSchema.index({
  competitionId: 1,
  season: 1,
  "batting.runs": -1,
});

competitionStatisticsSchema.index({
  competitionId: 1,
  season: 1,
  "bowling.wickets": -1,
});

competitionStatisticsSchema.index({
  competitionId: 1,
  "batting.runs": -1,
});

competitionStatisticsSchema.index({
  competitionId: 1,
  "bowling.wickets": -1,
});

const CompetitionStatistics =
  mongoose.models.CompetitionStatistics ||
  mongoose.model(
    "CompetitionStatistics",
    competitionStatisticsSchema,
    COMPETITION_STATISTICS_COLLECTION
  );

module.exports = CompetitionStatistics;
