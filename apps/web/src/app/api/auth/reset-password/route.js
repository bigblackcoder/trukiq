import sql from "@/app/api/utils/sql";
import bcrypt from "bcryptjs";

export async function POST(request) {
  try {
    const { token, email, password } = await request.json();

    if (!token || !email || !password) {
      return Response.json(
        { success: false, error: "Token, email, and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return Response.json(
        { success: false, error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    // Verify token
    const tokenResult = await sql`
      SELECT identifier, token, expires 
      FROM auth_verification_token 
      WHERE identifier = ${email} AND token = ${token}
    `;

    if (!tokenResult || tokenResult.length === 0) {
      return Response.json(
        { success: false, error: "Invalid or expired reset token" },
        { status: 400 }
      );
    }

    const tokenData = tokenResult[0];

    // Check if token is expired
    const expires = new Date(tokenData.expires);
    if (expires < new Date()) {
      // Delete expired token
      await sql`
        DELETE FROM auth_verification_token 
        WHERE identifier = ${email} AND token = ${token}
      `;
      return Response.json(
        { success: false, error: "Reset token has expired. Please request a new one." },
        { status: 400 }
      );
    }

    // Get user
    const userResult = await sql`
      SELECT id FROM auth_users WHERE email = ${email}
    `;

    if (!userResult || userResult.length === 0) {
      return Response.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    const user = userResult[0];

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update password in auth_accounts
    await sql`
      UPDATE auth_accounts
      SET password = ${hashedPassword}
      WHERE "userId" = ${user.id} AND provider = 'credentials'
    `;

    // Delete used token
    await sql`
      DELETE FROM auth_verification_token 
      WHERE identifier = ${email} AND token = ${token}
    `;

    return Response.json({
      success: true,
      message: "Password has been reset successfully",
    });
  } catch (error) {
    console.error("Password reset error:", error);
    return Response.json(
      { success: false, error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

