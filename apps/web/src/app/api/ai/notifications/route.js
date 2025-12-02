/**
 * Notifications API Endpoint
 * Story 5.7: Send Push Notification Service
 *
 * GET /api/ai/notifications - Get notification history
 * POST /api/ai/notifications - Send a test notification
 */

import sql from "@/app/api/utils/sql";
import PushNotificationService from "@/services/notifications/PushNotificationService";

export async function GET(request) {
  try {
    // Auth check
    const { auth } = await import("@/auth");
    const session = await auth(request);

    if (!session?.user?.id) {
      return Response.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 50);

    // Get notification history
    const notifications = await sql`
      SELECT
        id,
        type,
        title,
        body,
        data,
        read_at,
        created_at
      FROM user_notifications
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT ${limit}
    `;

    // Get unread count
    const unreadResult = await sql`
      SELECT COUNT(*) as count
      FROM user_notifications
      WHERE user_id = ${userId}
        AND read_at IS NULL
    `;

    return Response.json({
      success: true,
      data: notifications,
      meta: {
        unread_count: parseInt(unreadResult[0]?.count || 0),
      },
    });

  } catch (error) {
    console.error("Notifications fetch error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    // Auth check
    const { auth } = await import("@/auth");
    const session = await auth(request);

    if (!session?.user?.id) {
      return Response.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const body = await request.json();
    const { action, notification_ids } = body;

    // Mark notifications as read
    if (action === "mark_read") {
      if (notification_ids && notification_ids.length > 0) {
        await sql`
          UPDATE user_notifications
          SET read_at = NOW()
          WHERE user_id = ${userId}
            AND id = ANY(${notification_ids})
            AND read_at IS NULL
        `;
      } else {
        // Mark all as read
        await sql`
          UPDATE user_notifications
          SET read_at = NOW()
          WHERE user_id = ${userId}
            AND read_at IS NULL
        `;
      }

      return Response.json({
        success: true,
        data: { marked_read: true },
      });
    }

    // Send test notification
    if (action === "test") {
      const result = await PushNotificationService.sendToUser(userId, {
        title: "Test Notification",
        body: "This is a test notification from TrukIQ",
        data: {
          type: "test",
          timestamp: Date.now(),
        },
      });

      return Response.json({
        success: true,
        data: result,
      });
    }

    return Response.json(
      { success: false, error: { code: "INVALID_ACTION", message: "Unknown action" } },
      { status: 400 }
    );

  } catch (error) {
    console.error("Notification action error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}
