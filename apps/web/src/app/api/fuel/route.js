import sql from "@/app/api/utils/sql";
import { isDemoDataEnabledServer } from "@/app/api/utils/demoMode";

// Generate fuel management data
function generateFuelManagement(telemetryData, demoEnabled = false) {
  const {
    location_lat,
    location_lng,
    fuel_level,
    fuel_efficiency,
    total_weight,
    speed,
  } = telemetryData;

  // Calculate current fuel stats
  const tankCapacity = 300; // gallons
  const currentFuelGallons = (fuel_level / 100) * tankCapacity;
  const fuelRange = currentFuelGallons * fuel_efficiency;

  // Nearby fuel stations are simulated/demo data in this codebase today.
  // In production we keep demo data off by default.
  const fuelStations = demoEnabled ? [
    {
      name: "Pilot Flying J",
      distance: 15.2,
      diesel_price: 3.89,
      address: "1234 Highway 99, Bakersfield, CA",
      amenities: ["showers", "restaurant", "parking"],
      brand: "pilot",
      rating: 4.2,
    },
    {
      name: "Love's Travel Stop",
      distance: 23.7,
      diesel_price: 3.84,
      address: "5678 Interstate Blvd, Fresno, CA",
      amenities: ["showers", "laundry", "parking"],
      brand: "loves",
      rating: 4.1,
    },
    {
      name: "TA TravelCenters",
      distance: 31.4,
      diesel_price: 3.92,
      address: "9012 Truck Route, Modesto, CA",
      amenities: ["showers", "restaurant", "maintenance"],
      brand: "ta",
      rating: 3.9,
    },
    {
      name: "Independent Station",
      distance: 8.3,
      diesel_price: 3.79,
      address: "3456 Main St, Visalia, CA",
      amenities: ["parking"],
      brand: "independent",
      rating: 3.7,
    },
  ] : [];

  // Calculate cost optimizations
  const cheapestStation =
    fuelStations.length > 0
      ? fuelStations.reduce((prev, curr) =>
          curr.diesel_price < prev.diesel_price ? curr : prev,
        )
      : null;
  const nearestStation =
    fuelStations.length > 0
      ? fuelStations.reduce((prev, curr) =>
          curr.distance < prev.distance ? curr : prev,
        )
      : null;

  // Fuel efficiency predictions based on current conditions
  const baseEfficiency = fuel_efficiency;
  const weightFactor = total_weight / 80000; // Normalized to 80k lbs
  const speedFactor = speed > 65 ? (speed - 65) * 0.05 : 0; // Penalty above 65 mph

  const predictedEfficiency = {
    current: baseEfficiency,
    at_55mph: baseEfficiency + 0.8 - weightFactor * 0.3,
    at_65mph: baseEfficiency - weightFactor * 0.2,
    at_75mph: baseEfficiency - 1.2 - weightFactor * 0.4 - speedFactor,
  };

  // Cost calculations
  const fuelCostPer100Miles =
    cheapestStation && fuel_efficiency
      ? (100 / fuel_efficiency) * cheapestStation.diesel_price
      : null;
  const monthlySavings =
    fuelStations.length > 0 && fuel_efficiency
      ? calculateMonthlySavings(fuelStations, fuel_efficiency)
      : null;

  // Generate fuel alerts
  const alerts = [];

  if (fuel_level < 25) {
    alerts.push({
      type: "warning",
      message: "Low fuel level",
      recommendation: `Fuel up within ${Math.round(fuelRange * 0.8)} miles`,
      priority: "high",
    });
  }

  if (fuel_level < 15) {
    alerts.push({
      type: "critical",
      message: "Critical fuel level",
      recommendation: "IMMEDIATE REFUEL REQUIRED",
      priority: "critical",
    });
  }

  // Find stations within range
  const stationsInRange = fuelStations.filter(
    (station) => station.distance < fuelRange * 0.9,
  );

  return {
    current_status: {
      fuel_level_percent: fuel_level,
      fuel_gallons: Math.round(currentFuelGallons),
      tank_capacity: tankCapacity,
      range_miles: Math.round(fuelRange),
      efficiency_mpg: fuel_efficiency,
    },
    fuel_stations: fuelStations.map((station) => ({
      ...station,
      in_range: station.distance < fuelRange * 0.9,
      cost_to_fill: (tankCapacity - currentFuelGallons) * station.diesel_price,
      detour_cost:
        ((station.distance * 2) / fuel_efficiency) * station.diesel_price, // Round trip fuel cost
    })),
    recommendations: {
      cheapest_station: cheapestStation,
      nearest_station: nearestStation,
      optimal_station:
        fuelStations.length > 0
          ? calculateOptimalStation(
              fuelStations,
              currentFuelGallons,
              fuel_efficiency,
            )
          : null,
    },
    efficiency_analysis: {
      current_mpg: baseEfficiency,
      predicted_efficiency: predictedEfficiency,
      speed_impact:
        cheapestStation && predictedEfficiency?.at_65mph && baseEfficiency
          ? `Driving at ${speed} mph vs 65 mph costs $${(
              (100 / predictedEfficiency.at_65mph - 100 / baseEfficiency) *
              cheapestStation.diesel_price
            ).toFixed(2)} per 100 miles`
          : "Speed impact unavailable",
      weight_impact: `Current load reduces efficiency by ${(weightFactor * 0.5).toFixed(1)} MPG`,
    },
    cost_analysis: {
      cost_per_100_miles: fuelCostPer100Miles != null ? fuelCostPer100Miles.toFixed(2) : null,
      monthly_fuel_budget:
        fuelCostPer100Miles != null ? ((fuelCostPer100Miles * 12000) / 100).toFixed(0) : null, // Assume 12k miles/month
      potential_monthly_savings: monthlySavings != null ? monthlySavings.toFixed(0) : null,
      best_price_station: cheapestStation?.name || null,
    },
    alerts,
    stations_in_range: stationsInRange.length,
    emergency_stations: fuelStations.filter((s) => s.distance < 50).length,
  };
}

