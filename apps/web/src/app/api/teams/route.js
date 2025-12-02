import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

/**
 * Teams API
 * GET - Get user's team(s)
 * POST - Create a new team
 */

// Helper to get or create user record
async function getOrCreateUser(session) {
  const authUserId = session.user.id;

  let userRecord = await sql`
    SELECT id, email FROM users WHERE auth_user_id = ${authUserId}
  `;

  if (userRecord.length === 0) {
    userRecord = await sql`
      INSERT INTO users (auth_user_id, email, created_at)
      VALUES (${authUserId}, ${session.user.email}, NOW())
      RETURNING id, email
    `;
  }

  return userRecord[0];
}

// Ensure teams tables exist
async function ensureTablesExist() {
  try {
    // Create teams table
    await sql`
      CREATE TABLE IF NOT EXISTS teams (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        owner_id INTEGER NOT NULL REFERENCES users(id),
        plan VARCHAR(50) DEFAULT 'free',
        max_members INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;

    // Create team_members table
    await sql`
      CREATE TABLE IF NOT EXISTS team_members (
        id SERIAL PRIMARY KEY,
        team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id),
        email VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'member',
        status VARCHAR(50) DEFAULT 'pending',
        invited_by INTEGER REFERENCES users(id),
        invited_at TIMESTAMP DEFAULT NOW(),
        joined_at TIMESTAMP,
        UNIQUE(team_id, email)
      )
    `;

    // Add team_id to truck_profiles if not exists
    await sql`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'truck_profiles' AND column_name = 'team_id'
        ) THEN
          ALTER TABLE truck_profiles ADD COLUMN team_id INTEGER REFERENCES teams(id);
        END IF;
      END $$;
    `;

    return true;
  } catch (error) {
    console.error("Error ensuring tables exist:", error);
    return false;
  }
}

// GET - Get user's team(s) and memberships
export async function GET(request) {
  try {
    const session = await auth(request);
    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    await ensureTablesExist();
    const user = await getOrCreateUser(session);

    // Get teams user owns
    const ownedTeams = await sql`
      SELECT t.*,
        (SELECT COUNT(*) FROM team_members WHERE team_id = t.id AND status = 'active') as member_count,
        (SELECT COUNT(*) FROM team_members WHERE team_id = t.id AND status = 'pending') as pending_count
      FROM teams t
      WHERE t.owner_id = ${user.id}
      ORDER BY t.created_at DESC
    `;

    // Get teams user is a member of (not owner)
    const memberTeams = await sql`
      SELECT t.*, tm.role, tm.status, tm.joined_at,
        (SELECT COUNT(*) FROM team_members WHERE team_id = t.id AND status = 'active') as member_count
      FROM teams t
      JOIN team_members tm ON tm.team_id = t.id
      WHERE tm.user_id = ${user.id} AND t.owner_id != ${user.id}
      ORDER BY tm.joined_at DESC
    `;

    return Response.json({
      success: true,
      owned: ownedTeams,
      member_of: memberTeams,
      user_id: user.id
    });
  } catch (error) {
    console.error("Error fetching teams:", error);
    return Response.json({
      success: true,
      owned: [],
      member_of: [],
      error: error.message
    });
  }
}

// POST - Create a new team
export async function POST(request) {
  try {
    const session = await auth(request);
    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    await ensureTablesExist();
    const user = await getOrCreateUser(session);
    const { name } = await request.json();

    if (!name || name.trim().length === 0) {
      return Response.json(
        { error: "Team name is required" },
        { status: 400 }
      );
    }

    // Create the team
    const team = await sql`
      INSERT INTO teams (name, owner_id, plan, max_members)
      VALUES (${name.trim()}, ${user.id}, 'fleet', 25)
      RETURNING *
    `;

    // Add owner as team member with admin role
    await sql`
      INSERT INTO team_members (team_id, user_id, email, role, status, joined_at)
      VALUES (${team[0].id}, ${user.id}, ${user.email}, 'admin', 'active', NOW())
    `;

    return Response.json({
      success: true,
      team: team[0]
    });
  } catch (error) {
    console.error("Error creating team:", error);
    return Response.json(
      { error: "Failed to create team" },
      { status: 500 }
    );
  }
}
