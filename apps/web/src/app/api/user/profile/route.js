/**
 * User Profile API
 * 
 * GET /api/user/profile - Get user profile including role
 * PUT /api/user/profile - Update user profile including role
 */

import sql from "@/app/api/utils/sql";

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

    // Get user profile from database and auth_users for name
    const userRecord = await sql`
      SELECT
        u.id,
        u.email,
        u.company_name,
        u.operation_type,
        u.fleet_size,
        u.home_base_city,
        u.home_base_state,
        au.name as auth_name
      FROM users u
      LEFT JOIN auth_users au ON au.id = u.auth_user_id
      WHERE u.auth_user_id = ${userId}
    `;

    if (userRecord.length === 0) {
      // Get name from auth_users if available
      const authUser = await sql`
        SELECT name FROM auth_users WHERE id = ${userId}
      `;
      const displayName = authUser[0]?.name || session.user.name || session.user.email?.split('@')[0] || "User";
      
      return Response.json({
        success: true,
        data: {
          role: "owner_operator", // Default role
          email: session.user.email,
          name: displayName,
          company_name: null,
          fleet_size: 1,
        },
      });
    }

    const user = userRecord[0];
    
    // Determine display name: prefer auth_users.name, then company_name, then email prefix
    const displayName = user.auth_name || user.company_name || user.email?.split('@')[0] || "User";

    return Response.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: displayName,
        role: user.operation_type || "owner_operator",
        company_name: user.company_name,
        fleet_size: user.fleet_size || 1,
        home_base: user.home_base_city && user.home_base_state
          ? `${user.home_base_city}, ${user.home_base_state}`
          : null,
      },
    });

  } catch (error) {
    console.error("Get user profile error:", error);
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
    const { role, company_name, fleet_size, name } = body;

    // Validate role
    const validRoles = ["owner_operator", "company_driver", "fleet_owner", "dispatcher"];
    if (role && !validRoles.includes(role)) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid role" } },
        { status: 400 }
      );
    }

    // Update name in auth_users if provided
    if (name) {
      await sql`
        UPDATE auth_users
        SET name = ${name}, updated_at = NOW()
        WHERE id = ${userId}
      `;
    }
    
    // Update user profile
    if (role) {
      await sql`
        UPDATE users
        SET operation_type = ${role}, updated_at = NOW()
        WHERE auth_user_id = ${userId}
      `;
    }
    if (company_name !== undefined) {
      await sql`
        UPDATE users
        SET company_name = ${company_name}, updated_at = NOW()
        WHERE auth_user_id = ${userId}
      `;
    }
    if (fleet_size !== undefined) {
      await sql`
        UPDATE users
        SET fleet_size = ${fleet_size}, updated_at = NOW()
        WHERE auth_user_id = ${userId}
      `;
    }

    // Get updated user with name from auth_users
    const userRecord = await sql`
      SELECT
        u.id,
        u.email,
        u.company_name,
        u.operation_type,
        u.fleet_size,
        au.name as auth_name
      FROM users u
      LEFT JOIN auth_users au ON au.id = u.auth_user_id
      WHERE u.auth_user_id = ${userId}
    `;

    const user = userRecord[0];
    const displayName = user?.auth_name || user?.company_name || user?.email?.split('@')[0] || "User";

    return Response.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: displayName,
        role: user.operation_type || "owner_operator",
        company_name: user.company_name,
        fleet_size: user.fleet_size || 1,
      },
    });

  } catch (error) {
    console.error("Update user profile error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

