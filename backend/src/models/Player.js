const mongoose = require("mongoose");

const playerSchema = new mongoose.Schema(
  {
    playerId: {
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

    role: {
      type: String,
      default: "",
    },

    battingStyle: {
      type: String,
      default: "",
    },

    bowlingStyle: {
      type: String,
      default: "",
    },
country: {
  type: String,
  default: "",
},

    playerImage: {
      type: String,
      default: "",
    },

    dateOfBirth: {
      type: String,
      default: "",
    },

    placeOfBirth: {
      type: String,
      default: "",
    },

    batting: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    bowling: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    info: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    teams: {
      type: [
        {
          id: {
            type: String,
            default: "",
          },

          name: {
            type: String,
            default: "",
          },

          shortName: {
            type: String,
            default: "",
          },

          image: {
            type: String,
            default: "",
          },
        },
      ],
      default: [],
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

playerSchema.index({
  name: 1,
});

playerSchema.index({
  country: 1,
});

playerSchema.index({
  role: 1,
});

module.exports = mongoose.model(
  "Player",
  playerSchema
);