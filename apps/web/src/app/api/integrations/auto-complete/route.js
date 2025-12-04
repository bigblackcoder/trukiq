import sql from "@/app/api/utils/sql";

/**
 * Auto Completion API
 * POST: Trigger auto-completion for trips
 * GET: Get completion status and history
 *
 * This is the core "Zero-Entry Trip Tracking" feature.
 */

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
    const { tripId } = body;

    const { AutoCompletionService } = await import("@/services/integrations/AutoCompletionService");
    const completionService = new AutoCompletionService();
    let results;

    if (tripId) {
      // Complete specific trip
      results = await completionService.completeTrip(tripId, userId);
    } else {
      // Process all pending completions
      results = await completionService.processAllPendingCompletions();
    }

    return Response.json({
      success: true,
      message: tripId
        ? `Trip ${tripId} auto-completed`
        : `Auto-completion processed: ${results.completed || 0} trips completed`,
      results
    });

  } catch (error) {
    console.error("Auto-completion error:", error);
    return Response.json(
      { error: "Auto-completion failed", details: error.message },
      { status: 500 }
    );
  }
}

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
    const limit = parseInt(searchParams.get('limit')) || 20;

    // Get recent auto-completions
    const completions = await sql`
      SELECT
        tc.*,
        et.start_time as trip_start,
        et.end_time as trip_end,
        et.total_miles as trip_miles,
        et.calculated_mpg as trip_mpg,
        la.origin_address,
        la.destination_address,
        la.predicted_profit,
        la.predicted_fuel_cost
      FROM trip_completions tc
      LEFT JOIN eld_trips et ON tc.eld_trip_id = et.id
      LEFT JOIN load_analyses la ON tc.load_analysis_id = la.id
      WHERE tc.user_id = ${userId}
      AND tc.data_source = 'eld_auto'
      ORDER BY tc.completed_at DESC
      LIMIT ${limit}
    `;

    // Get summary stats
    const stats = await sql`
      SELECT
        COUNT(*) as total_auto_completions,
        COUNT(*) FILTER (WHERE completed_at > NOW() - INTERVAL '7 days') as completions_this_week,
        AVG(data_quality_score) as avg_quality_score,
        SUM(actual_profit) FILTER (WHERE completed_at > NOW() - INTERVAL '7 days') as profit_this_week,
        AVG(ABS(fuel_variance_pct)) FILTER (WHERE fuel_variance_pct IS NOT NULL) as avg_accuracy_pct
      FROM trip_completions
      WHERE user_id = ${userId}
      AND data_source = 'eld_auto'
    `;

    // Get pending trips (not yet auto-completed)
    const pendingTrips = await sql`
      SELECT COUNT(*) as count
      FROM eld_trips et
      JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      WHERE ec.user_id = ${userId}
      AND et.status = 'completed'
      AND et.auto_completed = true
      AND et.trip_completion_id IS NULL
    `;

    return Response.json({
      success: true,
      completions: completions.map(c => ({
        id: c.id,
        tripId: c.eld_trip_id,
        loadAnalysisId: c.load_analysis_id,
        completedAt: c.completed_at,
        trip: c.trip_start ? {
          startTime: c.trip_start,
          endTime: c.trip_end,
          miles: c.trip_miles ? parseFloat(c.trip_miles) : null,
          mpg: c.trip_mpg ? parseFloat(c.trip_mpg) : null
        } : null,
        route: c.origin_address ? {
          origin: c.origin_address,
          destination: c.destination_address
        } : null,
        actual: {
          fuelGallons: c.actual_fuel_gallons ? parseFloat(c.actual_fuel_gallons) : null,
          fuelCost: c.actual_fuel_cost ? parseFloat(c.actual_fuel_cost) : null,
          revenue: c.actual_revenue ? parseFloat(c.actual_revenue) : null,
          profit: c.actual_profit ? parseFloat(c.actual_profit) : null,
          hours: c.actual_time_hours ? parseFloat(c.actual_time_hours) : null
        },
        predicted: c.predicted_profit ? {
          profit: parseFloat(c.predicted_profit),
          fuelCost: c.predicted_fuel_cost ? parseFloat(c.predicted_fuel_cost) : null
        } : null,
        variance: {
          fuelPct: c.fuel_variance_pct ? parseFloat(c.fuel_variance_pct) : null,
          profit: c.profit_variance ? parseFloat(c.profit_variance) : null
        },
        dataQualityScore: c.data_quality_score ? parseFloat(c.data_quality_score) : null,
        fuelTransactions: c.fuel_transactions || []
      })),
      stats: {
        totalAutoCompletions: parseInt(stats[0]?.total_auto_completions) || 0,
        completionsThisWeek: parseInt(stats[0]?.completions_this_week) || 0,
        avgQualityScore: stats[0]?.avg_quality_score ? parseFloat(stats[0].avg_quality_score).toFixed(2) : null,
        profitThisWeek: stats[0]?.profit_this_week ? parseFloat(stats[0].profit_this_week) : 0,
        avgAccuracyPct: stats[0]?.avg_accuracy_pct ? (100 - parseFloat(stats[0].avg_accuracy_pct)).toFixed(1) : null
      },
      pendingTrips: parseInt(pendingTrips[0]?.count) || 0
    });

  } catch (error) {
    console.error("Auto-completion status error:", error);
    return Response.json(
      { error: "Failed to get auto-completion status", details: error.message },
      { status: 500 }
    );
  }
}
