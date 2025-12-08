/**
 * Global Search API
 * 
 * GET /api/search?q=query&type=all|trucks|loads|trips
 * 
 * Searches across multiple entities:
 * - Trucks (nickname, make, model)
 * - Load analyses (origin, destination)
 * - Trips (origin, destination)
 * - Feed items (route)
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
    const query = url.searchParams.get("q") || "";
    const type = url.searchParams.get("type") || "all"; // all, trucks, loads, trips

    if (!query.trim()) {
      return Response.json({
        success: true,
        data: {
          trucks: [],
          loads: [],
          trips: [],
          total: 0,
        },
      });
    }

    const searchTerm = `%${query.trim().toLowerCase()}%`;

    // Get user's internal ID
    const userRecord = await sql`
      SELECT id FROM users WHERE auth_user_id = ${userId}
    `;

    if (userRecord.length === 0) {
      return Response.json({
        success: true,
        data: {
          trucks: [],
          loads: [],
          trips: [],
          total: 0,
        },
      });
    }

    const internalUserId = userRecord[0].id;

    // Get user's team IDs for team trucks
    const teamIds = await sql`
      SELECT t.id
      FROM teams t
      JOIN team_members tm ON tm.team_id = t.id
      WHERE tm.user_id = ${internalUserId} AND tm.status = 'active'
    `;
    const teamIdArray = teamIds.map((t) => t.id);

    const results = {
      trucks: [],
      loads: [],
      trips: [],
    };

    // Search Trucks
    if (type === "all" || type === "trucks") {
      let trucksQuery;
      if (teamIdArray.length > 0) {
        trucksQuery = sql`
          SELECT
            tp.id,
            tp.nickname,
            tp.make,
            tp.model,
            tp.year,
            tp.type,
            tp.is_active,
            'truck' as result_type
          FROM truck_profiles tp
          WHERE (
            tp.user_id = ${internalUserId}
            OR tp.team_id = ANY(${teamIdArray})
          )
          AND (
            LOWER(tp.nickname) LIKE ${searchTerm}
            OR LOWER(tp.make) LIKE ${searchTerm}
            OR LOWER(tp.model) LIKE ${searchTerm}
          )
          ORDER BY tp.is_active DESC, tp.created_at DESC
          LIMIT 10
        `;
      } else {
        trucksQuery = sql`
          SELECT
            id,
            nickname,
            make,
            model,
            year,
            type,
            is_active,
            'truck' as result_type
          FROM truck_profiles
          WHERE user_id = ${internalUserId}
          AND (
            LOWER(nickname) LIKE ${searchTerm}
            OR LOWER(make) LIKE ${searchTerm}
            OR LOWER(model) LIKE ${searchTerm}
          )
          ORDER BY is_active DESC, created_at DESC
          LIMIT 10
        `;
      }
      results.trucks = await trucksQuery;
    }

    // Search Load Analyses
    if (type === "all" || type === "loads") {
      const loadsQuery = sql`
        SELECT
          id,
          origin_address as origin,
          destination_address as destination,
          predicted_profit,
          recommendation,
          created_at,
          'load' as result_type
        FROM load_analyses
        WHERE user_id = ${userId}
        AND (
          LOWER(origin_address) LIKE ${searchTerm}
          OR LOWER(destination_address) LIKE ${searchTerm}
        )
        ORDER BY created_at DESC
        LIMIT 10
      `;
      results.loads = await loadsQuery;
    }

    // Search Trips (completed trips from trip_completions via load_analyses)
    if (type === "all" || type === "trips") {
      const tripsQuery = sql`
        SELECT
          tc.id,
          la.origin_address as origin,
          la.destination_address as destination,
          tc.actual_profit,
          tc.completed_at as trip_date,
          'trip' as result_type
        FROM trip_completions tc
        JOIN load_analyses la ON la.id = tc.load_analysis_id
        WHERE tc.user_id = ${userId}
        AND (
          LOWER(la.origin_address) LIKE ${searchTerm}
          OR LOWER(la.destination_address) LIKE ${searchTerm}
        )
        ORDER BY tc.completed_at DESC
        LIMIT 10
      `;
      results.trips = await tripsQuery;
    }

    const total = results.trucks.length + results.loads.length + results.trips.length;

    return Response.json({
      success: true,
      data: {
        ...results,
        total,
        query: query.trim(),
      },
    });

  } catch (error) {
    console.error("Search error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

