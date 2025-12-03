/**
 * Corridor Stats API Endpoint
 * Story 4.5: Get Corridor Stats API
 *
 * GET /api/ai/network/corridors - Fetch network intelligence for a corridor
 *
 * Query params:
 * - origin_region: Origin region identifier
 * - destination_region: Destination region identifier
 * - truck_class: Optional filter by truck class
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

    const url = new URL(request.url);
    const originRegion = url.searchParams.get("origin_region");
    const destRegion = url.searchParams.get("destination_region");
    const truckClass = url.searchParams.get("truck_class");

    if (!originRegion || !destRegion) {
      // Return empty/default corridor data if params not provided
      return Response.json({
        success: true,
        data: {
          corridor_id: "unknown",
          has_data: false,
          data_density: "SPARSE",
          trip_count: 0,
          message: "origin_region and destination_region query parameters are recommended for accurate corridor data"
        },
      });
    }

    // Get corridor stats
    const corridorResult = await sql`
      SELECT * FROM network_corridor_stats
      WHERE origin_region = ${originRegion}
      AND destination_region = ${destRegion}
    `;

    if (corridorResult.length === 0) {
      // No network data for this corridor
      return Response.json({
        success: true,
        data: {
          corridor_id: `${originRegion}_to_${destRegion}`,
          has_data: false,
          data_density: "SPARSE",
          trip_count: 0,
          message: "No network data available for this corridor yet",
        },
      });
    }

    const corridor = corridorResult[0];

    // Parse JSON fields
    const statsByClass = typeof corridor.stats_by_class === "string"
      ? JSON.parse(corridor.stats_by_class)
      : corridor.stats_by_class || [];

    const seasonalFactors = typeof corridor.seasonal_factors === "string"
      ? JSON.parse(corridor.seasonal_factors)
      : corridor.seasonal_factors || [];

    // Filter by truck class if specified
    let classStats = null;
    if (truckClass) {
      classStats = statsByClass.find((s) => s.truck_class === truckClass);
    }

    // Get current season
    const month = new Date().getMonth() + 1;
    const currentSeason = getSeason(month);
    const currentSeasonStats = seasonalFactors.find((s) => s.season === currentSeason);

    // Calculate confidence based on data density
    const confidence = calculateConfidence(corridor.data_density, corridor.trip_count);

    return Response.json({
      success: true,
      data: {
        corridor_id: `${originRegion}_to_${destRegion}`,
        origin_region: originRegion,
        destination_region: destRegion,
        has_data: true,

        // Core stats
        trip_count: corridor.trip_count,
        avg_mpg: parseFloat(corridor.avg_mpg) || 0,
        std_dev_mpg: parseFloat(corridor.std_dev_mpg) || 0,
        avg_prediction_accuracy: parseFloat(corridor.avg_prediction_accuracy) || 0,

        // Data quality
        data_density: corridor.data_density,
        confidence: confidence,
        last_updated: corridor.last_updated,

        // Breakdown by truck class
        by_truck_class: statsByClass,
        selected_class_stats: classStats,

        // Seasonal patterns
        seasonal_factors: seasonalFactors,
        current_season: {
          season: currentSeason,
          stats: currentSeasonStats,
        },

        // Actionable insights
        insights: generateInsights(corridor, currentSeasonStats, classStats),
      },
    });

  } catch (error) {
    console.error("Corridor stats error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

/**
 * Get season from month
 */
function getSeason(month) {
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "fall";
  return "winter";
}

/**
 * Calculate confidence score from data density
 */
function calculateConfidence(dataDensity, tripCount) {
  const baseConfidence = {
    HIGH: 0.9,
    MEDIUM: 0.7,
    LOW: 0.5,
    SPARSE: 0.3,
  };

  let confidence = baseConfidence[dataDensity] || 0.3;

  // Adjust based on actual trip count
  if (tripCount >= 200) confidence = Math.min(0.95, confidence + 0.05);
  if (tripCount >= 500) confidence = Math.min(0.98, confidence + 0.03);

  return Math.round(confidence * 100) / 100;
}

/**
 * Generate actionable insights from corridor data
 */
