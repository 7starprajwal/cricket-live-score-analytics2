import api from "./api";

export const registerUser = async (userData) => {
  const response = await api.post(
    "/auth/register",
    userData
  );

  return response.data;
};

export const loginUser = async (credentials) => {
  const response = await api.post(
    "/auth/login",
    credentials
  );

  return response.data;
};

export const logoutUser = async () => {
  const response = await api.post(
    "/auth/logout"
  );

  return response.data;
};

export const refreshAccessToken = async () => {
  const response = await api.post(
    "/auth/refresh"
  );

  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get(
    "/auth/me"
  );

  return response.data;
};

export const updatePreferences = async (
  preferences
) => {
  const response = await api.patch(
    "/auth/preferences",
    preferences
  );

  return response.data;
};

/*
 * Password Reset
 */

/*
 * Step 1:
 * Request password reset OTP
 */
export const requestPasswordReset = async (
  email
) => {
  const response = await api.post(
    "/auth/forgot-password",
    {
      email,
    }
  );

  return response.data;
};

/*
 * Step 2:
 * Verify OTP and receive reset token
 */
export const verifyResetOTP = async (
  email,
  otp
) => {
  const response = await api.post(
    "/auth/verify-reset-otp",
    {
      email,
      otp,
    }
  );

  return response.data;
};

/*
 * Step 3:
 * Reset password using reset token
 */
export const resetPassword = async (
  email,
  resetToken,
  newPassword
) => {
  const response = await api.post(
    "/auth/reset-password",
    {
      email,
      resetToken,
      newPassword,
    }
  );

  return response.data;
};

export default {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  getCurrentUser,
  updatePreferences,
  requestPasswordReset,
  verifyResetOTP,
  resetPassword,
};