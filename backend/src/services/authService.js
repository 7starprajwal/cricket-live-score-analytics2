const User = require("../models/User");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require("../utils/jwt");

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    preferences: user.preferences,
    favorites: user.favorites,
    isActive: user.isActive,
    lastLogin: user.lastLogin,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function createTokens(user) {
  const payload = {
    userId: user._id.toString(),
    accessVersion: user.accessVersion ?? 0,
    role: user.role,
  };

  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
}

async function registerUser({ name, email, password }) {
  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw new Error(
      "An account with this email already exists"
    );
  }

  /*
   * Do NOT hash the password here.
   *
   * User.js has a pre-save hook that automatically
   * hashes the password before it is stored.
   */
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
  });

  const tokens = createTokens(user);

  user.refreshToken = tokens.refreshToken;

  await user.save();

  return {
    user: sanitizeUser(user),
    ...tokens,
  };
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();

  /*
   * Password is select:false in User.js,
   * so explicitly include it.
   */
  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+password +refreshToken");

  if (!user) {
    throw new Error("Invalid email or password");
  }

  if (!user.isActive) {
    throw new Error(
      "Your account has been disabled"
    );
  }

  /*
   * Use the comparePassword method from User.js.
   */
  const passwordMatches =
    await user.comparePassword(password);

  if (!passwordMatches) {
    throw new Error("Invalid email or password");
  }

  const tokens = createTokens(user);

  user.refreshToken = tokens.refreshToken;
  user.lastLogin = new Date();

  await user.save();

  return {
    user: sanitizeUser(user),
    ...tokens,
  };
}

async function refreshAccessToken(refreshToken) {
  if (!refreshToken) {
    throw new Error("Refresh token is required");
  }

  const decoded = verifyRefreshToken(refreshToken);

  const user = await User.findById(
    decoded.userId
  ).select("+refreshToken");

  if (!user || !user.isActive) {
    throw new Error(
      "User not found or inactive"
    );
  }

  if ((decoded.accessVersion ?? 0) !== (user.accessVersion ?? 0) || user.refreshToken !== refreshToken) {
    throw new Error("Invalid refresh token");
  }

  const tokens = createTokens(user);

  user.refreshToken = tokens.refreshToken;

  await user.save();

  return {
    user: sanitizeUser(user),
    ...tokens,
  };
}

async function logoutUser(refreshToken) {
  if (!refreshToken) {
    return;
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);

    const user = await User.findById(
      decoded.userId
    ).select("+refreshToken");

    if (user) {
      user.refreshToken = undefined;

      await user.save();
    }
  } catch (error) {
    /*
     * Logout should still succeed if the
     * refresh token is expired.
     */
  }
}

async function getCurrentUser(userId) {
  const user = await User.findById(userId);

  if (!user || !user.isActive) {
    throw new Error("User not found");
  }

  return sanitizeUser(user);
}

async function updatePreferences(
  userId,
  preferences
) {
  const user = await User.findById(userId);

  if (!user || !user.isActive) {
    throw new Error("User not found");
  }

  if (preferences.name !== undefined) {
    const name = typeof preferences.name === "string" ? preferences.name.trim() : "";
    if (name.length < 2 || name.length > 80) {
      throw new Error("Enter a name with 2 to 80 characters.");
    }
    user.name = name;
  }

  if (preferences.theme !== undefined) {
    if (
      !["light", "dark"].includes(
        preferences.theme
      )
    ) {
      throw new Error("Invalid theme");
    }

    user.preferences.theme =
      preferences.theme;
  }

  if (preferences.accentColor !== undefined) {
    user.preferences.accentColor =
      preferences.accentColor;
  }

  if (preferences.language !== undefined) {
    if (
      !["en", "kn", "te"].includes(
        preferences.language
      )
    ) {
      throw new Error("Invalid language");
    }

    user.preferences.language =
      preferences.language;
  }

  await user.save();

  return sanitizeUser(user);
}

module.exports = {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  getCurrentUser,
  updatePreferences,
};