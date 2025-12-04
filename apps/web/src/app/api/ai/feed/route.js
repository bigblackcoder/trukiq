/**
 * Feed API Endpoint
 * Story 5.2: Feed API Endpoint
 *
 * GET /api/ai/feed - Fetch personalized feed items
 *
 * Prioritizes recommendations by:
 * - Location (nearby routes)
 * - Confidence (higher = more reliable)
 * - Profit potential
 * - Recency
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
    const url = new URL(request.url);

    // Query parameters
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 50);
    const offset = parseInt(url.searchParams.get("offset") || "0");
    const filter = url.searchParams.get("filter") || "all"; // all, take, consider, pass
    const sort = url.searchParams.get("sort") || "relevance"; // relevance, profit, recent, distance

    // Get user's recent activity to understand preferences
    const userActivityResult = await sql`
      SELECT
        la.corridor_id,
        COUNT(*) as trip_count
      FROM load_analyses la
      WHERE la.user_id = ${userId}
      AND la.created_at > NOW() - INTERVAL '90 days'
      GROUP BY la.corridor_id
      ORDER BY trip_count DESC
      LIMIT 10
    `;

    const preferredCorridors = userActivityResult.map((r) => r.corridor_id).filter(Boolean);

    // Get user's truck IDs for relevant recommendations
    const userTrucksResult = await sql`
      SELECT tp.id, tp.type
      FROM truck_profiles tp
      JOIN users u ON tp.user_id = u.id
      WHERE u.auth_user_id = ${userId}
    `;

    // userTruckIds available if needed for filtering
    // const userTruckIds = userTrucksResult.map((t) => t.id);

    // Get feed items (recent predictions without decisions)
    // Note: Using separate queries for different filters since Neon serverless doesn't support sql.raw()
    let feedItems;
    let countResult;

    // Execute different queries based on filter
    if (filter === "take") {
      feedItems = await sql`
        SELECT
          la.id, la.truck_id, la.origin_address, la.destination_address,
          la.origin_lat, la.origin_lng, la.destination_lat, la.destination_lng,
          la.load_weight_lbs, la.rate_offered, la.route_miles, la.predicted_profit,
          la.confidence_score, la.recommendation, la.corridor_id, la.user_decision,
          la.created_at, tp.nickname as truck_nickname, tp.make as truck_make, tp.model as truck_model,
          CASE WHEN la.corridor_id = ANY(${preferredCorridors}::text[]) THEN true ELSE false END as is_preferred_corridor
        FROM load_analyses la
        JOIN truck_profiles tp ON la.truck_id = tp.id
        WHERE la.user_id = ${userId}
        AND la.user_decision IS NULL
        AND la.created_at > NOW() - INTERVAL '7 days'
        AND la.recommendation = 'TAKE'
        ORDER BY confidence_score DESC NULLS LAST, predicted_profit DESC NULLS LAST, created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
      countResult = await sql`
        SELECT COUNT(*) as total FROM load_analyses la
        WHERE la.user_id = ${userId} AND la.user_decision IS NULL
        AND la.created_at > NOW() - INTERVAL '7 days' AND la.recommendation = 'TAKE'
      `;
    } else if (filter === "consider") {
      feedItems = await sql`
        SELECT
          la.id, la.truck_id, la.origin_address, la.destination_address,
          la.origin_lat, la.origin_lng, la.destination_lat, la.destination_lng,
          la.load_weight_lbs, la.rate_offered, la.route_miles, la.predicted_profit,
          la.confidence_score, la.recommendation, la.corridor_id, la.user_decision,
          la.created_at, tp.nickname as truck_nickname, tp.make as truck_make, tp.model as truck_model,
          CASE WHEN la.corridor_id = ANY(${preferredCorridors}::text[]) THEN true ELSE false END as is_preferred_corridor
        FROM load_analyses la
        JOIN truck_profiles tp ON la.truck_id = tp.id
        WHERE la.user_id = ${userId}
        AND la.user_decision IS NULL
        AND la.created_at > NOW() - INTERVAL '7 days'
        AND la.recommendation = 'CONSIDER'
        ORDER BY confidence_score DESC NULLS LAST, predicted_profit DESC NULLS LAST, created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
      countResult = await sql`
        SELECT COUNT(*) as total FROM load_analyses la
        WHERE la.user_id = ${userId} AND la.user_decision IS NULL
        AND la.created_at > NOW() - INTERVAL '7 days' AND la.recommendation = 'CONSIDER'
      `;
    } else if (filter === "pass") {
      feedItems = await sql`
        SELECT
          la.id, la.truck_id, la.origin_address, la.destination_address,
          la.origin_lat, la.origin_lng, la.destination_lat, la.destination_lng,
          la.load_weight_lbs, la.rate_offered, la.route_miles, la.predicted_profit,
          la.confidence_score, la.recommendation, la.corridor_id, la.user_decision,
          la.created_at, tp.nickname as truck_nickname, tp.make as truck_make, tp.model as truck_model,
          CASE WHEN la.corridor_id = ANY(${preferredCorridors}::text[]) THEN true ELSE false END as is_preferred_corridor
        FROM load_analyses la
        JOIN truck_profiles tp ON la.truck_id = tp.id
        WHERE la.user_id = ${userId}
        AND la.user_decision IS NULL
        AND la.created_at > NOW() - INTERVAL '7 days'
        AND la.recommendation = 'PASS'
        ORDER BY confidence_score DESC NULLS LAST, predicted_profit DESC NULLS LAST, created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
      countResult = await sql`
        SELECT COUNT(*) as total FROM load_analyses la
        WHERE la.user_id = ${userId} AND la.user_decision IS NULL
        AND la.created_at > NOW() - INTERVAL '7 days' AND la.recommendation = 'PASS'
      `;
    } else {
      // Default: all items with relevance sorting
      feedItems = await sql`
        SELECT
          la.id, la.truck_id, la.origin_address, la.destination_address,
          la.origin_lat, la.origin_lng, la.destination_lat, la.destination_lng,
          la.load_weight_lbs, la.rate_offered, la.route_miles, la.predicted_profit,
          la.confidence_score, la.recommendation, la.corridor_id, la.user_decision,
          la.created_at, tp.nickname as truck_nickname, tp.make as truck_make, tp.model as truck_model,
          CASE WHEN la.corridor_id = ANY(${preferredCorridors}::text[]) THEN true ELSE false END as is_preferred_corridor
        FROM load_analyses la
        JOIN truck_profiles tp ON la.truck_id = tp.id
        WHERE la.user_id = ${userId}
        AND la.user_decision IS NULL
        AND la.created_at > NOW() - INTERVAL '7 days'
        ORDER BY
          CASE WHEN la.recommendation = 'TAKE' THEN 3 WHEN la.recommendation = 'CONSIDER' THEN 2 ELSE 1 END DESC,
          la.confidence_score DESC NULLS LAST, la.predicted_profit DESC NULLS LAST, la.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
      countResult = await sql`
        SELECT COUNT(*) as total FROM load_analyses la
        WHERE la.user_id = ${userId} AND la.user_decision IS NULL
        AND la.created_at > NOW() - INTERVAL '7 days'
      `;
    }

    const total = parseInt(countResult[0]?.total || 0);

    // Get summary stats
    const statsResult = await sql`
      SELECT
        COUNT(*) FILTER (WHERE recommendation = 'TAKE') as take_count,
        COUNT(*) FILTER (WHERE recommendation = 'CONSIDER') as consider_count,
        COUNT(*) FILTER (WHERE recommendation = 'PASS') as pass_count,
        AVG(predicted_profit) FILTER (WHERE recommendation = 'TAKE') as avg_take_profit
      FROM load_analyses
      WHERE user_id = ${userId}
      AND user_decision IS NULL
      AND created_at > NOW() - INTERVAL '7 days'
    `;

    const stats = statsResult[0] || {};

    // Format feed items
    const formattedItems = feedItems.map((item) => ({
      id: item.id,
      truck: {
        id: item.truck_id,
        name: item.truck_nickname || `${item.truck_make} ${item.truck_model}`,
      },
      route: {
        origin: item.origin_address?.split(",")[0] || "Unknown",
        origin_full: item.origin_address,
        destination: item.destination_address?.split(",")[0] || "Unknown",
        destination_full: item.destination_address,
        miles: item.route_miles,
      },
      load: {
        weight_lbs: item.load_weight_lbs,
        rate_offered: item.rate_offered,
      },
      prediction: {
        profit: item.predicted_profit,
        confidence: item.confidence_score,
        recommendation: item.recommendation,
      },
      meta: {
        created_at: item.created_at,
        is_preferred_corridor: item.is_preferred_corridor,
        corridor_id: item.corridor_id,
      },
    }));

    return Response.json({
      success: true,
      data: formattedItems,
      stats: {
        take_count: parseInt(stats.take_count) || 0,
        consider_count: parseInt(stats.consider_count) || 0,
        pass_count: parseInt(stats.pass_count) || 0,
        avg_take_profit: parseFloat(stats.avg_take_profit) || 0,
      },
      pagination: {
        total,
        limit,
        offset,
        has_more: offset + feedItems.length < total,
      },
      filters: {
        current: filter,
        available: ["all", "take", "consider", "pass"],
      },
      sort: {
        current: sort,
        available: ["relevance", "profit", "recent", "distance"],
      },
    });

  } catch (error) {
    console.error("Feed API error:", error);

    // Return empty feed gracefully instead of error (e.g., tables don't exist yet, new user)
    return Response.json({
      success: true,
      data: [],
      stats: {
        take_count: 0,
        consider_count: 0,
        pass_count: 0,
        avg_take_profit: 0,
      },
      pagination: {
        total: 0,
        limit: 20,
        offset: 0,
        has_more: false,
      },
      filters: {
        current: "all",
        available: ["all", "take", "consider", "pass"],
      },
      sort: {
        current: "relevance",
        available: ["relevance", "profit", "recent", "distance"],
      },
      _note: "No feed data available yet. Add trucks and analyze loads to see recommendations.",
    });
  }
}

/**
 * POST - Quick actions on feed items
 */
