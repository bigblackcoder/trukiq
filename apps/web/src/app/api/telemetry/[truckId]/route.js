import sql from "@/app/api/utils/sql";
import { isDemoDataEnabledServer } from "@/app/api/utils/demoMode";

// Generate upcoming grade profile for next 10 miles
function generateUpcomingGrades() {
  // This is simulated/demo data. In production we keep demo data off by default.
  // (Real grade profiles should come from route/terrain data providers.)
  const grades = [];
  let currentMile = 0;

  for (let i = 0; i < 20; i++) {
    // 20 data points for next 10 miles
    currentMile += 0.5; // Every half mile

    // Simulate realistic grade changes
    let grade;
    if (currentMile < 2) {
      grade = -1 + Math.random() * 2; // Gentle rolling hills
    } else if (currentMile < 5) {
      grade = 2 + Math.random() * 4; // Moderate climb
    } else if (currentMile < 7) {
      grade = 5 + Math.random() * 2; // Steep climb
    } else if (currentMile < 8.5) {
      grade = -6 + Math.random() * 2; // Steep descent
    } else {
      grade = -1 + Math.random() * 2; // Back to rolling hills
    }

    grades.push({
      mile: currentMile,
      grade_percentage: parseFloat(grade.toFixed(1)),
      elevation_change: grade * 52.8, // Approximate elevation change per 0.5 mile
    });
  }

  return grades;
}

// Calculate brake temperature prediction based on current weight and upcoming grades
function predictBrakeTemperature(
  currentBrakeTemp,
  totalWeight,
  upcomingGrades,
  currentSpeed,
) {
  const predictions = [];
  let predictedTemp = currentBrakeTemp;

  upcomingGrades.forEach((segment) => {
    if (segment.grade_percentage < -2) {
      // Descent greater than 2%
      // More weight and steeper grade = more heat
      const weightFactor = totalWeight / 80000; // Normalized to 80k lbs
      const gradeFactor = Math.abs(segment.grade_percentage) / 6; // Normalized to 6% grade
      const speedFactor = currentSpeed / 65; // Normalized to 65 mph

      const tempIncrease = 15 * weightFactor * gradeFactor * speedFactor;
      predictedTemp += tempIncrease;
    } else {
      // Gradual cooling on level or uphill
      predictedTemp = Math.max(predictedTemp - 2, 170);
    }

    predictions.push({
      mile: segment.mile,
      predicted_brake_temp: Math.round(predictedTemp),
      grade_percentage: segment.grade_percentage,
    });
  });

  return predictions;
}

// Calculate fuel efficiency impact of upcoming grades
function calculateFuelEfficiencyImpact(
  baseEfficiency,
  totalWeight,
  upcomingGrades,
) {
  const impacts = [];

  upcomingGrades.forEach((segment) => {
    let efficiency = baseEfficiency;

    if (segment.grade_percentage > 1) {
      // Uphill
      const weightPenalty = (totalWeight / 80000) * 0.5; // Heavier trucks lose more efficiency
      const gradePenalty = segment.grade_percentage * 0.3; // 0.3 MPG loss per 1% grade
      efficiency = baseEfficiency - gradePenalty - weightPenalty;
    } else if (segment.grade_percentage < -1) {
      // Downhill
      const gradeBonus = Math.abs(segment.grade_percentage) * 0.2; // 0.2 MPG gain per 1% decline
      efficiency = baseEfficiency + gradeBonus;
    }

    impacts.push({
      mile: segment.mile,
      predicted_mpg: parseFloat(efficiency.toFixed(1)),
      grade_percentage: segment.grade_percentage,
      efficiency_change: parseFloat((efficiency - baseEfficiency).toFixed(1)),
    });
  });

  return impacts;
}

