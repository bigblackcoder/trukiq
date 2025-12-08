import sql from "@/app/api/utils/sql";
import { sendEmail } from "@/app/api/utils/send-email";
import crypto from "crypto";

export async function POST(request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return Response.json(
        { success: false, error: "Email is required" },
        { status: 400 }
      );
    }

    // Check if user exists
    const userResult = await sql`
      SELECT id, email FROM auth_users WHERE email = ${email}
    `;

    // Always return success to prevent email enumeration
    if (!userResult || userResult.length === 0) {
      return Response.json({
        success: true,
        message: "If an account exists with this email, a password reset link has been sent.",
      });
    }

    const user = userResult[0];

    // Generate reset token
    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date();
    expires.setHours(expires.getHours() + 1); // Token expires in 1 hour

    // Store token in verification_token table
    await sql`
      INSERT INTO auth_verification_token (identifier, token, expires)
      VALUES (${email}, ${token}, ${expires.toISOString()})
      ON CONFLICT (identifier, token) DO UPDATE
      SET expires = ${expires.toISOString()}
    `;

    // Generate reset URL
    const baseUrl = process.env.AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "https://trukiq.com";
    const resetUrl = `${baseUrl}/account/reset-password?token=${token}&email=${encodeURIComponent(email)}`;

    // Send email
    const emailSubject = "Reset Your TrukIQ Password";
    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reset Your Password</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <img src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/" alt="TrukIQ Logo" style="width: 120px; height: 120px;">
          </div>
          <h1 style="color: #2563EB; font-size: 24px; margin-bottom: 20px;">Reset Your Password</h1>
          <p style="margin-bottom: 20px;">You requested to reset your password for your TrukIQ account.</p>
          <p style="margin-bottom: 30px;">Click the button below to reset your password. This link will expire in 1 hour.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="display: inline-block; background-color: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600;">Reset Password</a>
          </div>
          <p style="margin-top: 30px; font-size: 14px; color: #666;">If you didn't request this password reset, you can safely ignore this email. Your password will not be changed.</p>
          <p style="margin-top: 20px; font-size: 12px; color: #999;">If the button doesn't work, copy and paste this link into your browser:<br><a href="${resetUrl}" style="color: #2563EB; word-break: break-all;">${resetUrl}</a></p>
        </body>
      </html>
    `;
    const emailText = `
Reset Your TrukIQ Password

You requested to reset your password for your TrukIQ account.

Click the link below to reset your password. This link will expire in 1 hour.

${resetUrl}

If you didn't request this password reset, you can safely ignore this email. Your password will not be changed.
    `;

    try {
      await sendEmail({
        to: email,
        from: process.env.RESEND_FROM_EMAIL || "noreply@trukiq.com",
        subject: emailSubject,
        html: emailHtml,
        text: emailText,
      });
    } catch (emailError) {
      console.error("Failed to send password reset email:", emailError);
      // Still return success to prevent email enumeration
      return Response.json({
        success: true,
        message: "If an account exists with this email, a password reset link has been sent.",
      });
    }

    return Response.json({
      success: true,
      message: "If an account exists with this email, a password reset link has been sent.",
    });
  } catch (error) {
    console.error("Password reset request error:", error);
    return Response.json(
      { success: false, error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

