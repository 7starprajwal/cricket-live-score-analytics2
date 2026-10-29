const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema(
  {
    teamId: {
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

    shortName: {
      type: String,
      default: "",
      trim: true,
    },

    image: {
      type: String,
      default: "",
    },

    country: {
      type: String,
      default: "",
      trim: true,
    },

    type: {
      type: String,
      enum: [
        "international",
        "domestic",
        "franchise",
        "club",
        "unknown",
      ],
      default: "unknown",
    },

    matchesPlayed: {
      type: Number,
      default: 0,
    },

    matchesWon: {
      type: Number,
      default: 0,
    },

    matchesLost: {
      type: Number,
      default: 0,
    },

    matchesTied: {
      type: Number,
      default: 0,
    },

    noResults: {
      type: Number,
      default: 0,
    },

    lastSyncedAt: {
      type: Date,
      default: null,
    },

    source: {
      type: String,
      default: "cricket_api",
    },
  },
  {
    timestamps: true,
  }
);

teamSchema.index({ name: 1 });
teamSchema.index({ country: 1 });

const Team =
  mongoose.models.Team || mongoose.model("Team", teamSchema);

module.exports = Team;
