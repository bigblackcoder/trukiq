import sql from "@/app/api/utils/sql";
import { regulatoryService } from "@/services/regulations/RegulatoryService";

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

/**
 * Calculate fuel consumption based on weight, terrain, and truck specs
 * FORMULA: Fuel = Distance × (BaseEfficiency / (1 + WeightFactor + GradeFactor))
 */
function calculateFuelCost(totalWeight, distance = 500, elevationGain = 0, baseEfficiency = 7.0, fuelPrice = 3.85) {
  // Weight factor: heavier = lower MPG
  const weightFactor = (totalWeight / 80000) * 0.4; // 40% efficiency loss at max weight
  
  // Grade factor: steeper = worse fuel economy
  const avgGrade = distance > 0 ? (elevationGain / distance) * 100 : 0; // % grade
  const gradeFactor = (avgGrade / 10) * 0.3; // 30% efficiency loss per 10% grade
  
  // Adjusted fuel efficiency
  const adjustedMpg = baseEfficiency / (1 + weightFactor + gradeFactor);
  
  // Gallons needed
  const gallonsNeeded = distance / adjustedMpg;
  
  // Cost
  const fuelCost = gallonsNeeded * fuelPrice;
  
  return {
    gallonsNeeded: Math.round(gallonsNeeded * 100) / 100,
    fuelCost: Math.round(fuelCost * 100) / 100,
    adjustedMpg: Math.round(adjustedMpg * 100) / 100,
    weightFactor: Math.round(weightFactor * 1000) / 1000,
    gradeFactor: Math.round(gradeFactor * 1000) / 1000,
    baseEfficiency,
  };
}

/**
 * Calculate brake wear cost based on weight and elevation loss (downhill braking)
 * FORMULA: BrakeWear = Weight × ElevationLoss × BrakeDepreciation
 */
function calculateBrakeWear(totalWeight, elevationLoss = 0, distanceDownhill = 0) {
  // Brake depreciation: heavier loads = more brake fade
  // Assume $0.15 per 1000 lbs per 1000 ft elevation loss
  const brakeDepreciation = 0.00015; // $/lb/ft
  
  const brakeCost = totalWeight * elevationLoss * brakeDepreciation;
  
  return {
    brakeCost: Math.round(brakeCost * 100) / 100,
    estimatedPadLife: Math.max(0, 100000 - elevationLoss * 2), // miles
  };
}

/**
 * Calculate profitability for a load based on weight
 */
function calculateProfitability(cargoWeight, totalWeight, quotedRate = 2.35, distance = 500) {
  // Calculate fuel cost (assuming average route)
  const elevationGain = distance * 10; // Assume 10 ft per mile average
  const elevationLoss = distance * 8; // Assume 8 ft per mile average downhill
  const fuel = calculateFuelCost(totalWeight, distance, elevationGain);
  const brakes = calculateBrakeWear(totalWeight, elevationLoss, distance * 0.3);
  
  // Estimate other maintenance ($0.08 per mile)
  const maintenancePerMile = 0.08;
  const maintenanceCost = distance * maintenancePerMile;
  
  // Gross revenue
  const grossRevenue = quotedRate * distance;
  
  // Total hidden costs
  const totalHiddenCosts = fuel.fuelCost + brakes.brakeCost + maintenanceCost;
  
  // True profit
  const trueProfit = grossRevenue - totalHiddenCosts;
  
  // Calculate recommended counter-rate
  const targetHourlyProfit = 150; // $/hour
  const estimatedHours = distance / 60; // Assume 60 mph avg
  const targetProfit = estimatedHours * targetHourlyProfit;
  const recommendedRate = (grossRevenue + (targetProfit - trueProfit)) / distance;
  
  // Recommendation logic
  let recommendation = "ACCEPT";
  if (trueProfit < 50) recommendation = "REJECT";
  else if (trueProfit < 150) recommendation = "COUNTER";
  
  return {
    quotedRate,
    grossRevenue: Math.round(grossRevenue * 100) / 100,
    costs: {
      fuel: fuel.fuelCost,
      brakeWear: brakes.brakeCost,
      maintenance: Math.round(maintenanceCost * 100) / 100,
      total: Math.round(totalHiddenCosts * 100) / 100,
    },
    trueProfit: Math.round(trueProfit * 100) / 100,
    profitPerMile: Math.round((trueProfit / distance) * 100) / 100,
    recommendation,
    recommendedRate: Math.round(recommendedRate * 100) / 100,
    breakdown: {
      mpgAdjusted: fuel.adjustedMpg,
      gallonsUsed: fuel.gallonsNeeded,
      brakePadEstimate: brakes.estimatedPadLife,
      weightImpact: `Weight reduces efficiency by ${((fuel.baseEfficiency - fuel.adjustedMpg) / fuel.baseEfficiency * 100).toFixed(1)}%`,
    },
  };
}

