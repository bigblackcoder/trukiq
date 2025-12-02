/**
 * Trip Completion API Endpoint
 * Story 3.2: Trip Completion API Endpoint
 *
 * POST /api/ai/trips/complete - Submit actual trip results
 *
 * Processes completed trips:
 * - Validates input data
 * - Calculates actual profit and variance from prediction
 * - Assigns data quality score
 * - Creates trip_completion record
 * - Triggers driver model retraining
 */

import sql from "@/app/api/utils/sql";
import { PersonalizationEngine } from "@/services/prediction/PersonalizationEngine.js";
import { DataQualityService } from "@/services/ai/DataQualityService.js";

const dataQualityService = new DataQualityService();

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

    // Validate required fields
    const {
      prediction_id,
      actual_fuel_gallons,
      actual_fuel_cost,
      actual_revenue,
      actual_time_hours,
      notes,
      context_tags,
    } = body;

    if (!prediction_id) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "prediction_id is required" } },
        { status: 400 }
      );
    }

    if (!actual_fuel_gallons || actual_fuel_gallons <= 0) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Valid actual_fuel_gallons is required" } },
        { status: 400 }
      );
    }

    if (!actual_fuel_cost || actual_fuel_cost <= 0) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Valid actual_fuel_cost is required" } },
        { status: 400 }
      );
    }

    if (!actual_revenue || actual_revenue <= 0) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Valid actual_revenue is required" } },
        { status: 400 }
      );
    }

    if (!actual_time_hours || actual_time_hours <= 0) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Valid actual_time_hours is required" } },
        { status: 400 }
      );
    }

    // Verify prediction exists and belongs to user
    const predictionResult = await sql`
      SELECT la.*, tp.mpg_loaded as truck_mpg
      FROM load_analyses la
      JOIN truck_profiles tp ON la.truck_id = tp.id
      WHERE la.id = ${prediction_id}
      AND la.user_id = ${userId}
    `;

    if (predictionResult.length === 0) {
      return Response.json(
        { success: false, error: { code: "NOT_FOUND", message: "Prediction not found or access denied" } },
        { status: 404 }
      );
    }

    const prediction = predictionResult[0];

    // Check if trip already completed
    const existingCompletion = await sql`
      SELECT id FROM trip_completions WHERE prediction_id = ${prediction_id}
    `;

    if (existingCompletion.length > 0) {
      return Response.json(
        { success: false, error: { code: "ALREADY_COMPLETED", message: "This trip has already been completed" } },
        { status: 400 }
      );
    }

    // Calculate actuals
    const actualMpg = prediction.route_miles / actual_fuel_gallons;
    const actualProfit = actual_revenue - actual_fuel_cost; // Simplified, could add other costs

    // Calculate variances
    const fuelVariancePercent = prediction.predicted_fuel_gallons > 0
      ? ((actual_fuel_gallons - prediction.predicted_fuel_gallons) / prediction.predicted_fuel_gallons) * 100
      : 0;

    const profitVariancePercent = prediction.predicted_profit !== 0
      ? ((actualProfit - prediction.predicted_profit) / Math.abs(prediction.predicted_profit)) * 100
      : 0;

    const timeVariancePercent = prediction.predicted_time_hours > 0
      ? ((actual_time_hours - prediction.predicted_time_hours) / prediction.predicted_time_hours) * 100
      : 0;

    // Run data quality check
    const qualityResult = dataQualityService.assessQuality({
      actual_fuel_gallons,
      actual_fuel_cost,
      actual_revenue,
      actual_time_hours,
      route_miles: prediction.route_miles,
      load_weight_lbs: prediction.load_weight_lbs,
      predicted_fuel_gallons: prediction.predicted_fuel_gallons,
      predicted_profit: prediction.predicted_profit,
      predicted_time_hours: prediction.predicted_time_hours,
      context_tags: context_tags || [],
    });

    // Insert trip completion
    const insertResult = await sql`
      INSERT INTO trip_completions (
        prediction_id,
        user_id,
        actual_fuel_gallons,
        actual_fuel_cost,
        actual_mpg,
        actual_revenue,
        actual_profit,
        actual_time_hours,
        fuel_variance_percent,
        profit_variance_percent,
        time_variance_percent,
        data_quality_score,
        context_tags,
        notes,
        flagged_for_review
      ) VALUES (
        ${prediction_id},
        ${userId},
        ${actual_fuel_gallons},
        ${actual_fuel_cost},
        ${actualMpg},
        ${actual_revenue},
        ${actualProfit},
        ${actual_time_hours},
        ${fuelVariancePercent},
        ${profitVariancePercent},
        ${timeVariancePercent},
        ${qualityResult.score},
        ${JSON.stringify(context_tags || [])},
        ${notes || null},
        ${qualityResult.flagged}
      )
      RETURNING id
    `;

    const completionId = insertResult[0].id;

    // Update prediction user_decision if not already set
    if (!prediction.user_decision) {
      await sql`
        UPDATE load_analyses
        SET user_decision = 'COMPLETED', decision_at = NOW()
        WHERE id = ${prediction_id}
      `;
    }

    // Trigger model retraining (only if quality score is acceptable)
    let learningResult = null;
    if (qualityResult.score >= 0.5) {
      learningResult = await triggerRetraining(userId);
    }

    return Response.json({
      success: true,
      data: {
        completion_id: completionId,
        actual: {
          fuel_gallons: actual_fuel_gallons,
          fuel_cost: actual_fuel_cost,
          mpg: actualMpg,
          revenue: actual_revenue,
          profit: actualProfit,
          time_hours: actual_time_hours,
        },
        predicted: {
          fuel_gallons: prediction.predicted_fuel_gallons,
          fuel_cost: prediction.predicted_fuel_cost,
          profit: prediction.predicted_profit,
          time_hours: prediction.predicted_time_hours,
        },
        variance: {
          fuel_percent: fuelVariancePercent,
          profit_percent: profitVariancePercent,
          time_percent: timeVariancePercent,
        },
        quality: {
          score: qualityResult.score,
          flagged: qualityResult.flagged,
          issues: qualityResult.issues,
        },
        learning: learningResult,
      },
    });

  } catch (error) {
    console.error("Trip completion error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

/**
 * Trigger driver model retraining after trip completion
 */
async function triggerRetraining(userId) {
  try {
    // Get recent completions for this user (last 20)
    const completions = await sql`
      SELECT
        tc.*,
        la.route_miles,
        la.route_elevation_gain_ft,
        la.load_weight_lbs,
        la.corridor_id,
        tp.mpg_loaded as truck_base_mpg
      FROM trip_completions tc
      JOIN load_analyses la ON tc.prediction_id = la.id
      JOIN truck_profiles tp ON la.truck_id = tp.id
      WHERE tc.user_id = ${userId}
      AND tc.data_quality_score >= 0.5
      ORDER BY tc.created_at DESC
      LIMIT 20
    `;

    // Need at least 3 quality trips to retrain
    if (completions.length < 3) {
      return {
        retrained: false,
        reason: "Need at least 3 quality trips for retraining",
        trip_count: completions.length,
      };
    }

    // Get current driver model
    const modelResult = await sql`
      SELECT * FROM driver_models WHERE user_id = ${userId}
    `;

    let currentModel = modelResult.length > 0 ? modelResult[0] : null;

    // Calculate new coefficients using PersonalizationEngine
    const newCoefficients = PersonalizationEngine.retrain(completions);

    if (currentModel) {
      // Update existing model
      await sql`
        UPDATE driver_models
        SET
          efficiency_factor = ${newCoefficients.efficiency_factor},
          grade_sensitivity = ${newCoefficients.grade_sensitivity},
          flat_terrain_adjustment = ${newCoefficients.flat_terrain_adjustment},
          trip_count = ${completions.length},
          version = version + 1,
          last_retrained_at = NOW()
        WHERE user_id = ${userId}
      `;

      return {
        retrained: true,
        trip_count: completions.length,
        new_efficiency_factor: newCoefficients.efficiency_factor,
        previous_efficiency_factor: currentModel.efficiency_factor,
        improvement: ((newCoefficients.efficiency_factor - currentModel.efficiency_factor) / currentModel.efficiency_factor * 100).toFixed(1),
      };
    } else {
      // Create new model
      await sql`
        INSERT INTO driver_models (
          user_id,
          efficiency_factor,
          grade_sensitivity,
          flat_terrain_adjustment,
          trip_count,
          version
        ) VALUES (
          ${userId},
          ${newCoefficients.efficiency_factor},
          ${newCoefficients.grade_sensitivity},
          ${newCoefficients.flat_terrain_adjustment},
          ${completions.length},
          1
        )
      `;

      return {
        retrained: true,
        first_model: true,
        trip_count: completions.length,
        efficiency_factor: newCoefficients.efficiency_factor,
      };
    }

  } catch (error) {
    console.error("Retraining error:", error);
    return {
      retrained: false,
      error: error.message,
    };
  }
}

/**
 * GET - List user's trip completions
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
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 100);
    const offset = parseInt(url.searchParams.get("offset") || "0");

    const completions = await sql`
      SELECT
        tc.*,
        la.origin_address,
        la.destination_address,
        la.route_miles,
        la.predicted_profit,
        la.recommendation
      FROM trip_completions tc
      JOIN load_analyses la ON tc.prediction_id = la.id
      WHERE tc.user_id = ${userId}
      ORDER BY tc.created_at DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;

    const countResult = await sql`
      SELECT COUNT(*) as total FROM trip_completions WHERE user_id = ${userId}
    `;

    return Response.json({
      success: true,
      data: completions,
      pagination: {
        total: parseInt(countResult[0].total),
        limit,
        offset,
        has_more: offset + completions.length < parseInt(countResult[0].total),
      },
    });

  } catch (error) {
    console.error("Trip completions list error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}
