import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    // Import auth dynamically to avoid compilation issues
    const { auth } = await import("@/auth");
    const session = await auth(request);

    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const authUserId = session.user.id;
    const { companyName } = await request.json();

    if (!companyName || !companyName.trim()) {
      return Response.json(
        { error: "Company name is required" },
        { status: 400 },
      );
    }

    // Update or create user record with company information
    let userRecord = await sql`
      SELECT id FROM users WHERE auth_user_id = ${authUserId}
    `;

    if (userRecord.length === 0) {
      // Create new user record
      userRecord = await sql`
        INSERT INTO users (auth_user_id, email, company_name, created_at)
        VALUES (${authUserId}, ${session.user.email}, ${companyName.trim()}, NOW())
        RETURNING id, email, company_name
      `;
    } else {
      // Update existing user record
      userRecord = await sql`
        UPDATE users SET company_name = ${companyName.trim()}
        WHERE auth_user_id = ${authUserId}
        RETURNING id, email, company_name
      `;
    }

    const user = userRecord[0];

    return Response.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        companyName: user.company_name,
      },
    });
  } catch (error) {
    console.error("Onboarding error:", error);
    return Response.json(
      { error: "Failed to complete onboarding" },
      { status: 500 },
    );
  }
}
