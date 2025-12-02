import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

/**
 * Team Members API
 * GET - Get members of a team
 * POST - Invite a new member
 * DELETE - Remove a member
 */

// Helper to get user record
async function getUser(session) {
  const authUserId = session.user.id;
  const userRecord = await sql`
    SELECT id, email FROM users WHERE auth_user_id = ${authUserId}
  `;
  return userRecord.length > 0 ? userRecord[0] : null;
}

// Helper to check if user is team admin
async function isTeamAdmin(teamId, userId) {
  const team = await sql`
    SELECT id FROM teams WHERE id = ${teamId} AND owner_id = ${userId}
  `;
  if (team.length > 0) return true;

  const member = await sql`
    SELECT id FROM team_members
    WHERE team_id = ${teamId} AND user_id = ${userId} AND role = 'admin' AND status = 'active'
  `;
  return member.length > 0;
}

// GET - Get members of a team
export async function GET(request) {
  try {
    const session = await auth(request);
    if (!session || !session.user?.id) {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    const user = await getUser(session);
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const url = new URL(request.url);
    const teamId = url.searchParams.get("teamId");

    if (!teamId) {
      return Response.json({ error: "Team ID required" }, { status: 400 });
    }

    // Check if user has access to this team
    const hasAccess = await sql`
      SELECT id FROM team_members
      WHERE team_id = ${teamId} AND (user_id = ${user.id} OR email = ${user.email})
    `;

    const isOwner = await sql`
      SELECT id FROM teams WHERE id = ${teamId} AND owner_id = ${user.id}
    `;

    if (hasAccess.length === 0 && isOwner.length === 0) {
      return Response.json({ error: "Access denied" }, { status: 403 });
    }

    // Get all team members
    const members = await sql`
      SELECT
        tm.id,
        tm.email,
        tm.role,
        tm.status,
        tm.invited_at,
        tm.joined_at,
        u.id as user_id,
        COALESCE(u.company_name, '') as name
      FROM team_members tm
      LEFT JOIN users u ON u.id = tm.user_id
      WHERE tm.team_id = ${teamId}
      ORDER BY
        CASE tm.role WHEN 'admin' THEN 1 WHEN 'manager' THEN 2 ELSE 3 END,
        tm.joined_at DESC NULLS LAST
    `;

    return Response.json({
      success: true,
      members,
      is_admin: isOwner.length > 0 || await isTeamAdmin(teamId, user.id)
    });
  } catch (error) {
    console.error("Error fetching team members:", error);
    return Response.json({ error: "Failed to fetch members" }, { status: 500 });
  }
}

// POST - Invite a new member
export async function POST(request) {
  try {
    const session = await auth(request);
    if (!session || !session.user?.id) {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    const user = await getUser(session);
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const { teamId, email, role = "member" } = await request.json();

    if (!teamId || !email) {
      return Response.json({ error: "Team ID and email required" }, { status: 400 });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return Response.json({ error: "Invalid email format" }, { status: 400 });
    }

    // Check if user is admin of this team
    const isAdmin = await isTeamAdmin(teamId, user.id);
    if (!isAdmin) {
      return Response.json({ error: "Only admins can invite members" }, { status: 403 });
    }

    // Check team member limit
    const team = await sql`
      SELECT max_members FROM teams WHERE id = ${teamId}
    `;

    const currentCount = await sql`
      SELECT COUNT(*) as count FROM team_members WHERE team_id = ${teamId}
    `;

    if (currentCount[0].count >= team[0].max_members) {
      return Response.json(
        { error: `Team has reached maximum of ${team[0].max_members} members. Upgrade your plan for more.` },
        { status: 400 }
      );
    }

    // Check if already invited
    const existing = await sql`
      SELECT id, status FROM team_members WHERE team_id = ${teamId} AND email = ${email.toLowerCase()}
    `;

    if (existing.length > 0) {
      if (existing[0].status === 'active') {
        return Response.json({ error: "This user is already a team member" }, { status: 400 });
      } else {
        // Re-send invitation (update timestamp)
        await sql`
          UPDATE team_members
          SET invited_at = NOW(), invited_by = ${user.id}, role = ${role}
          WHERE id = ${existing[0].id}
        `;
        return Response.json({ success: true, message: "Invitation resent" });
      }
    }

    // Check if user already exists in system
    const existingUser = await sql`
      SELECT id FROM users WHERE LOWER(email) = ${email.toLowerCase()}
    `;

    // Create invitation
    const invitation = await sql`
      INSERT INTO team_members (team_id, user_id, email, role, status, invited_by)
      VALUES (
        ${teamId},
        ${existingUser.length > 0 ? existingUser[0].id : null},
        ${email.toLowerCase()},
        ${role},
        'pending',
        ${user.id}
      )
      RETURNING *
    `;

    // TODO: Send email invitation here
    // For now, we'll just return success - users will see the invitation when they log in

    return Response.json({
      success: true,
      invitation: invitation[0],
      message: existingUser.length > 0
        ? "Invitation sent! User will see it when they log in."
        : "Invitation sent! User will need to create an account first."
    });
  } catch (error) {
    console.error("Error inviting member:", error);
    return Response.json({ error: "Failed to send invitation" }, { status: 500 });
  }
}

// DELETE - Remove a member
export async function DELETE(request) {
  try {
    const session = await auth(request);
    if (!session || !session.user?.id) {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    const user = await getUser(session);
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const url = new URL(request.url);
    const memberId = url.searchParams.get("memberId");
    const teamId = url.searchParams.get("teamId");

    if (!memberId || !teamId) {
      return Response.json({ error: "Member ID and Team ID required" }, { status: 400 });
    }

    // Check if user is admin of this team
    const isAdmin = await isTeamAdmin(teamId, user.id);
    if (!isAdmin) {
      return Response.json({ error: "Only admins can remove members" }, { status: 403 });
    }

    // Get member to remove
    const memberToRemove = await sql`
      SELECT tm.*, t.owner_id FROM team_members tm
      JOIN teams t ON t.id = tm.team_id
      WHERE tm.id = ${memberId} AND tm.team_id = ${teamId}
    `;

    if (memberToRemove.length === 0) {
      return Response.json({ error: "Member not found" }, { status: 404 });
    }

    // Can't remove the team owner
    if (memberToRemove[0].user_id === memberToRemove[0].owner_id) {
      return Response.json({ error: "Cannot remove team owner" }, { status: 400 });
    }

    // Remove member
    await sql`
      DELETE FROM team_members WHERE id = ${memberId}
    `;

    return Response.json({ success: true, message: "Member removed" });
  } catch (error) {
    console.error("Error removing member:", error);
    return Response.json({ error: "Failed to remove member" }, { status: 500 });
  }
}
