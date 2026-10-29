const crypto = require("crypto");

const User = require("../models/User");
const {
  sendPasswordResetOTP,
} = require("./emailService");

const OTP_EXPIRY_MINUTES = 10;
const RESET_TOKEN_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

const hashValue = (value) => {
  return crypto
    .createHash("sha256")
    .update(value)
    .digest("hex");
};

const generateOTP = () => {
  return crypto
    .randomInt(100000, 1000000)
    .toString();
};

/*
 * Step 1:
 * Generate and send OTP.
 */
const requestPasswordReset = async (email) => {
  const normalizedEmail = email
    .trim()
    .toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select(
    "+passwordResetOTP " +
      "+passwordResetOTPExpiresAt " +
      "+passwordResetOTPAttempts"
  );

  /*
   * Do not reveal whether the email exists.
   */
  if (!user) {
    return {
      message:
        "If an account exists with this email, a password reset OTP has been sent.",
    };
  }

  const otp = generateOTP();

  user.passwordResetOTP = hashValue(otp);

  user.passwordResetOTPExpiresAt =
    new Date(
      Date.now() +
        OTP_EXPIRY_MINUTES * 60 * 1000
    );

  user.passwordResetOTPAttempts = 0;

  /*
   * Remove any previous reset token.
   */
  user.passwordResetToken = null;
  user.passwordResetTokenExpiresAt = null;

  await user.save({
    validateBeforeSave: false,
  });

  await sendPasswordResetOTP(
    normalizedEmail,
    otp,
    OTP_EXPIRY_MINUTES
  );

  return {
    message:
      "If an account exists with this email, a password reset OTP has been sent.",
  };
};

/*
 * Step 2:
 * Verify OTP and create a temporary reset token.
 */
const verifyPasswordResetOTP = async (
  email,
  otp
) => {
  const normalizedEmail = email
    .trim()
    .toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select(
    "+passwordResetOTP " +
      "+passwordResetOTPExpiresAt " +
      "+passwordResetOTPAttempts"
  );

  if (!user) {
    throw new Error(
      "Invalid or expired OTP."
    );
  }

  if (
    !user.passwordResetOTP ||
    !user.passwordResetOTPExpiresAt
  ) {
    throw new Error(
      "Invalid or expired OTP."
    );
  }

  if (
    user.passwordResetOTPExpiresAt.getTime() <
    Date.now()
  ) {
    throw new Error("OTP has expired.");
  }

  if (
    user.passwordResetOTPAttempts >=
    MAX_OTP_ATTEMPTS
  ) {
    throw new Error(
      "Too many incorrect OTP attempts. Please request a new OTP."
    );
  }

  const hashedOTP = hashValue(
    String(otp).trim()
  );

  if (hashedOTP !== user.passwordResetOTP) {
    user.passwordResetOTPAttempts += 1;

    await user.save({
      validateBeforeSave: false,
    });

    throw new Error("Invalid OTP.");
  }

  /*
   * OTP verified successfully.
   *
   * Generate a temporary token that will be
   * required to actually change the password.
   */
  const resetToken = crypto
    .randomBytes(32)
    .toString("hex");

  user.passwordResetToken =
    hashValue(resetToken);

  user.passwordResetTokenExpiresAt =
    new Date(
      Date.now() +
        RESET_TOKEN_EXPIRY_MINUTES *
          60 *
          1000
    );

  /*
   * OTP can no longer be reused.
   */
  user.passwordResetOTP = null;
  user.passwordResetOTPExpiresAt = null;
  user.passwordResetOTPAttempts = 0;

  await user.save({
    validateBeforeSave: false,
  });

  return {
    resetToken,
  };
};

/*
 * Step 3:
 * Change password after successful OTP verification.
 */
const resetPassword = async (
  email,
  resetToken,
  newPassword
) => {
  const normalizedEmail = email
    .trim()
    .toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select(
    "+password " +
      "+passwordResetToken " +
      "+passwordResetTokenExpiresAt"
  );

  if (!user) {
    throw new Error(
      "Invalid password reset request."
    );
  }

  if (
    !user.passwordResetToken ||
    !user.passwordResetTokenExpiresAt
  ) {
    throw new Error(
      "Invalid password reset request."
    );
  }

  if (
    user.passwordResetTokenExpiresAt.getTime() <
    Date.now()
  ) {
    throw new Error(
      "Password reset request has expired."
    );
  }

  const hashedToken = hashValue(
    resetToken
  );

  if (
    hashedToken !== user.passwordResetToken
  ) {
    throw new Error(
      "Invalid password reset request."
    );
  }

  /*
   * IMPORTANT:
   *
   * Compare the new password with the
   * CURRENT password before replacing it.
   */
  const samePassword =
    await user.comparePassword(
      newPassword
    );

  if (samePassword) {
    throw new Error(
      "New password must be different from your previous password."
    );
  }

  /*
   * Setting user.password and calling save()
   * triggers the User model's bcrypt hashing
   * middleware.
   */
  user.password = newPassword;

  /*
   * Clear reset credentials immediately.
   */
  user.passwordResetToken = null;
  user.passwordResetTokenExpiresAt = null;
  user.passwordResetOTP = null;
  user.passwordResetOTPExpiresAt = null;
  user.passwordResetOTPAttempts = 0;

  /*
   * Invalidate the existing refresh token so
   * existing sessions must authenticate again.
   */
  user.refreshToken = null;

  await user.save();

  return {
    message:
      "Password reset successful. You can now log in with your new password.",
  };
};

module.exports = {
  requestPasswordReset,
  verifyPasswordResetOTP,
  resetPassword,
};