// Calculate optimal station based on price and detour cost
function calculateOptimalStation(stations, currentFuel, efficiency) {
  return stations.reduce((optimal, station) => {
    const fuelCost = (300 - currentFuel) * station.diesel_price; // Cost to fill
    const detourCost =
      ((station.distance * 2) / efficiency) * station.diesel_price; // Detour fuel cost
    const totalCost = fuelCost + detourCost;

    const optimalFuelCost = (300 - currentFuel) * optimal.diesel_price;
    const optimalDetourCost =
      ((optimal.distance * 2) / efficiency) * optimal.diesel_price;
    const optimalTotalCost = optimalFuelCost + optimalDetourCost;

    return totalCost < optimalTotalCost ? station : optimal;
  });
}

// Calculate monthly savings potential
function calculateMonthlySavings(stations, efficiency) {
  const highPrice = Math.max(...stations.map((s) => s.diesel_price));
  const lowPrice = Math.min(...stations.map((s) => s.diesel_price));
  const monthlyGallons = 12000 / efficiency; // 12k miles per month
  return (highPrice - lowPrice) * monthlyGallons;
}

// Get fuel management data for a truck
export async function GET(request) {
  try {
    const demoEnabled = isDemoDataEnabledServer();
    const { auth } = await import("@/auth");
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const truck_id = searchParams.get("truck_id");

    if (!truck_id) {
      // No mocked defaults in production: caller should provide truck_id
      return Response.json({
        truck_id: null,
        timestamp: new Date().toISOString(),
        data_source: "none",
        message: "truck_id parameter is required",
      });
    }

    const authUserId = session.user.id;

    // Get user record linked to auth_user
    const userRecord = await sql`
      SELECT id FROM users WHERE auth_user_id = ${authUserId}
    `;

    if (userRecord.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const userId = userRecord[0].id;

    // Verify the truck belongs to the authenticated user
    const truckOwnership = await sql`
      SELECT id FROM truck_profiles 
      WHERE id = ${truck_id} AND user_id = ${userId}
    `;

    if (truckOwnership.length === 0) {
      return Response.json(
        { error: "Truck not found or access denied" },
        { status: 403 },
      );
    }

    // Try to get real telemetry data from ELD integration first
    let latestTelemetry = null;
    let dataSource = "none";

    try {
      // Check if truck has a mapped ELD vehicle
      const eldVehicle = await sql`
        SELECT ev.id, ev.truck_profile_id
        FROM eld_vehicles ev
        WHERE ev.truck_profile_id = ${truck_id}::uuid
          AND ev.is_mapped = true
        LIMIT 1
      `;

      if (eldVehicle.length > 0) {
        // Get latest telemetry from ELD integration
        const eldTelemetry = await sql`
          SELECT 
            etl.recorded_at as timestamp,
            etl.fuel_percent as current_fuel_level,
            etl.odometer_miles,
            etl.speed_mph as speed,
            etl.latitude as location_lat,
            etl.longitude as location_lng
          FROM eld_telemetry_logs etl
          WHERE etl.eld_vehicle_id = ${eldVehicle[0].id}
          ORDER BY etl.recorded_at DESC
          LIMIT 1
        `;

        if (eldTelemetry.length > 0) {
          latestTelemetry = {
            ...eldTelemetry[0],
            fuel_level: eldTelemetry[0].current_fuel_level,
            fuel_efficiency: 7.0, // Default, could calculate from history
          };
          dataSource = "eld_integration";
        }
      }
    } catch (error) {
      console.warn("Error fetching real fuel data from ELD, trying fallback:", error.message);
    }

    // Fallback to old telemetry_logs table if no ELD data
    if (!latestTelemetry) {
      const oldTelemetry = await sql`
        SELECT * FROM telemetry_logs 
        WHERE truck_id = ${truck_id}::uuid
        ORDER BY timestamp DESC 
        LIMIT 1
      `;

      if (oldTelemetry.length > 0) {
        latestTelemetry = oldTelemetry[0];
        dataSource = "legacy_telemetry";
      }
    }

    // If still no data:
    // - In demo/dev: allow a stub
    // - In production: return data_source=none
    if (!latestTelemetry) {
      if (!demoEnabled) {
        return Response.json({
          truck_id,
          timestamp: new Date().toISOString(),
          data_source: "none",
        });
      }
      latestTelemetry = {
        fuel_level: 75,
        fuel_efficiency: 7.0,
        speed: 65,
        location_lat: 34.0522,
        location_lng: -118.2437,
        odometer: 125432,
      };
      dataSource = "simulated";
    }

    const fuelData = generateFuelManagement(latestTelemetry, demoEnabled);
    fuelData.data_source = dataSource;

    return Response.json({
      truck_id,
      timestamp: new Date().toISOString(),
      ...fuelData,
    });
  } catch (error) {
    console.error("Error fetching fuel data:", error);
    return Response.json(
      { error: "Failed to fetch fuel management data" },
      { status: 500 },
    );
  }
}

// Log fuel purchases and efficiency data
export async function POST(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const {
      truck_id,
      station_name,
      gallons,
      cost_per_gallon,
      total_cost,
      location,
    } = await request.json();

    const authUserId = session.user.id;

    // Get user record linked to auth_user
    const userRecord = await sql`
      SELECT id FROM users WHERE auth_user_id = ${authUserId}
    `;

    if (userRecord.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const userId = userRecord[0].id;

    // Verify the truck belongs to the authenticated user
    const truckOwnership = await sql`
      SELECT id FROM truck_profiles 
      WHERE id = ${truck_id} AND user_id = ${userId}
    `;

    if (truckOwnership.length === 0) {
      return Response.json(
        { error: "Truck not found or access denied" },
        { status: 403 },
      );
    }

    // Log the fuel purchase
    const result = await sql`
      INSERT INTO fuel_purchases (
        truck_id, station_name, gallons, cost_per_gallon, total_cost, location, purchased_at
      ) VALUES (
        ${truck_id}, ${station_name}, ${gallons}, ${cost_per_gallon}, ${total_cost}, ${location}, NOW()
      )
      RETURNING *
    `;

    return Response.json({
      success: true,
      purchase: result[0],
      message: "Fuel purchase logged successfully",
    });
  } catch (error) {
    console.error("Error logging fuel purchase:", error);
    return Response.json(
      { error: "Failed to log fuel purchase" },
      { status: 500 },
    );
  }
}
