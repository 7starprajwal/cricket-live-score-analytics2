const mongoose = require("mongoose");

const teamInfoSchema = new mongoose.Schema(
  {
    id: { type: String, default: "" },
    name: { type: String, default: "" },
    shortName: { type: String, default: "" },
    image: { type: String, default: "" },
  },
  { _id: false }
);

const scoreSchema = new mongoose.Schema(
  {
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    overs: { type: String, default: "" },
    innings: { type: String, default: "" },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    matchId: {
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

    matchType: {
      type: String,
      enum: ["test", "odi", "t20", "unknown"],
      default: "unknown",
      index: true,
    },

    status: { type: String, default: "" },
    venue: { type: String, default: "" },
    date: { type: String, default: "" },

    // The real start instant (UTC). Shown in IST by the frontend.
    dateTimeGMT: { type: Date, default: null },

    // 2 = dateTimeGMT was parsed as UTC (correct). Rows without this
    // field were saved by older code that read the provider's GMT value
    // as server-local time; they are corrected once.
    timeModel: { type: Number },

    teams: { type: [String], default: [] },
    teamInfo: { type: [teamInfoSchema], default: [] },
    score: { type: [scoreSchema], default: [] },

    seriesId: { type: String, default: "" },

    // Parsed from the provider's match name (no extra API call needed).
    seriesName: { type: String, default: "" },

    // Deliberately no default: a missing category means "not classified
    // yet", which the backfill detects and fills in.
    category: {
      type: String,
      enum: ["international", "other"],
      index: true,
    },

    categoryReason: { type: String, default: "" },

    categoryConfidence: {
      type: String,
      enum: ["high", "medium", "low"],
    },

    fantasyEnabled: { type: Boolean, default: false },
    bbbEnabled: { type: Boolean, default: false },
    hasSquad: { type: Boolean, default: false },

    matchStarted: { type: Boolean, default: false, index: true },
    matchEnded: { type: Boolean, default: false, index: true },

    lastSyncedAt: { type: Date, default: Date.now },

    source: { type: String, default: "cricketdata" },
  },
  {
    timestamps: true,
  }
);

/*
 * Useful indexes for the match center.
 */

matchSchema.index({ matchStarted: 1, matchEnded: 1 });
matchSchema.index({ seriesId: 1 });
matchSchema.index({ dateTimeGMT: -1 });

module.exports = mongoose.model("Match", matchSchema);