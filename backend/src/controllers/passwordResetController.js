const {
  requestPasswordReset,
  verifyPasswordResetOTP,
  resetPassword,
} = require("../services/passwordResetService");

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email is required.",
      });
    }

    const result = await requestPasswordReset(email);

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error(
      "Forgot password error:",
      error
    );

    /*
     * Do not expose whether an email exists
     * in the database.
     */
    return res.status(200).json({
      success: true,
      message:
        "If an account exists with this email, a password reset OTP has been sent.",
    });
  }
};

const verifyResetOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required.",
      });
    }

    const result =
      await verifyPasswordResetOTP(
        email,
        otp
      );

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully.",
      data: {
        resetToken: result.resetToken,
      },
    });
  } catch (error) {
    console.error(
      "Verify reset OTP error:",
      error
    );

    return res.status(400).json({
      success: false,
      message:
        error.message ||
        "Invalid or expired OTP.",
    });
  }
};

const resetPasswordController = async (
  req,
  res
) => {
  try {
    const {
      email,
      resetToken,
      newPassword,
    } = req.body;

    if (
      !email ||
      !resetToken ||
      !newPassword
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Email, reset token and new password are required.",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message:
          "New password must contain at least 6 characters.",
      });
    }

    const result = await resetPassword(
      email,
      resetToken,
      newPassword
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error(
      "Reset password error:",
      error
    );

    return res.status(400).json({
      success: false,
      message:
        error.message ||
        "Unable to reset password.",
    });
  }
};

module.exports = {
  forgotPassword,
  verifyResetOTP,
  resetPasswordController,
};