// Generate smart alerts based on current conditions and predictions
function generateSmartAlerts(
  telemetryData,
  upcomingGrades,
  brakeTemperaturePredictions,
) {
  const alerts = [];

  // Steep grade ahead alerts
  const steepClimb = upcomingGrades.find((g) => g.grade_percentage >= 4);
  const steepDescent = upcomingGrades.find((g) => g.grade_percentage <= -4);

  if (steepClimb && steepClimb.mile <= 2) {
    alerts.push({
      type: "warning",
      category: "grade_ahead",
      message: `Steep ${steepClimb.grade_percentage}% climb in ${steepClimb.mile} miles`,
      recommendation: "Prepare to downshift - maintain momentum",
      priority: "high",
      distance_ahead: steepClimb.mile,
    });
  }

  if (steepDescent && steepDescent.mile <= 1.5) {
    const maxPredictedTemp = Math.max(
      ...brakeTemperaturePredictions.map((p) => p.predicted_brake_temp),
    );
    alerts.push({
      type: maxPredictedTemp > 250 ? "critical" : "warning",
      category: "brake_management",
      message: `${Math.abs(steepDescent.grade_percentage)}% descent in ${steepDescent.mile} miles`,
      recommendation:
        maxPredictedTemp > 250
          ? "Reduce speed before descent - brake temp will exceed safe limits"
          : "Check brakes and reduce speed",
      priority: maxPredictedTemp > 250 ? "critical" : "high",
      distance_ahead: steepDescent.mile,
      predicted_brake_temp: maxPredictedTemp,
    });
  }

  // Current condition alerts
  if (telemetryData.brake_temp > 200) {
    alerts.push({
      type: "warning",
      category: "brake_temperature",
      message: "High brake temperature detected",
      value: `${Math.round(telemetryData.brake_temp)}°F`,
      recommendation: "Reduce speed and allow cooling",
      priority: "medium",
    });
  }

  if (telemetryData.grade_percentage > 4) {
    alerts.push({
      type: "info",
      category: "current_grade",
      message: `Currently on ${telemetryData.grade_percentage.toFixed(1)}% grade`,
      recommendation: "Monitor engine temperature and transmission",
      priority: "low",
    });
  }

  if (telemetryData.air_pressure_primary < 90) {
    alerts.push({
      type: "critical",
      category: "air_pressure",
      message: "Low air pressure warning",
      value: `${Math.round(telemetryData.air_pressure_primary)} PSI`,
      recommendation: "Stop immediately and check system",
      priority: "critical",
    });
  }

  // Fuel range vs truck stops
  const fuelRange =
    (telemetryData.fuel_level / 100) * 300 * telemetryData.fuel_efficiency; // Assume 300 gallon tank
  if (fuelRange < 100) {
    alerts.push({
      type: "warning",
      category: "fuel_range",
      message: `Low fuel range: ${Math.round(fuelRange)} miles remaining`,
      recommendation: "Plan fuel stop within next 50 miles",
      priority: "high",
    });
  }

  return alerts;
}

