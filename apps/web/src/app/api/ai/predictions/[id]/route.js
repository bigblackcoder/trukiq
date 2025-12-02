/**
 * Prediction by ID API Endpoint
 * Story 2.3: Get Prediction by ID API
 *
 * GET /api/ai/predictions/:id - Get a specific prediction
 * PATCH /api/ai/predictions/:id - Update prediction (e.g., user decision)
 */

import sql from "@/app/api/utils/sql";

/**
 * GET - Get prediction by ID
 */
export async function GET(request, { params }) {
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
    const { id } = await params;

    const result = await sql`
      SELECT
        la.*,
        tp.nickname as truck_nickname,
        tp.make as truck_make,
        tp.model as truck_model,
        tp.year as truck_year
      FROM load_analyses la
      LEFT JOIN truck_profiles tp ON la.truck_id = tp.id
      WHERE la.id = ${id}
      AND la.user_id = ${userId}
    `;

    if (result.length === 0) {
      return Response.json(
        { success: false, error: { code: "NOT_FOUND", message: "Prediction not found" } },
        { status: 404 }
      );
    }

    const prediction = result[0];

    // Format response
    return Response.json({
      success: true,
      data: {
        id: prediction.id,
        truck: {
          id: prediction.truck_id,
          nickname: prediction.truck_nickname,
          make: prediction.truck_make,
          model: prediction.truck_model,
          year: prediction.truck_year,
        },
        origin: {
          lat: parseFloat(prediction.origin_lat),
          lng: parseFloat(prediction.origin_lng),
          address: prediction.origin_address,
        },
        destination: {
          lat: parseFloat(prediction.destination_lat),
          lng: parseFloat(prediction.destination_lng),
          address: prediction.destination_address,
        },
        load_weight_lbs: prediction.load_weight_lbs,
        rate_offered: parseFloat(prediction.rate_offered),
        route: {
          miles: parseFloat(prediction.route_miles),
          elevation_gain_ft: prediction.route_elevation_gain_ft,
          grade_segments: prediction.route_grade_segments,
          corridor_id: prediction.corridor_id,
        },
        prediction: {
          fuel_gallons: parseFloat(prediction.predicted_fuel_gallons),
          fuel_cost: parseFloat(prediction.predicted_fuel_cost),
          time_hours: parseFloat(prediction.predicted_time_hours),
          profit: parseFloat(prediction.predicted_profit),
          confidence: parseFloat(prediction.confidence_score),
          recommendation: prediction.recommendation,
        },
        reasoning: prediction.reasoning,
        user_decision: prediction.user_decision,
        decision_at: prediction.decision_at,
        model_version: prediction.model_version,
        created_at: prediction.created_at,
      },
    });

  } catch (error) {
    console.error("Get prediction error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

/**
 * PATCH - Update prediction (user decision)
 * Story 2.9: Accept/Reject Load Actions
 */
export async function PATCH(request, { params }) {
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
    const { id } = await params;
    const body = await request.json();

    // Validate user_decision
    const validDecisions = ["ACCEPTED", "REJECTED", "IGNORED"];
    if (body.user_decision && !validDecisions.includes(body.user_decision)) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid user_decision value" } },
        { status: 400 }
      );
    }

    // Check prediction exists and belongs to user
    const existing = await sql`
      SELECT id, user_decision FROM load_analyses
      WHERE id = ${id} AND user_id = ${userId}
    `;

    if (existing.length === 0) {
      return Response.json(
        { success: false, error: { code: "NOT_FOUND", message: "Prediction not found" } },
        { status: 404 }
      );
    }

    // Update prediction
    const updateFields = {};
    if (body.user_decision !== undefined) {
      updateFields.user_decision = body.user_decision;
      updateFields.decision_at = new Date().toISOString();
    }

    const result = await sql`
      UPDATE load_analyses
      SET
        user_decision = ${body.user_decision || existing[0].user_decision},
        decision_at = ${body.user_decision ? new Date().toISOString() : null}
      WHERE id = ${id}
      AND user_id = ${userId}
      RETURNING id, user_decision, decision_at
    `;

    return Response.json({
      success: true,
      data: {
        id: result[0].id,
        user_decision: result[0].user_decision,
        decision_at: result[0].decision_at,
      },
      message: `Load ${body.user_decision?.toLowerCase() || "updated"}`,
    });

  } catch (error) {
    console.error("Update prediction error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}
