import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";

import {
  requestPasswordReset,
  verifyResetOTP,
  resetPassword,
} from "../../services/authService";

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const clearMessages = () => {
    setError("");
    setMessage("");
  };

  /*
   * STEP 1
   * Request OTP
   */
  const handleRequestOTP = async (event) => {
    event.preventDefault();

    clearMessages();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        normalizedEmail
      )
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const response =
        await requestPasswordReset(
          normalizedEmail
        );

      setEmail(normalizedEmail);

      setMessage(
        response.message ||
          "A password reset OTP has been sent to your email."
      );

      setStep(2);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send the OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /*
   * STEP 2
   * Verify OTP
   */
  const handleVerifyOTP = async (event) => {
    event.preventDefault();

    clearMessages();

    const cleanOTP = otp.trim();

    if (!cleanOTP) {
      setError("Please enter the OTP.");
      return;
    }

    if (!/^\d{6}$/.test(cleanOTP)) {
      setError("OTP must contain exactly 6 digits.");
      return;
    }

    try {
      setLoading(true);

      const response =
        await verifyResetOTP(
          email,
          cleanOTP
        );

      const token =
        response.data?.resetToken;

      if (!token) {
        throw new Error(
          "Reset token was not received."
        );
      }

      setResetToken(token);

      setMessage(
        response.message ||
          "OTP verified successfully."
      );

      setStep(3);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Invalid or expired OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  /*
   * STEP 3
   * Reset password
   */
  const handleResetPassword = async (
    event
  ) => {
    event.preventDefault();

    clearMessages();

    if (newPassword.length < 6) {
      setError(
        "Password must contain at least 6 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(
        "Passwords do not match."
      );
      return;
    }

    try {
      setLoading(true);

      const response =
        await resetPassword(
          email,
          resetToken,
          newPassword
        );

      setMessage(
        response.message ||
          "Password reset successful."
      );

      setStep(4);

      setNewPassword("");
      setConfirmPassword("");
      setOtp("");
      setResetToken("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to reset your password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /*
   * Resend OTP
   */
  const handleResendOTP = async () => {
    clearMessages();

    try {
      setLoading(true);

      const response =
        await requestPasswordReset(
          email
        );

      setMessage(
        response.message ||
          "A new OTP has been sent to your email."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to resend OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  const stepTitles = {
    1: "Forgot your password?",
    2: "Verify your OTP",
    3: "Create a new password",
    4: "Password reset successful",
  };

  const stepDescriptions = {
    1: "Enter your registered email and we'll send you a 6-digit OTP.",
    2: "Enter the 6-digit OTP sent to your email address.",
    3: "Choose a new password for your Cricket Analytics account.",
    4: "Your password has been changed successfully.",
  };

  return (
    <div className="min-h-[calc(100vh-160px)] bg-white px-4 py-10 text-slate-900 sm:py-16">
      <div className="mx-auto w-full max-w-md">
        {/* Back to Login */}
        <Link
          to="/login"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-900"
        >
          <ArrowLeft size={17} />
          Back to Login
        </Link>

        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg">
            {step === 1 && (
              <Mail size={28} />
            )}

            {step === 2 && (
              <ShieldCheck size={28} />
            )}

            {step === 3 && (
              <LockKeyhole size={28} />
            )}

            {step === 4 && (
              <CheckCircle2 size={28} />
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {stepTitles[step]}
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {stepDescriptions[step]}
          </p>
        </div>

        {/* Progress */}
        {step < 4 && (
          <div className="mb-8 flex items-center justify-center gap-2">
            {[1, 2, 3].map(
              (item) => (
                <div
                  key={item}
                  className={`h-2 rounded-full transition-all ${
                    item <= step
                      ? "w-12 bg-slate-900"
                      : "w-8 bg-slate-200"
                  }`}
                />
              )
            )}
          </div>
        )}

        {/* Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 sm:p-8">
          {/* Error */}
          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Success message */}
          {message && (
            <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-5 text-emerald-700">
              {message}
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <form
              onSubmit={handleRequestOTP}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Email address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(
                        event.target.value
                      )
                    }
                    placeholder="Enter your registered email"
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    <Mail size={18} />
                    Send OTP
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <form
              onSubmit={handleVerifyOTP}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="otp"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  6-digit OTP
                </label>

                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(event) => {
                    const value =
                      event.target.value.replace(
                        /\D/g,
                        ""
                      );

                    setOtp(value);
                  }}
                  placeholder="Enter 6-digit OTP"
                  autoComplete="one-time-code"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-xl font-semibold tracking-[0.4em] outline-none transition placeholder:text-sm placeholder:tracking-normal placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                />
              </div>

              <button
                type="submit"
                disabled={
                  loading || otp.length !== 6
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                    Verifying...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    Verify OTP
                  </>
                )}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={loading}
                  className="text-sm font-semibold text-slate-700 underline underline-offset-4 transition hover:text-slate-950 disabled:opacity-50"
                >
                  Resend OTP
                </button>
              </div>
            </form>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <form
              onSubmit={handleResetPassword}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="newPassword"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  New password
                </label>

                <div className="relative">
                  <KeyRound
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(event) =>
                      setNewPassword(
                        event.target.value
                      )
                    }
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  Minimum 6 characters. Your new
                  password must be different from
                  your previous password.
                </p>
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Confirm new password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(
                        event.target.value
                      )
                    }
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                    Resetting Password...
                  </>
                ) : (
                  <>
                    <LockKeyhole size={18} />
                    Reset Password
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 size={30} />
              </div>

              <h2 className="text-lg font-bold text-slate-900">
                Password changed successfully
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Your password has been updated.
                You can now log in using your new
                password.
              </p>

              <button
                type="button"
                onClick={() =>
                  navigate("/login")
                }
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Continue to Login
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-sm text-slate-500">
          Remember your password?{" "}
          <Link
            to="/login"
            className="font-semibold text-slate-900 hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}