/**
 * Physics Engine for Fuel Consumption Prediction
 * Story 1.2: Physics Engine Service
 *
 * Calculates fuel consumption from first principles using physics formulas:
 * - Rolling resistance: F = Crr × W × g × cos(θ)
 * - Grade resistance: F = W × g × sin(θ)
 * - Aerodynamic drag: F = 0.5 × Cd × A × ρ × v²
 *
 * This provides a deterministic baseline for all predictions.
 */

export class PhysicsEngine {
  // Physical constants
  static GRAVITY = 9.81; // m/s²
  static AIR_DENSITY = 1.225; // kg/m³ at sea level
  static DIESEL_ENERGY = 35.8; // MJ/liter (lower heating value)
  static GALLONS_PER_LITER = 0.264172;
  static KG_PER_LB = 0.453592;
  static MS_PER_MPH = 0.44704;
  static METERS_PER_MILE = 1609.34;

  // Truck class defaults
  static TRUCK_DEFAULTS = {
    class_8_sleeper: {
      Crr: 0.006, // Rolling resistance coefficient
      Cd: 0.65, // Drag coefficient
      frontalArea: 10, // m² (typical semi-truck frontal area)
      drivetrainEff: 0.92, // Drivetrain efficiency
      engineEff: 0.42, // Diesel engine thermal efficiency
      emptyWeight: 35000, // lbs (tractor + empty trailer)
    },
    class_8_day_cab: {
      Crr: 0.006,
      Cd: 0.62, // Slightly lower without sleeper
      frontalArea: 9.5,
      drivetrainEff: 0.92,
      engineEff: 0.42,
      emptyWeight: 32000,
    },
    class_7: {
      Crr: 0.007,
      Cd: 0.55,
      frontalArea: 7,
      drivetrainEff: 0.90,
      engineEff: 0.40,
      emptyWeight: 20000,
    },
  };

