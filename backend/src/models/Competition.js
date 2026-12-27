const mongoose = require("mongoose");

const {
  COMPETITION_COLLECTION,
} = require("../config/competitionCollections");


const competitionSchema = new mongoose.Schema(
  {
    competitionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },

    name: {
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

    teamType: {
      type: String,
      default: "",
      index: true,
      trim: true,
    },

    matchCount: {
      type: Number,
      default: 0,
    },

    matches: {
      type: [
        {
          matchId: {
            type: String,
            default: "",
          },

          matchNumber: {
            type: Number,
            default: null,
          },

          date: {
            type: String,
            default: "",
          },

          venue: {
            type: String,
            default: "",
          },

          teams: {
            type: [String],
            default: [],
          },
        },
      ],
      default: [],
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

competitionSchema.index({
  name: 1,
});





competitionSchema.index({
  name: 1,
  season: 1,
});

const Competition =
  mongoose.models.Competition ||
  mongoose.model(
    "Competition",
    competitionSchema,
    COMPETITION_COLLECTION
  );

module.exports = Competition;
