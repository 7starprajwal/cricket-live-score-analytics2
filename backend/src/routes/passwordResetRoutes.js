const express = require("express");

const {
  forgotPassword,
  verifyResetOTP,
  resetPasswordController,
} = require("../controllers/passwordResetController");

const router = express.Router();

/*
 * Request password reset OTP
 */
router.post(
  "/forgot-password",
  forgotPassword
);

/*
 * Verify the OTP sent to email
 */
router.post(
  "/verify-reset-otp",
  verifyResetOTP
);

/*
 * Set the new password
 */
router.post(
  "/reset-password",
  resetPasswordController
);

module.exports = router;