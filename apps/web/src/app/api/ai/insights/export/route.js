/**
 * Insights Export API
 * Story 6.8: Export Reports Feature
 *
 * GET /api/ai/insights/export - Export insights data as CSV
 *
 * Query params:
 * - range: 7d, 30d, 90d, 12m, all
 * - format: csv (default), json
 */

import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    // Auth check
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
    const range = url.searchParams.get("range") || "30d";
    const format = url.searchParams.get("format") || "csv";

    // Calculate start date
    const startDate = calculateStartDate(range);

    // Get trip data
    const trips = await sql`
      SELECT
        la.origin_address as origin,
        la.destination_address as destination,
        tc.actual_profit,
        tc.actual_fuel_cost,
        tc.actual_fuel_gallons as actual_mpg,
        tc.actual_profit / NULLIF(la.route_miles, 0) as actual_rate_per_mile,
        la.route_miles as total_miles,
        la.predicted_profit,
        la.predicted_fuel_cost as predicted_fuel,
        la.recommendation,
        la.confidence_score as confidence,
        tc.completed_at as completion_date
      FROM trip_completions tc
      JOIN load_analyses la ON tc.load_analysis_id = la.id
      WHERE la.user_id = ${userId}
        AND tc.completed_at >= ${startDate}::timestamp
      ORDER BY tc.completed_at DESC
    `;

    // Get summary stats
    const stats = await sql`
      SELECT
        COUNT(*) as total_trips,
        COALESCE(SUM(tc.actual_profit), 0) as total_profit,
        COALESCE(AVG(tc.actual_profit), 0) as avg_profit,
        COALESCE(AVG(tc.actual_fuel_gallons), 0) as avg_mpg,
        COALESCE(AVG(tc.actual_profit / NULLIF(la.route_miles, 0)), 0) as avg_rpm,
        COALESCE(SUM(la.route_miles), 0) as total_miles
      FROM trip_completions tc
      JOIN load_analyses la ON tc.load_analysis_id = la.id
      WHERE la.user_id = ${userId}
        AND tc.completed_at >= ${startDate}::timestamp
    `;

    if (format === "json") {
      return Response.json({
        success: true,
        data: {
          summary: stats[0],
          trips: trips,
          exported_at: new Date().toISOString(),
          range: range,
        },
      });
    }

    // Generate CSV
    const csv = generateCSV(trips, stats[0], range);

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="trukiq-report-${range}-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });

  } catch (error) {
    console.error("Export error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

/**
 * Calculate start date based on range
 */
function calculateStartDate(range) {
  const now = new Date();

  switch (range) {
    case "7d":
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    case "30d":
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    case "90d":
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
    case "12m":
      return new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()).toISOString();
    case "all":
    default:
      return new Date("2020-01-01").toISOString();
  }
}

/**
 * Generate CSV content
 */
function generateCSV(trips, summary, range) {
  const lines = [];

  // Header section
  lines.push("TrukIQ Performance Report");
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push(`Period: ${range}`);
  lines.push("");

  // Summary section
  lines.push("=== SUMMARY ===");
  lines.push(`Total Trips,${summary.total_trips}`);
  lines.push(`Total Profit,$${parseFloat(summary.total_profit).toFixed(2)}`);
  lines.push(`Average Profit/Trip,$${parseFloat(summary.avg_profit).toFixed(2)}`);
  lines.push(`Average MPG,${parseFloat(summary.avg_mpg).toFixed(2)}`);
  lines.push(`Average $/Mile,$${parseFloat(summary.avg_rpm).toFixed(2)}`);
  lines.push(`Total Miles,${parseFloat(summary.total_miles).toFixed(0)}`);
  lines.push("");

  // Trip details header
  lines.push("=== TRIP DETAILS ===");
  lines.push("Date,Origin,Destination,Miles,Actual Profit,Predicted Profit,Variance,MPG,$/Mile,Recommendation,Confidence");

  // Trip rows
  for (const trip of trips) {
    const variance = (parseFloat(trip.actual_profit) - parseFloat(trip.predicted_profit)).toFixed(2);
    const date = new Date(trip.completion_date).toLocaleDateString();

    lines.push([
      date,
      `"${trip.origin || ""}"`,
      `"${trip.destination || ""}"`,
      parseFloat(trip.total_miles || 0).toFixed(0),
      `$${parseFloat(trip.actual_profit || 0).toFixed(2)}`,
      `$${parseFloat(trip.predicted_profit || 0).toFixed(2)}`,
      `$${variance}`,
      parseFloat(trip.actual_mpg || 0).toFixed(2),
      `$${parseFloat(trip.actual_rate_per_mile || 0).toFixed(2)}`,
      trip.recommendation || "",
      `${(parseFloat(trip.confidence || 0) * 100).toFixed(0)}%`,
    ].join(","));
  }

  return lines.join("\n");
}
