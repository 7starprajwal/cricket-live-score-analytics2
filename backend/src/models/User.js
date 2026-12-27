const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    preferences: {
      theme: {
        type: String,
        enum: ["light", "dark"],
        default: "light",
      },

      accentColor: {
        type: String,
        default: "blue",
      },

      language: {
        type: String,
        enum: ["en", "kn", "te"],
        default: "en",
      },
    },

    favorites: {
      teams: {
        type: [String],
        default: [],
      },

      players: {
        type: [String],
        default: [],
      },

      matches: {
        type: [String],
        default: [],
      },
    },

    refreshToken: {
      type: String,
      select: false,
      default: null,
    },

    // Password reset OTP
    passwordResetOTP: {
      type: String,
      select: false,
      default: null,
    },

    passwordResetOTPExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },

    passwordResetOTPAttempts: {
      type: Number,
      default: 0,
      select: false,
    },

    // Password reset token
    passwordResetToken: {
      type: String,
      select: false,
      default: null,
    },

    passwordResetTokenExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    accessVersion: { type: Number, default: 0 },

    lastLogin: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

/*
 * Hash password before saving.
 *
 * Only hash when the password is newly created
 * or has actually been changed.
 */
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(12);

    this.password = await bcrypt.hash(
      this.password,
      salt
    );

    next();
  } catch (error) {
    next(error);
  }
});

/*
 * Compare a plain-text password with the
 * stored bcrypt password.
 */
userSchema.methods.comparePassword = async function (
  candidatePassword
) {
  return bcrypt.compare(
    candidatePassword,
    this.password
  );
};

const User =
  mongoose.models.User ||
  mongoose.model("User", userSchema);

module.exports = User;