function generateInsights(corridor, seasonStats, classStats) {
  const insights = [];

  // Trip count insight
  if (corridor.trip_count >= 100) {
    insights.push({
      type: "data_quality",
      message: `Strong data: ${corridor.trip_count} drivers have shared data for this route`,
      sentiment: "positive",
    });
  } else if (corridor.trip_count >= 20) {
    insights.push({
      type: "data_quality",
      message: `${corridor.trip_count} drivers have contributed to this corridor's intelligence`,
      sentiment: "neutral",
    });
  } else {
    insights.push({
      type: "data_quality",
      message: "Limited network data for this route",
      sentiment: "caution",
    });
  }

  // Prediction accuracy insight
  const accuracy = parseFloat(corridor.avg_prediction_accuracy) || 0;
  if (accuracy >= 85) {
    insights.push({
      type: "accuracy",
      message: `Network predictions are ${accuracy.toFixed(0)}% accurate on this corridor`,
      sentiment: "positive",
    });
  } else if (accuracy >= 70) {
    insights.push({
      type: "accuracy",
      message: `Network predictions have ${accuracy.toFixed(0)}% accuracy here`,
      sentiment: "neutral",
    });
  }

  // Seasonal insight
  if (seasonStats) {
    const seasonMpg = parseFloat(seasonStats.avg_mpg) || 0;
    const avgMpg = parseFloat(corridor.avg_mpg) || 0;

    if (avgMpg > 0) {
      const seasonalDiff = ((seasonMpg - avgMpg) / avgMpg) * 100;

      if (Math.abs(seasonalDiff) >= 5) {
        const better = seasonalDiff > 0;
        insights.push({
          type: "seasonal",
          message: `Current season shows ${Math.abs(seasonalDiff).toFixed(0)}% ${better ? "better" : "worse"} MPG than average`,
          sentiment: better ? "positive" : "caution",
        });
      }
    }
  }

  // MPG variability insight
  const stdDev = parseFloat(corridor.std_dev_mpg) || 0;
  const avgMpg = parseFloat(corridor.avg_mpg) || 0;

  if (avgMpg > 0) {
    const cv = (stdDev / avgMpg) * 100; // Coefficient of variation

    if (cv > 15) {
      insights.push({
        type: "variability",
        message: "High variability in fuel efficiency on this route - conditions matter",
        sentiment: "caution",
      });
    } else if (cv < 5) {
      insights.push({
        type: "variability",
        message: "Consistent fuel efficiency reported on this route",
        sentiment: "positive",
      });
    }
  }

  return insights;
}

/**
 * GET /api/ai/network/corridors/popular - Get popular corridors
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

    const body = await request.json();
    const { action } = body;

    if (action === "get_popular") {
      // Get most popular corridors
      const popular = await sql`
        SELECT
          origin_region,
          destination_region,
          trip_count,
          avg_mpg,
          data_density
        FROM network_corridor_stats
        WHERE data_density IN ('HIGH', 'MEDIUM')
        ORDER BY trip_count DESC
        LIMIT 20
      `;

      return Response.json({
        success: true,
        data: popular.map((c) => ({
          corridor_id: `${c.origin_region}_to_${c.destination_region}`,
          origin_region: c.origin_region,
          destination_region: c.destination_region,
          trip_count: c.trip_count,
          avg_mpg: parseFloat(c.avg_mpg) || 0,
          data_density: c.data_density,
        })),
      });
    }

    if (action === "search_nearby") {
      const { lat, lng, radius_degrees = 2 } = body;

      if (!lat || !lng) {
        return Response.json(
          { success: false, error: { code: "VALIDATION_ERROR", message: "lat and lng required" } },
          { status: 400 }
        );
      }

      // Find corridors near the given location
      // This is simplified - would use PostGIS in production
      const nearbyResult = await sql`
        SELECT DISTINCT
          origin_region,
          destination_region,
          trip_count,
          avg_mpg,
          data_density
        FROM network_corridor_stats
        WHERE trip_count >= 5
        ORDER BY trip_count DESC
        LIMIT 10
      `;

      return Response.json({
        success: true,
        data: nearbyResult,
      });
    }

    return Response.json(
      { success: false, error: { code: "INVALID_ACTION", message: "Unknown action" } },
      { status: 400 }
    );

  } catch (error) {
    console.error("Corridor action error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}
