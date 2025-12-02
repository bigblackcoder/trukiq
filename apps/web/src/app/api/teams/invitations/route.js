import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

/**
 * Team Invitations API
 * GET - Get pending invitations for current user
 * POST - Accept or decline an invitation
 */

// Helper to get user record
async function getUser(session) {
  const authUserId = session.user.id;
  const userRecord = await sql`
    SELECT id, email FROM users WHERE auth_user_id = ${authUserId}
  `;
  return userRecord.length > 0 ? userRecord[0] : null;
}

// GET - Get pending invitations for current user
export async function GET(request) {
  try {
    const session = await auth(request);
    if (!session || !session.user?.id) {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    const user = await getUser(session);
    if (!user) {
      return Response.json({ success: true, invitations: [] });
    }

    // Get pending invitations by email
    const invitations = await sql`
      SELECT
        tm.id,
        tm.team_id,
        tm.role,
        tm.invited_at,
        t.name as team_name,
        inv.email as invited_by_email,
        inv.company_name as invited_by_name
      FROM team_members tm
      JOIN teams t ON t.id = tm.team_id
      LEFT JOIN users inv ON inv.id = tm.invited_by
      WHERE LOWER(tm.email) = ${user.email.toLowerCase()}
        AND tm.status = 'pending'
      ORDER BY tm.invited_at DESC
    `;

    return Response.json({
      success: true,
      invitations
    });
  } catch (error) {
    console.error("Error fetching invitations:", error);
    return Response.json({ success: true, invitations: [] });
  }
}

// POST - Accept or decline an invitation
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

    const { invitationId, action } = await request.json();

    if (!invitationId || !action) {
      return Response.json({ error: "Invitation ID and action required" }, { status: 400 });
    }

    if (!["accept", "decline"].includes(action)) {
      return Response.json({ error: "Action must be 'accept' or 'decline'" }, { status: 400 });
    }

    // Verify invitation belongs to this user
    const invitation = await sql`
      SELECT * FROM team_members
      WHERE id = ${invitationId}
        AND LOWER(email) = ${user.email.toLowerCase()}
        AND status = 'pending'
    `;

    if (invitation.length === 0) {
      return Response.json({ error: "Invitation not found or already processed" }, { status: 404 });
    }

    if (action === "accept") {
      // Accept invitation
      await sql`
        UPDATE team_members
        SET status = 'active', user_id = ${user.id}, joined_at = NOW()
        WHERE id = ${invitationId}
      `;

      return Response.json({
        success: true,
        message: "Invitation accepted! You're now a team member."
      });
    } else {
      // Decline invitation
      await sql`
        DELETE FROM team_members WHERE id = ${invitationId}
      `;

      return Response.json({
        success: true,
        message: "Invitation declined."
      });
    }
  } catch (error) {
    console.error("Error processing invitation:", error);
    return Response.json({ error: "Failed to process invitation" }, { status: 500 });
  }
}
