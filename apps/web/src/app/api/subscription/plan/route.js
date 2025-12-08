/**
 * Subscription Plan API
 * 
 * GET /api/subscription/plan - Get user's current subscription plan
 * PUT /api/subscription/plan - Update user's subscription plan (for webhooks)
 */

import sql from "@/app/api/utils/sql";

const DEFAULT_PLAN = "free";

export async function GET(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Get user's plan from database
    // First, get the internal user ID from auth_user_id
    const userRecord = await sql`
      SELECT id, subscription_plan
      FROM users
      WHERE auth_user_id = ${userId}
    `;

    if (userRecord.length === 0) {
      // User doesn't exist yet, return default
      return Response.json({
        success: true,
        plan: DEFAULT_PLAN,
      });
    }

    const plan = userRecord[0].subscription_plan || DEFAULT_PLAN;

    return Response.json({
      success: true,
      plan,
    });

  } catch (error) {
    console.error("Get subscription plan error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const body = await request.json();
    const { plan } = body;

    // Validate plan
    const validPlans = ["free", "pro", "fleet"];
    if (!validPlans.includes(plan)) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid plan" } },
        { status: 400 }
      );
    }

    // Update user's plan
    await sql`
      UPDATE users
      SET subscription_plan = ${plan}, updated_at = NOW()
      WHERE auth_user_id = ${userId}
    `;

    return Response.json({
      success: true,
      plan,
    });

  } catch (error) {
    console.error("Update subscription plan error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