// Calculate axle weight distribution with enhanced analysis
async function calculateWeightDistribution(cargoWeight, truckSpecs = {}, jurisdiction = "federal") {
  // Standard truck weights (empty)
  const emptyTractorWeight = truckSpecs.empty_weight || 17000; // lbs
  const emptyTrailerWeight = 13000; // lbs

  // Calculate total loaded weight
  const totalWeight = emptyTractorWeight + emptyTrailerWeight + cargoWeight;

  // Empty tractor weight distribution (typical: 40% steer, 60% drive)
  const emptySteerWeight = emptyTractorWeight * 0.4; // ~6,800 lbs for 17,000 lb tractor
  const emptyDriveWeight = emptyTractorWeight * 0.6; // ~10,200 lbs for 17,000 lb tractor

  // Weight distribution calculations
  // Steer axle: empty tractor front + portion of cargo (10% of cargo goes to steer)
  const steerAxle = emptySteerWeight + cargoWeight * 0.1;

  // Drive axles: empty tractor rear + portion of cargo (25% of cargo goes to drive)
  const driveAxles = emptyDriveWeight + cargoWeight * 0.25;

  // Trailer axles: empty trailer + remaining cargo (65% of cargo goes to trailer)
  const trailerAxles = emptyTrailerWeight + cargoWeight * 0.65;

  // Get legal limits from RegulatoryService (supports Federal Bridge Formula)
  const axleConfig = {
    driveSpacing: truckSpecs.drive_axle_spacing || 8.5, // feet
    driveAxles: truckSpecs.drive_axles || 2,
    trailerSpacing: truckSpecs.trailer_axle_spacing || 8.5, // feet
    trailerAxles: truckSpecs.trailer_axles || 2,
  };

  let limits;
  try {
    limits = await regulatoryService.getWeightLimits(jurisdiction, axleConfig);
  } catch (error) {
    console.error("Error fetching weight limits, using defaults:", error);
    limits = regulatoryService.getFederalDefaults();
  }

  // Check legal compliance using RegulatoryService
  const compliance = regulatoryService.checkCompliance(
    {
      steer: steerAxle,
      drive: driveAxles,
      trailer: trailerAxles,
      total: totalWeight,
    },
    limits
  );

  const isLegal = compliance.isLegal;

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
      ...compliance.violations.map((v) => 
        `${v.axle.charAt(0).toUpperCase() + v.axle.slice(1)} axle overweight by ${v.overage.toLocaleString()} lbs`
      ),
      ...compliance.warnings.map((w) => 
        `${w.axle.charAt(0).toUpperCase() + w.axle.slice(1)} axle at ${w.percentage.toFixed(1)}% capacity`
      ),
    ],
    violations: compliance.violations,
    compliance_warnings: compliance.warnings,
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

  // Calculate profitability and terrain intelligence (weight-based)
  // This demonstrates how weight is the foundational input for all downstream calculations
  const profitability = calculateProfitability(
    cargoWeight,
    totalWeight,
    2.35, // Default quoted rate $/mile
    500   // Default distance (miles)
  );

  // Add profitability data to calculation
  calculation.profitability = profitability;
  calculation.terrain_intelligence = {
    fuel_consumption: calculateFuelCost(totalWeight, 500, 5000, 7.0, 3.85),
    brake_wear: calculateBrakeWear(totalWeight, 4000, 150),
    weight_impact: {
      efficiency_loss_percent: ((7.0 - profitability.breakdown.mpgAdjusted) / 7.0 * 100).toFixed(1),
      fuel_cost_per_100_miles: ((profitability.costs.fuel / 500) * 100).toFixed(2),
      brake_wear_per_mile: (profitability.costs.brakeWear / 500).toFixed(2),
    },
  };

  return calculation;
}

