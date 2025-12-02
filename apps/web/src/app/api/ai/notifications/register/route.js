/**
 * Push Token Registration API
 * Story 5.6: Push Notification Setup
 *
 * POST /api/ai/notifications/register - Register a push token
 * DELETE /api/ai/notifications/register - Unregister a push token
 */

import sql from "@/app/api/utils/sql";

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
    const { push_token, platform, device_name } = body;

    if (!push_token) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "push_token is required" } },
        { status: 400 }
      );
    }

    // Validate Expo push token format
    if (!push_token.startsWith("ExponentPushToken[") && !push_token.startsWith("ExpoPushToken[")) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid push token format" } },
        { status: 400 }
      );
    }

    // Upsert push token
    await sql`
      INSERT INTO user_push_tokens (
        user_id,
        push_token,
        platform,
        device_name,
        is_active,
        created_at,
        updated_at
      ) VALUES (
        ${userId},
        ${push_token},
        ${platform || "unknown"},
        ${device_name || "Unknown Device"},
        true,
        NOW(),
        NOW()
      )
      ON CONFLICT (push_token)
      DO UPDATE SET
        user_id = ${userId},
        platform = ${platform || "unknown"},
        device_name = ${device_name || "Unknown Device"},
        is_active = true,
        updated_at = NOW()
    `;

    // Deactivate old tokens for this user on same platform (keep max 3 per platform)
    await sql`
      UPDATE user_push_tokens
      SET is_active = false
      WHERE user_id = ${userId}
        AND platform = ${platform || "unknown"}
        AND push_token != ${push_token}
        AND id NOT IN (
          SELECT id FROM user_push_tokens
          WHERE user_id = ${userId}
            AND platform = ${platform || "unknown"}
          ORDER BY updated_at DESC
          LIMIT 3
        )
    `;

    return Response.json({
      success: true,
      data: {
        registered: true,
        message: "Push token registered successfully",
      },
    });

  } catch (error) {
    console.error("Push token registration error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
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
    const { push_token } = body;

    if (!push_token) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "push_token is required" } },
        { status: 400 }
      );
    }

    // Deactivate the token
    await sql`
      UPDATE user_push_tokens
      SET is_active = false, updated_at = NOW()
      WHERE user_id = ${userId}
        AND push_token = ${push_token}
    `;

    return Response.json({
      success: true,
      data: {
        unregistered: true,
        message: "Push token unregistered successfully",
      },
    });

  } catch (error) {
    console.error("Push token unregister error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}
