/**
 * Notification Preferences API
 * Story 5.8: Notification Preferences
 *
 * GET /api/ai/notifications/preferences - Get notification preferences
 * PUT /api/ai/notifications/preferences - Update notification preferences
 */

import sql from "@/app/api/utils/sql";

const DEFAULT_PREFERENCES = {
  push_enabled: true,
  email_enabled: false,
  load_recommendations: true,
  high_value_alerts: true,
  trip_reminders: true,
  network_updates: false,
  weekly_summary: true,
  quiet_hours_enabled: false,
  quiet_hours_start: "22:00",
  quiet_hours_end: "07:00",
  min_profit_threshold: 0,
  recommendation_filter: "all", // all, take_only, take_and_consider
};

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

    // Get user settings
    const result = await sql`
      SELECT notification_preferences
      FROM ai_user_settings
      WHERE user_id = ${userId}
    `;

    if (result.length === 0) {
      return Response.json({
        success: true,
        data: DEFAULT_PREFERENCES,
      });
    }

    const stored = typeof result[0].notification_preferences === "string"
      ? JSON.parse(result[0].notification_preferences)
      : result[0].notification_preferences || {};

    return Response.json({
      success: true,
      data: { ...DEFAULT_PREFERENCES, ...stored },
    });

  } catch (error) {
    console.error("Get notification preferences error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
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

    // Validate preferences
    const validKeys = Object.keys(DEFAULT_PREFERENCES);
    const updates = {};

    for (const key of validKeys) {
      if (body[key] !== undefined) {
        updates[key] = body[key];
      }
    }

    // Validate specific fields
    if (updates.recommendation_filter && !["all", "take_only", "take_and_consider"].includes(updates.recommendation_filter)) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid recommendation_filter value" } },
        { status: 400 }
      );
    }

    if (updates.min_profit_threshold !== undefined) {
      updates.min_profit_threshold = Math.max(0, parseInt(updates.min_profit_threshold) || 0);
    }

    // Get existing preferences
    const existing = await sql`
      SELECT notification_preferences
      FROM ai_user_settings
      WHERE user_id = ${userId}
    `;

    let currentPrefs = DEFAULT_PREFERENCES;
    if (existing.length > 0) {
      currentPrefs = {
        ...DEFAULT_PREFERENCES,
        ...(typeof existing[0].notification_preferences === "string"
          ? JSON.parse(existing[0].notification_preferences)
          : existing[0].notification_preferences || {}),
      };
    }

    const newPrefs = { ...currentPrefs, ...updates };
    const prefsJson = JSON.stringify(newPrefs);

    // Upsert preferences
    await sql`
      INSERT INTO ai_user_settings (user_id, notification_preferences, updated_at)
      VALUES (${userId}, ${prefsJson}::jsonb, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET
        notification_preferences = ${prefsJson}::jsonb,
        updated_at = NOW()
    `;

    return Response.json({
      success: true,
      data: newPrefs,
    });

  } catch (error) {
    console.error("Update notification preferences error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}
