import sql from "@/app/api/utils/sql";

// Generate load positioning recommendations
function generateLoadPositioningRecommendations(calculation) {
  const recommendations = [];
  const { steer_axle, drive_axles, trailer_axles, limits, cargo_weight } =
    calculation;

  // Steer axle overweight - move load backward
  if (steer_axle > limits.steer) {
    const overweight = steer_axle - limits.steer;
    const moveAmount = Math.ceil(overweight / 0.1); // 10% of cargo affects steer
    recommendations.push({
      action: "move_backward",
      priority: "high",
      message: `Steer axle overweight by ${overweight.toLocaleString()} lbs`,
      details: `Move ${moveAmount.toLocaleString()} lbs of cargo toward the rear of trailer`,
      weight_difference: overweight,
    });
  }

  // Steer axle near limit - preventive recommendation
  else if (steer_axle > limits.steer * 0.95) {
    recommendations.push({
      action: "move_backward",
      priority: "medium",
      message: `Steer axle at 95% capacity (${steer_axle.toLocaleString()} lbs)`,
      details: `Consider moving some cargo toward rear to provide safety margin`,
      weight_difference: steer_axle - limits.steer * 0.9,
    });
  }

  // Trailer axles overweight - move load forward
  if (trailer_axles > limits.trailer) {
    const overweight = trailer_axles - limits.trailer;
    const moveAmount = Math.ceil(overweight / 0.65); // 65% of cargo affects trailer
    recommendations.push({
      action: "move_forward",
      priority: "high",
      message: `Trailer axles overweight by ${overweight.toLocaleString()} lbs`,
      details: `Move ${moveAmount.toLocaleString()} lbs of cargo toward the front of trailer`,
      weight_difference: overweight,
    });
  }

  // Drive axles overweight - redistribute load
  if (drive_axles > limits.drive) {
    const overweight = drive_axles - limits.drive;
    recommendations.push({
      action: "redistribute",
      priority: "high",
      message: `Drive axles overweight by ${overweight.toLocaleString()} lbs`,
      details: `Redistribute cargo more evenly - reduce weight near tractor`,
      weight_difference: overweight,
    });
  }

  // Trailer axles under-utilized (less than 70% capacity)
  if (trailer_axles < limits.trailer * 0.7 && cargo_weight > 20000) {
    const underutilized = limits.trailer * 0.7 - trailer_axles;
    recommendations.push({
      action: "move_backward",
      priority: "low",
      message: `Trailer axles under-utilized (${((trailer_axles / limits.trailer) * 100).toFixed(1)}% capacity)`,
      details: `Can move ${underutilized.toLocaleString()} lbs more toward trailer for better weight distribution`,
      weight_difference: -underutilized,
    });
  }

  // Optimize for maximum legal capacity
  if (calculation.is_legal && calculation.available_capacity > 5000) {
    const maxAdditional = Math.min(
      limits.steer - steer_axle,
      (limits.drive - drive_axles) / 0.25,
      (limits.trailer - trailer_axles) / 0.65,
      limits.total - calculation.total_weight,
    );

    if (maxAdditional > 2000) {
      recommendations.push({
        action: "redistribute",
        priority: "low",
        message: `Can safely add ${Math.round(maxAdditional).toLocaleString()} more pounds`,
        details: `Current distribution allows for additional cargo while staying legal`,
        weight_difference: 0,
      });
    }
  }

  return recommendations;
}

