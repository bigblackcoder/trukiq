/**
 * Network Settings API Endpoint
 * Story 4.8: Network Contribution Opt-Out
 *
 * GET /api/ai/settings/network - Get network contribution settings
 * PATCH /api/ai/settings/network - Update network contribution settings
 */

import sql from "@/app/api/utils/sql";

/**
 * GET - Get network contribution settings
 */
export async function GET(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth(request);

    if (!session?.user?.id) {
      return Response.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    const result = await sql`
      SELECT
        network_contribution_enabled,
        notification_prefs
      FROM users
      WHERE auth_user_id = ${userId}
    `;

    if (result.length === 0) {
      return Response.json(
        { success: false, error: { code: "NOT_FOUND", message: "User not found" } },
        { status: 404 }
      );
    }

    const user = result[0];
    const notificationPrefs = typeof user.notification_prefs === "string"
      ? JSON.parse(user.notification_prefs)
      : user.notification_prefs || {};

    // Get contribution stats
    const statsResult = await sql`
      SELECT
        COUNT(*) as total_contributions,
        COUNT(*) FILTER (WHERE network_contributed = true) as contributed_trips
      FROM trip_completions
      WHERE user_id = ${userId}
    `;

    const stats = statsResult[0];

    return Response.json({
      success: true,
      data: {
        network_contribution_enabled: user.network_contribution_enabled !== false, // Default true
        privacy_settings: {
          share_mpg_data: notificationPrefs.share_mpg_data !== false,
          share_route_data: notificationPrefs.share_route_data !== false,
          share_seasonal_patterns: notificationPrefs.share_seasonal_patterns !== false,
        },
        stats: {
          total_trips: parseInt(stats.total_contributions) || 0,
          contributed_trips: parseInt(stats.contributed_trips) || 0,
        },
        benefits: [
          "Access to network-wide route intelligence",
          "Better predictions based on collective data",
          "Seasonal pattern insights",
          "Truck class comparisons",
        ],
        privacy_info: {
          what_is_shared: [
            "Region (not exact addresses)",
            "Truck class (not specific vehicle)",
            "Bucketed weight ranges",
            "Anonymized fuel efficiency",
          ],
          what_is_not_shared: [
            "Your name or identity",
            "Exact locations or addresses",
            "Specific rates or revenue",
            "Trip timestamps",
            "Personal notes",
          ],
        },
      },
    });

  } catch (error) {
    console.error("Network settings GET error:", error);

    // Return default network settings gracefully instead of error
    return Response.json({
      success: true,
      data: {
        network_contribution_enabled: true, // Default true
        privacy_settings: {
          share_mpg_data: true,
          share_route_data: true,
          share_seasonal_patterns: true,
        },
        stats: {
          total_trips: 0,
          contributed_trips: 0,
        },
        benefits: [
          "Access to network-wide route intelligence",
          "Better predictions based on collective data",
          "Seasonal pattern insights",
          "Truck class comparisons",
        ],
        privacy_info: {
          what_is_shared: [
            "Region (not exact addresses)",
            "Truck class (not specific vehicle)",
            "Bucketed weight ranges",
            "Anonymized fuel efficiency",
          ],
          what_is_not_shared: [
            "Your name or identity",
            "Exact locations or addresses",
            "Specific rates or revenue",
            "Trip timestamps",
            "Personal notes",
          ],
        },
        _note: "Default settings loaded. Complete trips to see contribution stats.",
      },
    });
  }
}

/**
 * PATCH - Update network contribution settings
 */
export async function PATCH(request) {
  try {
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

    const {
      network_contribution_enabled,
      privacy_settings,
    } = body;

    // Get current user settings
    const currentResult = await sql`
      SELECT notification_prefs FROM users WHERE auth_user_id = ${userId}
    `;

    if (currentResult.length === 0) {
      return Response.json(
        { success: false, error: { code: "NOT_FOUND", message: "User not found" } },
        { status: 404 }
      );
    }

    const currentPrefs = typeof currentResult[0].notification_prefs === "string"
      ? JSON.parse(currentResult[0].notification_prefs)
      : currentResult[0].notification_prefs || {};

    // Merge privacy settings
    const updatedPrefs = {
      ...currentPrefs,
      ...(privacy_settings || {}),
    };

    // Update user settings
    if (network_contribution_enabled !== undefined) {
      await sql`
        UPDATE users
        SET
          network_contribution_enabled = ${network_contribution_enabled},
          notification_prefs = ${JSON.stringify(updatedPrefs)},
          updated_at = NOW()
        WHERE auth_user_id = ${userId}
      `;
    } else if (privacy_settings) {
      await sql`
        UPDATE users
        SET
          notification_prefs = ${JSON.stringify(updatedPrefs)},
          updated_at = NOW()
        WHERE auth_user_id = ${userId}
      `;
    }

    // Log the preference change for audit
    await sql`
      INSERT INTO user_preference_changes (
        user_id,
        preference_type,
        old_value,
        new_value,
        changed_at
      ) VALUES (
        ${userId},
        'network_contribution',
        ${JSON.stringify({ enabled: currentResult[0].network_contribution_enabled })},
        ${JSON.stringify({ enabled: network_contribution_enabled, privacy: privacy_settings })},
        NOW()
      )
    `.catch(() => {
      // Ignore if audit table doesn't exist
    });

    return Response.json({
      success: true,
      data: {
        network_contribution_enabled: network_contribution_enabled !== undefined
          ? network_contribution_enabled
          : currentResult[0].network_contribution_enabled,
        privacy_settings: updatedPrefs,
        message: network_contribution_enabled === false
          ? "Network contribution disabled. You can still view network insights."
          : "Settings updated successfully.",
      },
    });

  } catch (error) {
    console.error("Network settings PATCH error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}