  /**
   * Main calculation method
   * @param {Object} route - Route data with grade segments
   * @param {Object} truck - Truck profile
   * @returns {Object} Fuel consumption results
   */
  calculate(route, truck) {
    // Validate inputs
    const validation = this.validateInputs(route, truck);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error,
        fuel_gallons: null,
        mpg: null,
      };
    }

    const params = this.getTruckParams(truck);
    const totalWeight = this.calculateTotalWeight(truck, route.load_weight_lbs);

    // If no grade segments provided, assume flat terrain
    const segments =
      route.grade_segments && route.grade_segments.length > 0
        ? route.grade_segments
        : [{ grade: 0, distance: route.miles }];

    let totalFuelGallons = 0;
    const breakdownBySegment = [];

    for (const segment of segments) {
      const segmentDistance = segment.distance || segment.end_mile - segment.start_mile;
      const segmentGrade = segment.grade || segment.avg_grade || 0;
      const segmentSpeed = segment.avg_speed_mph || truck.avg_speed_mph || 60;

      const segmentFuel = this.calculateSegment(
        segmentDistance,
        segmentGrade,
        totalWeight,
        segmentSpeed,
        params
      );

      totalFuelGallons += segmentFuel;

      breakdownBySegment.push({
        miles: segmentDistance,
        grade_pct: segmentGrade,
        speed_mph: segmentSpeed,
        fuel_gallons: Math.round(segmentFuel * 100) / 100,
        mpg: segmentDistance / segmentFuel,
      });
    }

    const totalMiles = route.miles || segments.reduce((sum, s) => sum + (s.distance || s.end_mile - s.start_mile), 0);

    return {
      success: true,
      fuel_gallons: Math.round(totalFuelGallons * 100) / 100,
      mpg: Math.round((totalMiles / totalFuelGallons) * 100) / 100,
      total_miles: totalMiles,
      total_weight_lbs: totalWeight,
      breakdown_by_segment: breakdownBySegment,
      params_used: {
        Crr: params.Crr,
        Cd: params.Cd,
        frontalArea: params.frontalArea,
        drivetrainEff: params.drivetrainEff,
        engineEff: params.engineEff,
      },
    };
  }

  /**
   * Calculate fuel consumption for a single segment
   * @param {number} miles - Distance in miles
   * @param {number} gradePct - Grade percentage (positive = uphill)
   * @param {number} weightLbs - Total vehicle weight in lbs
   * @param {number} speedMph - Average speed in mph
   * @param {Object} params - Truck parameters
   * @returns {number} Fuel consumption in gallons
   */
  calculateSegment(miles, gradePct, weightLbs, speedMph, params) {
    // Convert units to SI
    const weightKg = weightLbs * PhysicsEngine.KG_PER_LB;
    const speedMs = speedMph * PhysicsEngine.MS_PER_MPH;
    const distanceM = miles * PhysicsEngine.METERS_PER_MILE;
    const gradeRad = Math.atan(gradePct / 100);

    // Calculate forces
    const rollingResistance =
      params.Crr * weightKg * PhysicsEngine.GRAVITY * Math.cos(gradeRad);

    const gradeResistance =
      weightKg * PhysicsEngine.GRAVITY * Math.sin(gradeRad);

    const aeroDrag =
      0.5 *
      params.Cd *
      params.frontalArea *
      PhysicsEngine.AIR_DENSITY *
      speedMs *
      speedMs;

    // Total force (can be negative on downhill)
    let totalForce = rollingResistance + gradeResistance + aeroDrag;

    // On steep downhills, engine may not need fuel (engine braking)
    // But we still need some fuel for idling and accessories
    const minForce = rollingResistance * 0.3; // Minimum 30% of rolling resistance
    totalForce = Math.max(totalForce, minForce);

    // Calculate work done
    const workJoules = totalForce * distanceM;

    // Calculate fuel consumption
    // Energy needed = work / (drivetrain_eff * engine_eff)
    const energyNeededMJ =
      workJoules / (params.drivetrainEff * params.engineEff) / 1e6;

    // Convert to fuel
    const fuelLiters = energyNeededMJ / PhysicsEngine.DIESEL_ENERGY;
    const fuelGallons = fuelLiters * PhysicsEngine.GALLONS_PER_LITER;

    return Math.max(fuelGallons, 0.01); // Minimum fuel for segment
  }

  /**
   * Get truck parameters from profile or defaults
   * @param {Object} truck - Truck profile
   * @returns {Object} Truck parameters
   */
  getTruckParams(truck) {
    // Determine truck class
    const truckType = truck.type?.toLowerCase() || '';
    const truckClass = truck.truck_class?.toLowerCase() || '';

    let defaults;
    if (truckType.includes('day') || truckClass.includes('day')) {
      defaults = PhysicsEngine.TRUCK_DEFAULTS.class_8_day_cab;
    } else if (truckType.includes('class_7') || truckClass === 'class_7') {
      defaults = PhysicsEngine.TRUCK_DEFAULTS.class_7;
    } else {
      defaults = PhysicsEngine.TRUCK_DEFAULTS.class_8_sleeper;
    }

    // Allow overrides from truck profile
    return {
      Crr: truck.rolling_resistance || defaults.Crr,
      Cd: truck.drag_coefficient || defaults.Cd,
      frontalArea: truck.frontal_area || defaults.frontalArea,
      drivetrainEff: truck.drivetrain_efficiency || defaults.drivetrainEff,
      engineEff: truck.engine_efficiency || defaults.engineEff,
      emptyWeight: truck.empty_weight || defaults.emptyWeight,
    };
  }

  /**
   * Calculate total vehicle weight
   * @param {Object} truck - Truck profile
   * @param {number} loadWeight - Cargo weight in lbs
   * @returns {number} Total weight in lbs
   */
  calculateTotalWeight(truck, loadWeight) {
    const params = this.getTruckParams(truck);
    const cargoWeight = loadWeight || truck.load_weight_lbs || 0;
    return params.emptyWeight + cargoWeight;
  }

  /**
   * Validate inputs
   * @param {Object} route - Route data
   * @param {Object} truck - Truck profile
   * @returns {Object} Validation result
   */
  validateInputs(route, truck) {
    if (!route) {
      return { valid: false, error: 'Route data is required' };
    }

    if (!route.miles && (!route.grade_segments || route.grade_segments.length === 0)) {
      return { valid: false, error: 'Route must have miles or grade_segments' };
    }

    if (route.miles && (route.miles < 0 || route.miles > 5000)) {
      return { valid: false, error: 'Route miles must be between 0 and 5000' };
    }

    if (!truck) {
      return { valid: false, error: 'Truck data is required' };
    }

    const loadWeight = route.load_weight_lbs || truck.load_weight_lbs || 0;
    if (loadWeight < 0 || loadWeight > 50000) {
      return { valid: false, error: 'Load weight must be between 0 and 50,000 lbs' };
    }

    // Validate grade segments if present
    if (route.grade_segments) {
      for (const seg of route.grade_segments) {
        const grade = seg.grade || seg.avg_grade || 0;
        if (grade < -20 || grade > 20) {
          return { valid: false, error: 'Grade must be between -20% and 20%' };
        }
      }
    }

    return { valid: true };
  }

  /**
   * Estimate time for route
   * @param {Object} route - Route data
   * @param {Object} truck - Truck profile
   * @returns {number} Estimated hours
   */
  estimateTime(route, truck) {
    const avgSpeed = truck.avg_speed_mph || 55; // Account for stops, traffic
    const drivingHours = route.miles / avgSpeed;

    // Add breaks (30 min every 4 hours per DOT)
    const requiredBreaks = Math.floor(drivingHours / 4);
    const breakTime = requiredBreaks * 0.5;

    // Add loading/unloading time
    const loadUnloadTime = 1.5; // 1.5 hours average

    return Math.round((drivingHours + breakTime + loadUnloadTime) * 100) / 100;
  }

  /**
   * Quick MPG estimate without full calculation
   * Useful for initial filtering before detailed analysis
   * @param {number} miles - Distance
   * @param {number} avgGrade - Average grade percentage
   * @param {string} truckClass - Truck class identifier
   * @returns {number} Estimated MPG
   */
  quickEstimateMpg(miles, avgGrade = 0, truckClass = 'class_8_sleeper') {
    const defaults = PhysicsEngine.TRUCK_DEFAULTS[truckClass] ||
      PhysicsEngine.TRUCK_DEFAULTS.class_8_sleeper;

    // Base MPG for flat terrain at average weight
    const baseMpg = 6.5;

    // Grade adjustment: -0.3 MPG per 1% average grade
    const gradeAdjustment = avgGrade * -0.3;

    // Efficiency adjustment based on truck class
    const effAdjustment = defaults.engineEff > 0.41 ? 0.2 : 0;

    return Math.max(baseMpg + gradeAdjustment + effAdjustment, 3.0);
  }
}

// Export singleton instance for convenience
export const physicsEngine = new PhysicsEngine();

export default PhysicsEngine;
