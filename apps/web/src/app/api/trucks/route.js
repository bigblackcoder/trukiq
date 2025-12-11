import sql from "@/app/api/utils/sql";

// Helper to get user's team IDs
async function getUserTeamIds(userId) {
  try {
    // Get teams user owns
    const ownedTeams = await sql`
      SELECT id FROM teams WHERE owner_id = ${userId}
    `;

    // Get teams user is a member of
    const memberTeams = await sql`
      SELECT team_id FROM team_members
      WHERE user_id = ${userId} AND status = 'active'
    `;

    const teamIds = [
      ...ownedTeams.map((t) => t.id),
      ...memberTeams.map((t) => t.team_id),
    ];

    return [...new Set(teamIds)]; // Remove duplicates
  } catch (error) {
    // Tables might not exist yet
    return [];
  }
}

// Get all truck profiles (user's own + team trucks)
export async function GET(request) {
  try {
    const { auth } = await import("@/auth");
    let session;
    try {
      session = await auth();
    } catch (authError) {
      console.error("Auth error:", authError);
      return Response.json(
        { error: "Authentication failed" },
        { status: 401 },
      );
    }
    
    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const authUserId = session.user.id;

    // Get or create user in the users table linked to auth_user
    let userRecord = await sql`
      SELECT id FROM users WHERE auth_user_id = ${authUserId}
    `;

    if (userRecord.length === 0) {
      // Create user record if it doesn't exist
      userRecord = await sql`
        INSERT INTO users (auth_user_id, email, created_at)
        VALUES (${authUserId}, ${session.user.email}, NOW())
        RETURNING id
      `;
    }

    const userId = userRecord[0].id;

    // Get user's team IDs
    const teamIds = await getUserTeamIds(userId);

    // Get trucks: user's own trucks + trucks from teams they belong to
    let trucks;
    if (teamIds.length > 0) {
      trucks = await sql`
        SELECT
          tp.id, tp.nickname, tp.make, tp.model, tp.year, tp.type,
          tp.telematics_provider, tp.telematics_device_id, tp.is_active,
          tp.created_at, tp.user_id, tp.team_id,
          t.name as team_name,
          u.company_name as owner_name
        FROM truck_profiles tp
        LEFT JOIN teams t ON t.id = tp.team_id
        LEFT JOIN users u ON u.id = tp.user_id
        WHERE tp.user_id = ${userId}
           OR tp.team_id = ANY(${teamIds})
        ORDER BY tp.created_at DESC
      `;
    } else {
      trucks = await sql`
        SELECT
          id, nickname, make, model, year, type,
          telematics_provider, telematics_device_id, is_active, created_at
        FROM truck_profiles
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
      `;
    }

    return Response.json(trucks);
  } catch (error) {
    console.error("Error fetching trucks:", error);
    // Return empty array gracefully instead of error (e.g., tables don't exist yet)
    return Response.json([]);
  }
}

// Create new truck profile
export async function POST(request) {
  try {
    const { auth } = await import("@/auth");
    let session;
    try {
      session = await auth();
    } catch (authError) {
      console.error("Auth error:", authError);
      return Response.json(
        { error: "Authentication failed" },
        { status: 401 },
      );
    }
    
    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const authUserId = session.user.id;

    // Get or create user in the users table linked to auth_user
    let userRecord = await sql`
      SELECT id FROM users WHERE auth_user_id = ${authUserId}
    `;

    if (userRecord.length === 0) {
      // Create user record if it doesn't exist
      userRecord = await sql`
        INSERT INTO users (auth_user_id, email, created_at)
        VALUES (${authUserId}, ${session.user.email}, NOW())
        RETURNING id
      `;
    }

    const userId = userRecord[0].id;

    const {
      nickname,
      make,
      model,
      year,
      type,
      telematics_provider,
      telematics_device_id,
      team_id,
    } = await request.json();

    // If team_id provided, verify user has access to that team
    if (team_id) {
      const teamIds = await getUserTeamIds(userId);
      if (!teamIds.includes(Number(team_id))) {
        return Response.json(
          { error: "You don't have access to this team" },
          { status: 403 }
        );
      }
    }

    const result = await sql`
      INSERT INTO truck_profiles (
        user_id, nickname, make, model, year, type,
        telematics_provider, telematics_device_id, team_id
      ) VALUES (
        ${userId},
        ${nickname}, ${make}, ${model}, ${year}, ${type},
        ${telematics_provider}, ${telematics_device_id}, ${team_id || null}
      )
      RETURNING *
    `;

    return Response.json(result[0]);
  } catch (error) {
    console.error("Error creating truck:", error);
    return Response.json({ error: "Failed to create truck" }, { status: 500 });
  }
}