// Calculate weight distribution
export async function POST(request) {
  try {
    const body = await request.json();
    const { truck_id, cargo_weight, weight, quoted_rate, distance } = body;

    // Support both 'cargo_weight' and 'weight' for backward compatibility
    const actualCargoWeight = cargo_weight || weight;

    if (!actualCargoWeight || actualCargoWeight < 0) {
      return Response.json(
        { error: "Valid cargo weight is required (use 'cargo_weight' or 'weight' field)" },
        { status: 400 },
      );
    }

    // Get truck specs if truck_id provided
    let truckSpecs = {};
    if (truck_id) {
      try {
        const truck = await sql`
          SELECT empty_weight, fuel_efficiency_baseline, max_capacity
          FROM truck_profiles
          WHERE id = ${truck_id}
          LIMIT 1
        `;
        if (truck.length > 0) {
          truckSpecs = {
            empty_weight: truck[0].empty_weight || 17000,
            fuel_efficiency_baseline: truck[0].fuel_efficiency_baseline || 7.0,
            max_capacity: truck[0].max_capacity || 80000,
          };
        }
      } catch (err) {
        console.warn("Could not fetch truck specs, using defaults:", err);
      }
    }

    // Get jurisdiction from request (default to federal)
    const jurisdiction = body.jurisdiction || "federal";

    // Calculate weight distribution with recommendations
    const calculation = await calculateWeightDistribution(actualCargoWeight, truckSpecs, jurisdiction);
    
    // Recalculate profitability with provided rate and distance if available
    if (quoted_rate || distance) {
      const totalWeight = (truckSpecs.empty_weight || 17000) + 13000 + actualCargoWeight;
      const profitability = calculateProfitability(
        actualCargoWeight,
        totalWeight,
        quoted_rate || 2.35,
        distance || 500
      );
      calculation.profitability = profitability;
      
      // Recalculate terrain intelligence
      calculation.terrain_intelligence = {
        fuel_consumption: calculateFuelCost(
          totalWeight,
          distance || 500,
          (distance || 500) * 10,
          truckSpecs.fuel_efficiency_baseline || 7.0,
          3.85
        ),
        brake_wear: calculateBrakeWear(totalWeight, (distance || 500) * 8, (distance || 500) * 0.3),
        weight_impact: {
          efficiency_loss_percent: ((7.0 - profitability.breakdown.mpgAdjusted) / 7.0 * 100).toFixed(1),
          fuel_cost_per_100_miles: ((profitability.costs.fuel / (distance || 500)) * 100).toFixed(2),
          brake_wear_per_mile: (profitability.costs.brakeWear / (distance || 500)).toFixed(2),
        },
      };
    }

    // Save calculation to database (if table exists)
    let calculationId = null;
    let calculatedAt = new Date().toISOString();
    try {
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
      if (result.length > 0) {
        calculationId = result[0].id;
        calculatedAt = result[0].calculated_at;
      }
    } catch (dbError) {
      // Table might not exist yet - that's okay, we'll still return the calculation
      console.warn("Could not save calculation to database (table may not exist):", dbError.message);
    }

    return Response.json({
      ...calculation,
      ...(calculationId && { calculation_id: calculationId }),
      calculated_at: calculatedAt,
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
