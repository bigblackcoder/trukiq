/**
 * Predictions API Endpoint
 * Story 2.2: Create Prediction API Endpoint
 *
 * POST /api/ai/predictions - Create a new load analysis prediction
 * GET /api/ai/predictions - List user's predictions (with pagination)
 */

import sql from "@/app/api/utils/sql";
import { LocalInferenceEngine } from "@/services/prediction/LocalInferenceEngine.js";
import { RouteService } from "@/services/routes/RouteService.js";

const inferenceEngine = new LocalInferenceEngine();
const routeService = new RouteService();

/**
 * POST - Create a new prediction
 */
export async function POST(request) {
  const startTime = Date.now();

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
    const { truck_id, origin, destination, load_weight_lbs, rate_offered } = body;

    if (!truck_id) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "truck_id is required" } },
        { status: 400 }
      );
    }

    if (!origin?.address && (!origin?.lat || !origin?.lng)) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Origin address or coordinates required" } },
        { status: 400 }
      );
    }

    if (!destination?.address && (!destination?.lat || !destination?.lng)) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Destination address or coordinates required" } },
        { status: 400 }
      );
    }

    // Validate truck belongs to user
    const truckResult = await sql`
      SELECT tp.*, u.id as owner_id
      FROM truck_profiles tp
      JOIN users u ON tp.user_id = u.id
      WHERE tp.id = ${truck_id}
      AND u.auth_user_id = ${userId}
    `;

    if (truckResult.length === 0) {
      return Response.json(
        { success: false, error: { code: "NOT_FOUND", message: "Truck not found or access denied" } },
        { status: 404 }
      );
    }

    const truck = truckResult[0];

    // Get or estimate coordinates if only address provided
    let originCoords = { lat: origin.lat, lng: origin.lng };
    let destCoords = { lat: destination.lat, lng: destination.lng };

    // For MVP, we'll use approximate coordinates from major cities
    // In production, this would call a geocoding API
    if (!originCoords.lat || !originCoords.lng) {
      originCoords = estimateCoordinates(origin.address);
    }
    if (!destCoords.lat || !destCoords.lng) {
      destCoords = estimateCoordinates(destination.address);
    }

    // Get route data
    const routeData = await routeService.getRoute(originCoords, destCoords, truck);

    if (!routeData.success) {
      return Response.json(
        { success: false, error: { code: "ROUTE_ERROR", message: "Could not calculate route" } },
        { status: 400 }
      );
    }

    // Get driver model
    let driverModel = null;
    const driverModelResult = await sql`
      SELECT * FROM driver_models
      WHERE user_id = ${userId}
    `;
    if (driverModelResult.length > 0) {
      driverModel = driverModelResult[0];
    }

    // Get network corridor stats
    let networkCache = null;
    if (routeData.corridor_id) {
      const [originRegion, , destRegion] = routeData.corridor_id.split("_");
      const corridorResult = await sql`
        SELECT * FROM network_corridor_stats
        WHERE origin_region = ${originRegion}
        AND destination_region = ${destRegion}
      `;
      if (corridorResult.length > 0) {
        networkCache = corridorResult[0];
      }
    }

    // Get personal corridor trip count
    let personalCorridorTrips = 0;
    if (routeData.corridor_id) {
      const corridorCountResult = await sql`
        SELECT COUNT(*) as count FROM load_analyses
        WHERE user_id = ${userId}
        AND corridor_id = ${routeData.corridor_id}
      `;
      personalCorridorTrips = parseInt(corridorCountResult[0]?.count || 0);
    }

    // Build route object for inference
    const routeForInference = {
      miles: routeData.miles,
      elevation_gain_ft: routeData.elevation_gain_ft,
      grade_segments: routeData.grade_segments,
      corridor_id: routeData.corridor_id,
      load_weight_lbs: load_weight_lbs || 42000,
    };

    // Run prediction
    const prediction = await inferenceEngine.predict(
      routeForInference,
      truck,
      driverModel,
      networkCache,
      {
        rate_offered: rate_offered || 0,
        fuel_price: body.fuel_price || 3.50,
        personal_corridor_trips: personalCorridorTrips,
        month: new Date().getMonth() + 1,
      }
    );

    if (!prediction.success) {
      return Response.json(
        { success: false, error: { code: "PREDICTION_ERROR", message: prediction.error?.message || "Prediction failed" } },
        { status: 500 }
      );
    }

    // Store prediction in database
    const insertResult = await sql`
      INSERT INTO load_analyses (
        user_id,
        truck_id,
        origin_lat,
        origin_lng,
        origin_address,
        destination_lat,
        destination_lng,
        destination_address,
        load_weight_lbs,
        rate_offered,
        route_miles,
        route_elevation_gain_ft,
        route_grade_segments,
        corridor_id,
        predicted_fuel_gallons,
        predicted_fuel_cost,
        predicted_time_hours,
        predicted_profit,
        confidence_score,
        recommendation,
        reasoning,
        model_version
      ) VALUES (
        ${userId},
        ${truck_id},
        ${originCoords.lat},
        ${originCoords.lng},
        ${origin.address || ''},
        ${destCoords.lat},
        ${destCoords.lng},
        ${destination.address || ''},
        ${load_weight_lbs || 42000},
        ${rate_offered || 0},
        ${routeData.miles},
        ${routeData.elevation_gain_ft},
        ${JSON.stringify(routeData.grade_segments)},
        ${routeData.corridor_id},
        ${prediction.prediction.fuel_gallons},
        ${prediction.prediction.fuel_cost},
        ${prediction.prediction.time_hours},
        ${prediction.prediction.profit},
        ${prediction.prediction.confidence},
        ${prediction.prediction.recommendation},
        ${JSON.stringify(prediction.reasoning)},
        ${prediction.meta.model_version}
      )
      RETURNING id
    `;

    const predictionId = insertResult[0].id;
    const latencyMs = Date.now() - startTime;

    return Response.json({
      success: true,
      data: {
        id: predictionId,
        prediction: prediction.prediction,
        breakdown: prediction.breakdown,
        costs: prediction.costs,
        revenue: prediction.revenue,
        route: prediction.route,
        explanation: prediction.explanation,
        network_insight: prediction.network_insight,
      },
      meta: {
        model_version: prediction.meta.model_version,
        latency_ms: latencyMs,
      },
    });

  } catch (error) {
    console.error("Prediction API error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

/**
 * GET - List user's predictions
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

    const predictions = await sql`
      SELECT
        id,
        truck_id,
        origin_address,
        destination_address,
        load_weight_lbs,
        rate_offered,
        route_miles,
        predicted_profit,
        confidence_score,
        recommendation,
        user_decision,
        created_at
      FROM load_analyses
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;

    const countResult = await sql`
      SELECT COUNT(*) as total FROM load_analyses WHERE user_id = ${userId}
    `;

    return Response.json({
      success: true,
      data: predictions,
      pagination: {
        total: parseInt(countResult[0].total),
        limit,
        offset,
        has_more: offset + predictions.length < parseInt(countResult[0].total),
      },
    });

  } catch (error) {
    console.error("Predictions list error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

/**
 * Estimate coordinates from address (simplified for MVP)
 * In production, use Google Geocoding API or similar
 */
function estimateCoordinates(address) {
  if (!address) return { lat: 39.8283, lng: -98.5795 }; // Center of US

  const addressLower = address.toLowerCase();

  // Major city coordinates
  const cities = {
    chicago: { lat: 41.8781, lng: -87.6298 },
    dallas: { lat: 32.7767, lng: -96.7970 },
    houston: { lat: 29.7604, lng: -95.3698 },
    "los angeles": { lat: 34.0522, lng: -118.2437 },
    la: { lat: 34.0522, lng: -118.2437 },
    atlanta: { lat: 33.7490, lng: -84.3880 },
    phoenix: { lat: 33.4484, lng: -112.0740 },
    denver: { lat: 39.7392, lng: -104.9903 },
    "san antonio": { lat: 29.4241, lng: -98.4936 },
    "san diego": { lat: 32.7157, lng: -117.1611 },
    memphis: { lat: 35.1495, lng: -90.0490 },
    nashville: { lat: 36.1627, lng: -86.7816 },
    indianapolis: { lat: 39.7684, lng: -86.1581 },
    "st louis": { lat: 38.6270, lng: -90.1994 },
    "kansas city": { lat: 39.0997, lng: -94.5786 },
    columbus: { lat: 39.9612, lng: -82.9988 },
    charlotte: { lat: 35.2271, lng: -80.8431 },
    jacksonville: { lat: 30.3322, lng: -81.6557 },
    "el paso": { lat: 31.7619, lng: -106.4850 },
    laredo: { lat: 27.5306, lng: -99.4803 },
    "new york": { lat: 40.7128, lng: -74.0060 },
    philadelphia: { lat: 39.9526, lng: -75.1652 },
    seattle: { lat: 47.6062, lng: -122.3321 },
    miami: { lat: 25.7617, lng: -80.1918 },
    "san francisco": { lat: 37.7749, lng: -122.4194 },
    detroit: { lat: 42.3314, lng: -83.0458 },
    boston: { lat: 42.3601, lng: -71.0589 },
    "las vegas": { lat: 36.1699, lng: -115.1398 },
    portland: { lat: 45.5152, lng: -122.6784 },
    oklahoma: { lat: 35.4676, lng: -97.5164 },
    tucson: { lat: 32.2226, lng: -110.9747 },
    fresno: { lat: 36.7378, lng: -119.7871 },
    sacramento: { lat: 38.5816, lng: -121.4944 },
    austin: { lat: 30.2672, lng: -97.7431 },
    "fort worth": { lat: 32.7555, lng: -97.3308 },
  };

  for (const [city, coords] of Object.entries(cities)) {
    if (addressLower.includes(city)) {
      return coords;
    }
  }

  // Default to center of US if no match
  return { lat: 39.8283, lng: -98.5795 };
}
