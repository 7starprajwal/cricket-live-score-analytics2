const nodemailer = require("nodemailer");

const createTransporter = () => {
  const requiredVariables = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASSWORD",
  ];

  const missing = requiredVariables.filter(
    (variable) => !process.env[variable]
  );

  if (missing.length > 0) {
    throw new Error(
      `Email service is not configured. Missing: ${missing.join(", ")}`
    );
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure:
      String(process.env.SMTP_SECURE).toLowerCase() ===
      "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });
};

const sendPasswordResetOTP = async (
  email,
  otp,
  expiryMinutes = 10
) => {
  const transporter = createTransporter();

  const from =
    process.env.SMTP_FROM ||
    process.env.SMTP_USER;

  await transporter.sendMail({
    from,
    to: email,
    subject: "Cricket Analytics - Password Reset OTP",

    text: `
Your Cricket Analytics password reset OTP is:

${otp}

This OTP will expire in ${expiryMinutes} minutes.

If you did not request a password reset, you can safely ignore this email.
`,

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; color: #0f172a;">
        <div style="text-align: center; margin-bottom: 25px;">
          <h1 style="margin: 0; color: #059669;">
            Cricket Analytics
          </h1>

          <p style="color: #64748b;">
            Password Reset
          </p>
        </div>

        <div style="border: 1px solid #e2e8f0; border-radius: 16px; padding: 25px; background: #ffffff;">
          <h2 style="margin-top: 0;">
            Reset your password
          </h2>

          <p style="color: #475569; line-height: 1.6;">
            Use the following OTP to continue resetting your
            Cricket Analytics password:
          </p>

          <div style="margin: 25px 0; text-align: center;">
            <span style="
              display: inline-block;
              padding: 14px 24px;
              border-radius: 10px;
              background: #ecfdf5;
              color: #047857;
              font-size: 30px;
              font-weight: 700;
              letter-spacing: 8px;
            ">
              ${otp}
            </span>
          </div>

          <p style="color: #64748b; font-size: 14px;">
            This OTP expires in
            <strong>${expiryMinutes} minutes</strong>.
          </p>

          <p style="color: #64748b; font-size: 14px;">
            If you did not request this password reset,
            you can safely ignore this email.
          </p>
        </div>

        <p style="margin-top: 25px; text-align: center; color: #94a3b8; font-size: 12px;">
          Cricket Analytics
        </p>
      </div>
    `,
  });
};

module.exports = {
  sendPasswordResetOTP,
};