// Simulate real-time telemetry data with grade intelligence
function generateSimulatedTelemetry(truckId) {
  const baseData = {
    speed: 65 + Math.random() * 10 - 5, // 60-70 mph
    fuel_level: 70 + Math.random() * 20, // 70-90%
    engine_rpm: 1500 + Math.random() * 300, // 1500-1800 RPM
    brake_temp: 175 + Math.random() * 30, // 175-205°F
    total_weight: 75000 + Math.random() * 5000, // 75k-80k lbs
    grade_percentage: Math.random() * 6 - 3, // -3% to +3%
    fuel_efficiency: 6.5 + Math.random() * 1.5, // 6.5-8 MPG
    location_lat: 34.0522 + (Math.random() * 0.1 - 0.05),
    location_lng: -118.2437 + (Math.random() * 0.1 - 0.05),
    air_pressure_primary: 110 + Math.random() * 10, // 110-120 PSI
    air_pressure_secondary: 108 + Math.random() * 10, // 108-118 PSI
    engine_temp: 185 + Math.random() * 15, // 185-200°F
    oil_pressure: 45 + Math.random() * 10, // 45-55 PSI
  };

  // Generate grade intelligence data
  const upcomingGrades = generateUpcomingGrades();
  const brakeTemperaturePredictions = predictBrakeTemperature(
    baseData.brake_temp,
    baseData.total_weight,
    upcomingGrades,
    baseData.speed,
  );
  const fuelEfficiencyImpacts = calculateFuelEfficiencyImpact(
    baseData.fuel_efficiency,
    baseData.total_weight,
    upcomingGrades,
  );

  // Generate smart alerts
  const alerts = generateSmartAlerts(
    baseData,
    upcomingGrades,
    brakeTemperaturePredictions,
  );

  return {
    ...baseData,
    alerts,
    grade_intelligence: {
      upcoming_grades: upcomingGrades,
      brake_temperature_predictions: brakeTemperaturePredictions,
      fuel_efficiency_impacts: fuelEfficiencyImpacts,
      next_significant_grade: upcomingGrades.find(
        (g) => Math.abs(g.grade_percentage) >= 3,
      ),
      max_predicted_brake_temp: Math.max(
        ...brakeTemperaturePredictions.map((p) => p.predicted_brake_temp),
      ),
      average_predicted_efficiency:
        fuelEfficiencyImpacts.reduce(
          (sum, impact) => sum + impact.predicted_mpg,
          0,
        ) / fuelEfficiencyImpacts.length,
    },
  };
}

