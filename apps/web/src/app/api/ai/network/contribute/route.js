/**
 * Network Contribution API Endpoint
 * Story 4.3: Network Contribution API
 *
 * POST /api/ai/network/contribute - Contribute anonymized trip data to network
 *
 * Process:
 * 1. Validate user opt-in preference
 * 2. Anonymize trip data
 * 3. Check k-anonymity
 * 4. Either contribute directly or queue for later
 * 5. Trigger corridor stats aggregation
 */

import sql from "@/app/api/utils/sql";
import { AnonymizationService } from "@/services/anonymization/AnonymizationService.js";
import { KAnonymityService } from "@/services/anonymization/KAnonymityService.js";

const anonymizationService = new AnonymizationService();
const kAnonymityService = new KAnonymityService();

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
    const { trip_completion_id } = body;

    if (!trip_completion_id) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "trip_completion_id is required" } },
        { status: 400 }
      );
    }

    // Check user's network contribution preference
    const userResult = await sql`
      SELECT network_contribution_enabled FROM users
      WHERE auth_user_id = ${userId}
    `;

    if (userResult.length === 0) {
      return Response.json(
        { success: false, error: { code: "USER_NOT_FOUND", message: "User not found" } },
        { status: 404 }
      );
    }

    const networkEnabled = userResult[0].network_contribution_enabled !== false; // Default to true

    if (!networkEnabled) {
      return Response.json({
        success: true,
        contributed: false,
        reason: "Network contribution is disabled for this user",
      });
    }

    // Get trip completion with prediction and truck data
    const tripResult = await sql`
      SELECT
        tc.*,
        la.origin_lat,
        la.origin_lng,
        la.origin_address,
        la.destination_lat,
        la.destination_lng,
        la.destination_address,
        la.load_weight_lbs,
        la.route_miles,
        la.route_elevation_gain_ft,
        la.predicted_fuel_gallons,
        la.predicted_profit,
        la.corridor_id,
        tp.type as truck_type,
        tp.year as truck_year
      FROM trip_completions tc
      JOIN load_analyses la ON tc.prediction_id = la.id
      JOIN truck_profiles tp ON la.truck_id = tp.id
      WHERE tc.id = ${trip_completion_id}
      AND tc.user_id = ${userId}
    `;

    if (tripResult.length === 0) {
      return Response.json(
        { success: false, error: { code: "NOT_FOUND", message: "Trip completion not found" } },
        { status: 404 }
      );
    }

    const tripCompletion = tripResult[0];

    // Check if already contributed
    const existingContribution = await sql`
      SELECT id FROM network_trip_pool
      WHERE trip_completion_id = ${trip_completion_id}
    `;

    if (existingContribution.length > 0) {
      return Response.json({
        success: true,
        contributed: false,
        reason: "Trip already contributed to network",
      });
    }

    // Check data quality - only contribute quality data
    if (tripCompletion.data_quality_score < 0.5) {
      return Response.json({
        success: true,
        contributed: false,
        reason: "Data quality score too low for network contribution",
        quality_score: tripCompletion.data_quality_score,
      });
    }

    // Anonymize the data
    const truck = {
      type: tripCompletion.truck_type,
      year: tripCompletion.truck_year,
    };

    const prediction = {
      origin_lat: tripCompletion.origin_lat,
      origin_lng: tripCompletion.origin_lng,
      destination_lat: tripCompletion.destination_lat,
      destination_lng: tripCompletion.destination_lng,
      load_weight_lbs: tripCompletion.load_weight_lbs,
      route_miles: tripCompletion.route_miles,
      route_elevation_gain_ft: tripCompletion.route_elevation_gain_ft,
      predicted_fuel_gallons: tripCompletion.predicted_fuel_gallons,
    };

    const anonymizationResult = anonymizationService.anonymize(tripCompletion, truck, prediction);

    if (!anonymizationResult.success) {
      return Response.json({
        success: false,
        error: { code: "ANONYMIZATION_ERROR", message: anonymizationResult.error },
      }, { status: 500 });
    }

    const anonymizedData = anonymizationResult.anonymized;

    // Check k-anonymity
    const kAnonymityResult = await kAnonymityService.canContribute(anonymizedData);

    if (kAnonymityResult.canContribute) {
      // Contribute directly to network pool
      await sql`
        INSERT INTO network_trip_pool (
          trip_completion_id,
          origin_region,
          destination_region,
          corridor_id,
          truck_class,
          weight_bucket,
          time_bucket,
          season,
          day_of_week,
          actual_mpg,
          actual_fuel_gallons,
          route_miles,
          elevation_gain_ft,
          data_quality_score,
          prediction_accuracy,
          contributed_at
        ) VALUES (
          ${trip_completion_id},
          ${anonymizedData.origin_region},
          ${anonymizedData.destination_region},
          ${anonymizedData.corridor_id},
          ${anonymizedData.truck_class},
          ${anonymizedData.weight_bucket},
          ${anonymizedData.time_bucket},
          ${anonymizedData.season},
          ${anonymizedData.day_of_week},
          ${anonymizedData.actual_mpg},
          ${anonymizedData.actual_fuel_gallons},
          ${anonymizedData.route_miles},
          ${anonymizedData.elevation_gain_ft},
          ${anonymizedData.data_quality_score},
          ${anonymizedData.prediction_accuracy},
          NOW()
        )
      `;

      // Mark trip as contributed
      await sql`
        UPDATE trip_completions
        SET network_contributed = true, network_contributed_at = NOW()
        WHERE id = ${trip_completion_id}
      `;

      // Trigger corridor stats aggregation (async)
      triggerCorridorAggregation(anonymizedData.corridor_id).catch(console.error);

      // Check and release any pending contributions
      const releaseResult = await kAnonymityService.releasePendingTrips(
        kAnonymityService.buildCombinationKey(anonymizedData)
      );

      if (releaseResult.ready && releaseResult.records?.length > 0) {
        // Contribute pending records
        await contributePendingRecords(releaseResult.records);
      }

      return Response.json({
        success: true,
        contributed: true,
        anonymized_region: anonymizedData.corridor_id,
        similar_count: kAnonymityResult.similar_count,
        released_pending: releaseResult.ready ? releaseResult.count : 0,
      });
    } else {
      // Queue for later contribution
      await kAnonymityService.addToPendingQueue(anonymizedData, trip_completion_id);

      return Response.json({
        success: true,
        contributed: false,
        queued: true,
        reason: kAnonymityResult.reason,
        similar_count: kAnonymityResult.similar_count,
        needed_for_anonymity: KAnonymityService.K_THRESHOLD - kAnonymityResult.total_count - 1,
      });
    }

  } catch (error) {
    console.error("Network contribution error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

/**
 * Contribute pending records that now meet k-anonymity
 */
async function contributePendingRecords(records) {
  const pendingIds = [];

  for (const record of records) {
    const data = record.anonymized_data;

    try {
      await sql`
        INSERT INTO network_trip_pool (
          trip_completion_id,
          origin_region,
          destination_region,
          corridor_id,
          truck_class,
          weight_bucket,
          time_bucket,
          season,
          day_of_week,
          actual_mpg,
          actual_fuel_gallons,
          route_miles,
          elevation_gain_ft,
          data_quality_score,
          prediction_accuracy,
          contributed_at
        ) VALUES (
          ${record.trip_completion_id},
          ${data.origin_region},
          ${data.destination_region},
          ${data.corridor_id},
          ${data.truck_class},
          ${data.weight_bucket},
          ${data.time_bucket},
          ${data.season},
          ${data.day_of_week},
          ${data.actual_mpg},
          ${data.actual_fuel_gallons},
          ${data.route_miles},
          ${data.elevation_gain_ft},
          ${data.data_quality_score},
          ${data.prediction_accuracy},
          NOW()
        )
        ON CONFLICT (trip_completion_id) DO NOTHING
      `;

      // Mark trip as contributed
      await sql`
        UPDATE trip_completions
        SET network_contributed = true, network_contributed_at = NOW()
        WHERE id = ${record.trip_completion_id}
      `;

      pendingIds.push(record.id);
    } catch (error) {
      console.error("Error contributing pending record:", error);
    }
  }

  // Mark pending records as contributed
  if (pendingIds.length > 0) {
    await kAnonymityService.markAsContributed(pendingIds);
  }
}

/**
 * Trigger corridor stats aggregation
 */
async function triggerCorridorAggregation(corridorId) {
  const [originRegion, , destRegion] = corridorId.split("_");

  // Get aggregated stats for this corridor
  const statsResult = await sql`
    SELECT
      COUNT(*) as trip_count,
      AVG(actual_mpg) as avg_mpg,
      STDDEV(actual_mpg) as std_dev_mpg,
      AVG(prediction_accuracy) as avg_accuracy,
      MIN(contributed_at) as first_contribution,
      MAX(contributed_at) as last_contribution
    FROM network_trip_pool
    WHERE origin_region = ${originRegion}
    AND destination_region = ${destRegion}
  `;

  const stats = statsResult[0];

  // Get stats by truck class
  const byClassResult = await sql`
    SELECT
      truck_class,
      COUNT(*) as count,
      AVG(actual_mpg) as avg_mpg
    FROM network_trip_pool
    WHERE origin_region = ${originRegion}
    AND destination_region = ${destRegion}
    GROUP BY truck_class
  `;

  // Get seasonal factors
  const seasonalResult = await sql`
    SELECT
      season,
      AVG(actual_mpg) as avg_mpg,
      COUNT(*) as count
    FROM network_trip_pool
    WHERE origin_region = ${originRegion}
    AND destination_region = ${destRegion}
    GROUP BY season
  `;

  // Determine data density
  const tripCount = parseInt(stats.trip_count || 0);
  let dataDensity = "SPARSE";
  if (tripCount >= 100) dataDensity = "HIGH";
  else if (tripCount >= 20) dataDensity = "MEDIUM";
  else if (tripCount >= 5) dataDensity = "LOW";

  // Upsert corridor stats
  await sql`
    INSERT INTO network_corridor_stats (
      origin_region,
      destination_region,
      trip_count,
      avg_mpg,
      std_dev_mpg,
      avg_prediction_accuracy,
      stats_by_class,
      seasonal_factors,
      data_density,
      last_updated
    ) VALUES (
      ${originRegion},
      ${destRegion},
      ${tripCount},
      ${stats.avg_mpg || 0},
      ${stats.std_dev_mpg || 0},
      ${stats.avg_accuracy || 0},
      ${JSON.stringify(byClassResult)},
      ${JSON.stringify(seasonalResult)},
      ${dataDensity},
      NOW()
    )
    ON CONFLICT (origin_region, destination_region)
    DO UPDATE SET
      trip_count = EXCLUDED.trip_count,
      avg_mpg = EXCLUDED.avg_mpg,
      std_dev_mpg = EXCLUDED.std_dev_mpg,
      avg_prediction_accuracy = EXCLUDED.avg_prediction_accuracy,
      stats_by_class = EXCLUDED.stats_by_class,
      seasonal_factors = EXCLUDED.seasonal_factors,
      data_density = EXCLUDED.data_density,
      last_updated = EXCLUDED.last_updated
  `;
}