// Calculate axle weight distribution with enhanced analysis
function calculateWeightDistribution(cargoWeight, truckSpecs = {}) {
  // Standard truck weights (empty)
  const emptyTractorWeight = 17000; // lbs
  const emptyTrailerWeight = 13000; // lbs

  // Calculate total loaded weight
  const totalWeight = emptyTractorWeight + emptyTrailerWeight + cargoWeight;

  // Weight distribution calculations
  // Steer axle: typically carries front of tractor + portion of cargo
  const steerAxle = 12000 + cargoWeight * 0.1; // 10% of cargo to steer

  // Drive axles: rear tractor + portion of cargo
  const driveAxles = 12000 + cargoWeight * 0.25; // 25% of cargo to drive

  // Trailer axles: trailer weight + remaining cargo
  const trailerAxles = emptyTrailerWeight + cargoWeight * 0.65; // 65% of cargo to trailer

  // Legal limits (Federal Bridge Formula)
  const limits = {
    steer: 12000,
    drive: 34000,
    trailer: 34000,
    total: 80000,
  };

  // Check legal compliance
  const isLegal =
    steerAxle <= limits.steer &&
    driveAxles <= limits.drive &&
    trailerAxles <= limits.trailer &&
    totalWeight <= limits.total;

  // Calculate available capacity more accurately
  const steerCapacityRemaining = limits.steer - steerAxle;
  const driveCapacityRemaining = limits.drive - driveAxles;
  const trailerCapacityRemaining = limits.trailer - trailerAxles;
  const totalCapacityRemaining = limits.total - totalWeight;

  // Available capacity is limited by the most restrictive axle
  const availableCapacity = Math.max(
    0,
    Math.min(
      totalCapacityRemaining,
      steerCapacityRemaining / 0.1, // steer gets 10% of additional cargo
      driveCapacityRemaining / 0.25, // drive gets 25% of additional cargo
      trailerCapacityRemaining / 0.65, // trailer gets 65% of additional cargo
    ),
  );

  const calculation = {
    cargo_weight: cargoWeight,
    steer_axle: Math.round(steerAxle),
    drive_axles: Math.round(driveAxles),
    trailer_axles: Math.round(trailerAxles),
    total_weight: Math.round(totalWeight),
    is_legal: isLegal,
    available_capacity: Math.round(availableCapacity),
    limits,
    warnings: [
      ...(steerAxle > limits.steer
        ? [
            `Steer axle overweight by ${Math.round(steerAxle - limits.steer).toLocaleString()} lbs`,
          ]
        : []),
      ...(driveAxles > limits.drive
        ? [
            `Drive axles overweight by ${Math.round(driveAxles - limits.drive).toLocaleString()} lbs`,
          ]
        : []),
      ...(trailerAxles > limits.trailer
        ? [
            `Trailer axles overweight by ${Math.round(trailerAxles - limits.trailer).toLocaleString()} lbs`,
          ]
        : []),
      ...(totalWeight > limits.total
        ? [
            `Total weight exceeds limit by ${Math.round(totalWeight - limits.total).toLocaleString()} lbs`,
          ]
        : []),
    ],
    capacity_breakdown: {
      steer_remaining: Math.round(steerCapacityRemaining),
      drive_remaining: Math.round(driveCapacityRemaining),
      trailer_remaining: Math.round(trailerCapacityRemaining),
      total_remaining: Math.round(totalCapacityRemaining),
    },
  };

  // Generate load positioning recommendations
  calculation.recommendations =
    generateLoadPositioningRecommendations(calculation);

  return calculation;
}

// Calculate weight distribution
export async function POST(request) {
  try {
    const { truck_id, cargo_weight } = await request.json();

    if (!cargo_weight || cargo_weight < 0) {
      return Response.json(
        { error: "Valid cargo weight is required" },
        { status: 400 },
      );
    }

    // Calculate weight distribution with recommendations
    const calculation = calculateWeightDistribution(cargo_weight);

    // Save calculation to database
    const result = await sql`
      INSERT INTO weight_calculations (
        truck_id, cargo_weight, steer_axle, drive_axles, 
        trailer_axles, is_legal
      ) VALUES (
        ${truck_id}, ${calculation.cargo_weight}, ${calculation.steer_axle},
        ${calculation.drive_axles}, ${calculation.trailer_axles}, ${calculation.is_legal}
      )
      RETURNING *
    `;

    return Response.json({
      ...calculation,
      calculation_id: result[0].id,
      calculated_at: result[0].calculated_at,
    });
  } catch (error) {
    console.error("Error calculating weight:", error);
    return Response.json(
      { error: "Failed to calculate weight distribution" },
      { status: 500 },
    );
  }
}

// Get weight calculation history
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const truck_id = searchParams.get("truck_id");

    if (!truck_id) {
      return Response.json(
        { error: "truck_id parameter is required" },
        { status: 400 },
      );
    }

    const calculations = await sql`
      SELECT * FROM weight_calculations
      WHERE truck_id = ${truck_id}
      ORDER BY calculated_at DESC
      LIMIT 10
    `;

    return Response.json(calculations);
  } catch (error) {
    console.error("Error fetching weight calculations:", error);
    return Response.json(
      { error: "Failed to fetch weight calculations" },
      { status: 500 },
    );
  }
}
