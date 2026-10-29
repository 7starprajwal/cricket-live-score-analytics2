const mongoose = require("mongoose");

const seriesSchema = new mongoose.Schema(
  {
    seriesId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    startDate: {
      type: String,
      default: "",
    },

    endDate: {
      type: String,
      default: "",
    },

    odi: {
      type: Number,
      default: 0,
    },

    t20: {
      type: Number,
      default: 0,
    },

    test: {
      type: Number,
      default: 0,
    },

    squads: {
      type: Number,
      default: 0,
    },

    matches: {
      type: Number,
      default: 0,
    },

    lastSyncedAt: {
      type: Date,
      default: Date.now,
    },

    source: {
      type: String,
      default: "cricketdata",
    },
  },
  {
    timestamps: true,
  }
);

seriesSchema.index({
  startDate: -1,
});

seriesSchema.index({
  name: 1,
});

module.exports = mongoose.model(
  "Series",
  seriesSchema
);