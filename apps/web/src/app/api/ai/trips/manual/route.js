/**
 * Manual Trip Logging API Endpoint
 * Allows users to log completed trips without a prior prediction
 *
 * POST /api/ai/trips/manual - Submit a manual trip entry
 * GET /api/ai/trips/manual - Get recent manual trips
 *
 * This enables AI learning even without ELD integration.
 * Creates a synthetic load_analysis record and triggers driver model retraining.
 */

import sql from "@/app/api/utils/sql";
import { PersonalizationEngine } from "@/services/prediction/PersonalizationEngine.js";
import { DataQualityService } from "@/services/ai/DataQualityService.js";

const dataQualityService = new DataQualityService();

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

    const authUserId = session.user.id;
    const body = await request.json();

    // Get internal user ID
    const userResult = await sql`
      SELECT id FROM users WHERE auth_user_id = ${authUserId}
    `;

    if (userResult.length === 0) {
      return Response.json(
        { success: false, error: { code: "USER_NOT_FOUND", message: "User profile not found" } },
        { status: 404 }
      );
    }

    const userId = userResult[0].id;

    // Validate required fields
    const {
      truck_id,
      origin_address,
      destination_address,
      route_miles,
      load_weight_lbs,
      actual_fuel_gallons,
      actual_fuel_cost,
      actual_revenue,
      actual_time_hours,
      trip_date,
      notes,
      context_tags,
    } = body;

    // Required field validation
    if (!truck_id) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "truck_id is required" } },
        { status: 400 }
      );
    }

    if (!origin_address || !destination_address) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Origin and destination addresses are required" } },
        { status: 400 }
      );
    }

    if (!route_miles || route_miles <= 0) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Valid route miles is required" } },
        { status: 400 }
      );
    }

    if (!actual_fuel_gallons || actual_fuel_gallons <= 0) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Valid fuel gallons is required" } },
        { status: 400 }
      );
    }

    if (!actual_fuel_cost || actual_fuel_cost <= 0) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Valid fuel cost is required" } },
        { status: 400 }
      );
    }

    if (!actual_revenue || actual_revenue <= 0) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Valid revenue is required" } },
        { status: 400 }
      );
    }

    // Verify truck belongs to user
    const truckResult = await sql`
      SELECT id, mpg_loaded, type FROM truck_profiles
      WHERE id = ${truck_id} AND user_id = ${userId}
    `;

    if (truckResult.length === 0) {
      return Response.json(
        { success: false, error: { code: "TRUCK_NOT_FOUND", message: "Truck not found or access denied" } },
        { status: 404 }
      );
    }

    const truck = truckResult[0];

    // Calculate derived values
    const actualMpg = route_miles / actual_fuel_gallons;
    const actualProfit = actual_revenue - actual_fuel_cost;

    // Run data quality check
    const qualityResult = dataQualityService.assessQuality({
      actual_fuel_gallons,
      actual_fuel_cost,
      actual_revenue,
      actual_time_hours: actual_time_hours || (route_miles / 55), // Estimate if not provided
      route_miles,
      load_weight_lbs: load_weight_lbs || 40000, // Default weight
      predicted_fuel_gallons: route_miles / (truck.mpg_loaded || 6.5),
      predicted_profit: actual_revenue - (route_miles / (truck.mpg_loaded || 6.5) * 3.50),
      predicted_time_hours: route_miles / 55,
      context_tags: context_tags || [],
    });

    // Create a synthetic load_analysis record (marked as manual entry)
    const loadAnalysisResult = await sql`
      INSERT INTO load_analyses (
        user_id,
        truck_id,
        origin_address,
        destination_address,
        load_weight_lbs,
        rate_offered,
        route_miles,
        predicted_fuel_gallons,
        predicted_fuel_cost,
        predicted_time_hours,
        predicted_profit,
        confidence_score,
        recommendation,
        user_decision,
        decision_at,
        is_manual_entry,
        manual_entry_date,
        created_at
      ) VALUES (
        ${authUserId},
        ${truck_id},
        ${origin_address},
        ${destination_address},
        ${load_weight_lbs || 40000},
        ${actual_revenue},
        ${route_miles},
        ${actual_fuel_gallons},
        ${actual_fuel_cost},
        ${actual_time_hours || (route_miles / 55)},
        ${actualProfit},
        ${1.0},
        'TAKE',
        'COMPLETED',
        ${trip_date ? new Date(trip_date) : new Date()},
        true,
        ${trip_date ? new Date(trip_date) : new Date()},
        NOW()
      )
      RETURNING id
    `;

    const loadAnalysisId = loadAnalysisResult[0].id;

    // Create trip completion record
    const completionResult = await sql`
      INSERT INTO trip_completions (
        load_analysis_id,
        user_id,
        actual_fuel_gallons,
        actual_fuel_cost,
        actual_revenue,
        actual_time_hours,
        actual_profit,
        fuel_variance_pct,
        profit_variance,
        data_quality_score,
        driver_notes,
        conditions,
        flagged_for_review,
        completed_at
      ) VALUES (
        ${loadAnalysisId},
        ${authUserId},
        ${actual_fuel_gallons},
        ${actual_fuel_cost},
        ${actual_revenue},
        ${actual_time_hours || (route_miles / 55)},
        ${actualProfit},
        ${0},
        ${0},
        ${qualityResult.score},
        ${notes || null},
        ${JSON.stringify({ context_tags: context_tags || [], manual_entry: true })},
        ${qualityResult.flagged},
        ${trip_date ? new Date(trip_date) : new Date()}
      )
      RETURNING id
    `;

    const completionId = completionResult[0].id;

    // Trigger model retraining if quality is acceptable
    let learningResult = null;
    if (qualityResult.score >= 0.5) {
      learningResult = await triggerRetraining(authUserId);
    }

    return Response.json({
      success: true,
      data: {
        load_analysis_id: loadAnalysisId,
        completion_id: completionId,
        trip: {
          origin: origin_address,
          destination: destination_address,
          miles: route_miles,
          fuel_gallons: actual_fuel_gallons,
          fuel_cost: actual_fuel_cost,
          revenue: actual_revenue,
          profit: actualProfit,
          mpg: actualMpg,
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
    console.error("Manual trip logging error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

/**
 * GET - List user's manual trip entries
 */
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
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 100);
    const offset = parseInt(url.searchParams.get("offset") || "0");

    const trips = await sql`
      SELECT
        la.id as load_analysis_id,
        tc.id as completion_id,
        la.origin_address,
        la.destination_address,
        la.route_miles,
        la.load_weight_lbs,
        tc.actual_fuel_gallons,
        tc.actual_fuel_cost,
        tc.actual_revenue,
        tc.actual_profit,
        tc.actual_time_hours,
        tc.data_quality_score,
        tc.driver_notes,
        tc.completed_at,
        tp.nickname as truck_nickname,
        tp.make as truck_make,
        tp.model as truck_model
      FROM load_analyses la
      JOIN trip_completions tc ON tc.load_analysis_id = la.id
      JOIN truck_profiles tp ON la.truck_id = tp.id
      WHERE la.user_id = ${userId}
      AND la.is_manual_entry = true
      ORDER BY tc.completed_at DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;

    const countResult = await sql`
      SELECT COUNT(*) as total
      FROM load_analyses la
      WHERE la.user_id = ${userId}
      AND la.is_manual_entry = true
    `;

    return Response.json({
      success: true,
      data: trips,
      pagination: {
        total: parseInt(countResult[0].total),
        limit,
        offset,
        has_more: offset + trips.length < parseInt(countResult[0].total),
      },
    });

  } catch (error) {
    console.error("Manual trips list error:", error);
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
      JOIN load_analyses la ON tc.load_analysis_id = la.id
      JOIN truck_profiles tp ON la.truck_id = tp.id
      WHERE la.user_id = ${userId}
      AND tc.data_quality_score >= 0.5
      ORDER BY tc.completed_at DESC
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
          trips_completed = ${completions.length},
          model_version = model_version + 1,
          last_trained_at = NOW(),
          updated_at = NOW()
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
          trips_completed,
          model_version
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