// Get current telemetry for a truck
export async function GET(request, { params }) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    // React Router v7: params is a Promise
    const { truckId } = await params;
    const authUserId = session.user.id;

    // Get user record linked to auth_user
    const userRecord = await sql`
      SELECT id FROM users WHERE auth_user_id = ${authUserId}
    `;

    if (userRecord.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const userId = userRecord[0].id;

    // If truckId is "1" or a simple number, try to get the first truck for the user
    let actualTruckId = truckId;
    if (truckId === "1" || /^\d+$/.test(truckId)) {
      const firstTruck = await sql`
        SELECT id FROM truck_profiles 
        WHERE user_id = ${userId}
        ORDER BY created_at ASC
        LIMIT 1
      `;
      if (firstTruck.length > 0) {
        actualTruckId = firstTruck[0].id;
      } else {
        // No trucks exist - return simulated data anyway
        actualTruckId = null;
      }
    } else {
      // Verify the truck belongs to the authenticated user
      const truckOwnership = await sql`
        SELECT id FROM truck_profiles 
        WHERE id = ${truckId}::uuid AND user_id = ${userId}
      `;

      if (truckOwnership.length === 0) {
        return Response.json(
          { error: "Truck not found or access denied" },
          { status: 403 },
        );
      }
      actualTruckId = truckId;
    }

    const demoEnabled = isDemoDataEnabledServer();

    // Try to fetch real telemetry data from ELD integration first
    let telemetryData = null;
    let dataSource = "none";

    if (actualTruckId) {
      try {
        // Check if truck has a mapped ELD vehicle
        const eldVehicle = await sql`
          SELECT ev.id, ev.truck_profile_id, ev.provider_vehicle_id, ev.eld_connection_id
          FROM eld_vehicles ev
          WHERE ev.truck_profile_id = ${actualTruckId}::uuid
            AND ev.is_mapped = true
          LIMIT 1
        `;

        if (eldVehicle.length > 0) {
          // Get latest telemetry from ELD integration
          const latestTelemetry = await sql`
            SELECT 
              etl.recorded_at,
              etl.latitude,
              etl.longitude,
              etl.speed_mph,
              etl.odometer_miles,
              etl.fuel_percent,
              etl.engine_state,
              etl.raw_data
            FROM eld_telemetry_logs etl
            WHERE etl.eld_vehicle_id = ${eldVehicle[0].id}
            ORDER BY etl.recorded_at DESC
            LIMIT 1
          `;

          if (latestTelemetry.length > 0) {
            const realData = latestTelemetry[0];
            const rawData = realData.raw_data ? JSON.parse(realData.raw_data) : {};

            // Transform ELD data to match expected format.
            // IMPORTANT: Do not fabricate random values in production.
            telemetryData = {
              speed: realData.speed_mph || 0,
              fuel_level: realData.fuel_percent || 0,
              location_lat: realData.latitude || 0,
              location_lng: realData.longitude || 0,
              odometer: realData.odometer_miles || 0,
              engine_state: realData.engine_state || "off",
              // Fields not available from basic ELD are returned as null unless provided in raw_data
              engine_rpm: rawData.engineStates?.[0]?.rpm ?? null,
              brake_temp: null,
              total_weight: null,
              grade_percentage: null,
              fuel_efficiency: null,
              air_pressure_primary: null,
              air_pressure_secondary: null,
              engine_temp: rawData.engineStates?.[0]?.engineTemp ?? null,
              oil_pressure: null,
              timestamp: realData.recorded_at,
            };

            dataSource = "eld_integration";
          }
        }
      } catch (error) {
        console.warn("Error fetching real telemetry data, falling back to simulated:", error.message);
      }
    }

    // If no real data found:
    // - In demo/dev: allow simulated data
    // - In production: return data_source=none (UI should show empty state)
    if (!telemetryData) {
      if (!demoEnabled) {
        return Response.json({
          timestamp: new Date().toISOString(),
          truck_id: actualTruckId || truckId,
          data_source: "none",
        });
      }
      telemetryData = generateSimulatedTelemetry(actualTruckId || "simulated");
      dataSource = "simulated";
    }

    // Grade intelligence + predictive alerts are demo-grade today (random profile).
    // Only include these predictions when demo mode is enabled.
    const upcomingGrades = demoEnabled ? generateUpcomingGrades() : [];
    const brakeTemperaturePredictions =
      demoEnabled && telemetryData.brake_temp != null && telemetryData.total_weight != null
        ? predictBrakeTemperature(
            telemetryData.brake_temp,
            telemetryData.total_weight,
            upcomingGrades,
            telemetryData.speed,
          )
        : [];
    const fuelEfficiencyImpacts =
      demoEnabled && telemetryData.fuel_efficiency != null && telemetryData.total_weight != null
        ? calculateFuelEfficiencyImpact(
            telemetryData.fuel_efficiency,
            telemetryData.total_weight,
            upcomingGrades,
          )
        : [];
    const alerts =
      demoEnabled && upcomingGrades.length > 0
        ? generateSmartAlerts(
            telemetryData,
            upcomingGrades,
            brakeTemperaturePredictions,
          )
        : [];

    // Combine real/simulated data with computed intelligence
    const enhancedTelemetry = {
      ...telemetryData,
      alerts,
      grade_intelligence: {
        upcoming_grades: upcomingGrades,
        brake_temperature_predictions: brakeTemperaturePredictions,
        fuel_efficiency_impacts: fuelEfficiencyImpacts,
        next_significant_grade: upcomingGrades.find(
          (g) => Math.abs(g.grade_percentage) >= 3,
        ),
        max_predicted_brake_temp:
          brakeTemperaturePredictions.length > 0
            ? Math.max(...brakeTemperaturePredictions.map((p) => p.predicted_brake_temp))
            : null,
        average_predicted_efficiency:
          fuelEfficiencyImpacts.length > 0
            ? fuelEfficiencyImpacts.reduce((sum, impact) => sum + impact.predicted_mpg, 0) /
              fuelEfficiencyImpacts.length
            : null,
      },
      data_source: dataSource,
    };

    return Response.json({
      timestamp: telemetryData.timestamp || new Date().toISOString(),
      truck_id: actualTruckId || (demoEnabled ? "simulated" : truckId),
      ...enhancedTelemetry,
    });
  } catch (error) {
    console.error("Error fetching telemetry:", error);
    return Response.json(
      { error: "Failed to fetch telemetry data" },
      { status: 500 },
    );
  }
}
