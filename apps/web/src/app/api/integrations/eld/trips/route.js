import sql from "@/app/api/utils/sql";
import { TripDetectionService } from "@/services/integrations/TripDetectionService";

/**
 * ELD Trips API
 * GET: List ELD-detected trips
 * POST: Trigger trip detection manually
 */

export async function GET(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const { searchParams } = new URL(request.url);

    // Parse query params
    const vehicleId = searchParams.get('vehicleId');
    const truckId = searchParams.get('truckId');
    const status = searchParams.get('status'); // in_progress, completed, all
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const limit = parseInt(searchParams.get('limit')) || 50;
    const offset = parseInt(searchParams.get('offset')) || 0;

    // Build query
    let trips;

    if (vehicleId) {
      // Get trips for specific ELD vehicle
      trips = await sql`
        SELECT
          et.*,
          ev.name as vehicle_name,
          ev.truck_profile_id,
          tp.nickname as truck_nickname,
          la.rate_offered,
          la.predicted_profit,
          la.destination_address
        FROM eld_trips et
        JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
        JOIN eld_connections ec ON ev.eld_connection_id = ec.id
        LEFT JOIN truck_profiles tp ON ev.truck_profile_id = tp.id
        LEFT JOIN load_analyses la ON et.load_analysis_id = la.id
        WHERE ec.user_id = ${userId}
        AND et.eld_vehicle_id = ${vehicleId}::uuid
        ${status && status !== 'all' ? sql`AND et.status = ${status}` : sql``}
        ${startDate ? sql`AND et.start_time >= ${startDate}::timestamptz` : sql``}
        ${endDate ? sql`AND et.start_time <= ${endDate}::timestamptz` : sql``}
        ORDER BY et.start_time DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
    } else if (truckId) {
      // Get trips for a TrukIQ truck profile
      trips = await sql`
        SELECT
          et.*,
          ev.name as vehicle_name,
          ev.truck_profile_id,
          tp.nickname as truck_nickname,
          la.rate_offered,
          la.predicted_profit,
          la.destination_address
        FROM eld_trips et
        JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
        JOIN eld_connections ec ON ev.eld_connection_id = ec.id
        LEFT JOIN truck_profiles tp ON ev.truck_profile_id = tp.id
        LEFT JOIN load_analyses la ON et.load_analysis_id = la.id
        WHERE ec.user_id = ${userId}
        AND ev.truck_profile_id = ${truckId}::uuid
        ${status && status !== 'all' ? sql`AND et.status = ${status}` : sql``}
        ${startDate ? sql`AND et.start_time >= ${startDate}::timestamptz` : sql``}
        ${endDate ? sql`AND et.start_time <= ${endDate}::timestamptz` : sql``}
        ORDER BY et.start_time DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
    } else {
      // Get all trips for user
      trips = await sql`
        SELECT
          et.*,
          ev.name as vehicle_name,
          ev.truck_profile_id,
          ec.provider,
          tp.nickname as truck_nickname,
          la.rate_offered,
          la.predicted_profit,
          la.destination_address
        FROM eld_trips et
        JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
        JOIN eld_connections ec ON ev.eld_connection_id = ec.id
        LEFT JOIN truck_profiles tp ON ev.truck_profile_id = tp.id
        LEFT JOIN load_analyses la ON et.load_analysis_id = la.id
        WHERE ec.user_id = ${userId}
        ${status && status !== 'all' ? sql`AND et.status = ${status}` : sql``}
        ${startDate ? sql`AND et.start_time >= ${startDate}::timestamptz` : sql``}
        ${endDate ? sql`AND et.start_time <= ${endDate}::timestamptz` : sql``}
        ORDER BY et.start_time DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
    }

    // Get summary stats
    const stats = await sql`
      SELECT
        COUNT(*) FILTER (WHERE et.status = 'in_progress') as in_progress_count,
        COUNT(*) FILTER (WHERE et.status = 'completed') as completed_count,
        COUNT(*) FILTER (WHERE et.status = 'completed' AND et.start_time > NOW() - INTERVAL '7 days') as completed_this_week,
        SUM(et.total_miles) FILTER (WHERE et.status = 'completed' AND et.start_time > NOW() - INTERVAL '7 days') as miles_this_week,
        AVG(et.calculated_mpg) FILTER (WHERE et.calculated_mpg IS NOT NULL AND et.start_time > NOW() - INTERVAL '30 days') as avg_mpg_30d
      FROM eld_trips et
      JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      WHERE ec.user_id = ${userId}
    `;

    return Response.json({
      success: true,
      trips: trips.map(t => ({
        id: t.id,
        vehicleId: t.eld_vehicle_id,
        vehicleName: t.vehicle_name,
        truckProfileId: t.truck_profile_id,
        truckNickname: t.truck_nickname,
        provider: t.provider,
        loadAnalysisId: t.load_analysis_id,
        status: t.status,
        startTime: t.start_time,
        endTime: t.end_time,
        startLocation: {
          lat: parseFloat(t.start_lat),
          lng: parseFloat(t.start_lng),
          address: t.start_address
        },
        endLocation: t.end_lat ? {
          lat: parseFloat(t.end_lat),
          lng: parseFloat(t.end_lng),
          address: t.end_address
        } : null,
        metrics: {
          totalMiles: t.total_miles ? parseFloat(t.total_miles) : null,
          totalHours: t.total_hours ? parseFloat(t.total_hours) : null,
          calculatedFuelGallons: t.calculated_fuel_gallons ? parseFloat(t.calculated_fuel_gallons) : null,
          calculatedMpg: t.calculated_mpg ? parseFloat(t.calculated_mpg) : null
        },
        linkedPrediction: t.load_analysis_id ? {
          rateOffered: t.rate_offered ? parseFloat(t.rate_offered) : null,
          predictedProfit: t.predicted_profit ? parseFloat(t.predicted_profit) : null,
          destination: t.destination_address
        } : null,
        autoCompleted: t.auto_completed
      })),
      stats: {
        inProgress: parseInt(stats[0]?.in_progress_count) || 0,
        completed: parseInt(stats[0]?.completed_count) || 0,
        completedThisWeek: parseInt(stats[0]?.completed_this_week) || 0,
        milesThisWeek: parseFloat(stats[0]?.miles_this_week) || 0,
        avgMpg30d: stats[0]?.avg_mpg_30d ? parseFloat(stats[0].avg_mpg_30d).toFixed(1) : null
      },
      pagination: {
        limit,
        offset,
        hasMore: trips.length === limit
      }
    });

  } catch (error) {
    console.error("ELD trips fetch error:", error);
    return Response.json(
      { error: "Failed to fetch trips", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    // Support both cron and user auth
    const authHeader = request.headers.get('Authorization');
    const cronSecret = process.env.CRON_SECRET;

    let isAuthorized = false;
    let userId = null;

    if (authHeader === `Bearer ${cronSecret}` && cronSecret) {
      isAuthorized = true;
    } else {
      const { auth } = await import("@/auth");
      const session = await auth();
      if (session?.user?.id) {
        isAuthorized = true;
        userId = session.user.id;
      }
    }

    if (!isAuthorized) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { vehicleId, detectHistorical, startDate, endDate } = body;

    const tripService = new TripDetectionService();
    let results;

    if (detectHistorical && vehicleId && startDate && endDate) {
      // Detect historical trips for a specific vehicle
      results = await tripService.detectHistoricalTrips(
        vehicleId,
        new Date(startDate),
        new Date(endDate)
      );
    } else if (vehicleId) {
      // Detect trips for specific vehicle
      const vehicle = await sql`
        SELECT ev.*, ec.user_id
        FROM eld_vehicles ev
        JOIN eld_connections ec ON ev.eld_connection_id = ec.id
        WHERE ev.id = ${vehicleId}::uuid
        ${userId ? sql`AND ec.user_id = ${userId}` : sql``}
      `;

      if (vehicle.length === 0) {
        return Response.json({ error: "Vehicle not found" }, { status: 404 });
      }

      results = await tripService.detectTripsForVehicle(vehicle[0]);
    } else {
      // Detect trips for all vehicles (cron or all user vehicles)
      if (userId) {
        // Only user's vehicles
        const vehicles = await sql`
          SELECT ev.*, ec.user_id
          FROM eld_vehicles ev
          JOIN eld_connections ec ON ev.eld_connection_id = ec.id
          WHERE ec.user_id = ${userId}
          AND ev.is_mapped = true
          AND ec.status = 'active'
        `;

        results = { vehiclesProcessed: vehicles.length, tripsStarted: 0, tripsEnded: 0 };

        for (const vehicle of vehicles) {
          const vResult = await tripService.detectTripsForVehicle(vehicle);
          results.tripsStarted += vResult.tripsStarted;
          results.tripsEnded += vResult.tripsEnded;
        }
      } else {
        // All vehicles (cron job)
        results = await tripService.detectTripsForAllVehicles();
      }
    }

    return Response.json({
      success: true,
      message: "Trip detection completed",
      results
    });

  } catch (error) {
    console.error("Trip detection error:", error);
    return Response.json(
      { error: "Trip detection failed", details: error.message },
      { status: 500 }
    );
  }
}