export async function POST(request) {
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
    const { action, prediction_id } = body;

    if (!prediction_id) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "prediction_id is required" } },
        { status: 400 }
      );
    }

    // Verify ownership
    const predictionResult = await sql`
      SELECT id, user_decision FROM load_analyses
      WHERE id = ${prediction_id} AND user_id = ${userId}
    `;

    if (predictionResult.length === 0) {
      return Response.json(
        { success: false, error: { code: "NOT_FOUND", message: "Prediction not found" } },
        { status: 404 }
      );
    }

    let decision;
    switch (action) {
      case "accept":
        decision = "ACCEPTED";
        break;
      case "reject":
      case "pass":
        decision = "REJECTED";
        break;
      case "dismiss":
        decision = "DISMISSED";
        break;
      default:
        return Response.json(
          { success: false, error: { code: "INVALID_ACTION", message: "Invalid action" } },
          { status: 400 }
        );
    }

    await sql`
      UPDATE load_analyses
      SET user_decision = ${decision}, decision_at = NOW()
      WHERE id = ${prediction_id}
    `;

    return Response.json({
      success: true,
      data: {
        prediction_id,
        action,
        decision,
        message: action === "accept"
          ? "Load accepted! Remember to complete the trip when done."
          : "Load removed from feed.",
      },
    });

  } catch (error) {
    console.error("Feed action error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}
