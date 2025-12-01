/**
 * Personalization Engine for Driver-Specific Predictions
 * Story 1.3: Personalization Engine Service
 *
 * Adjusts physics baseline predictions based on driver-specific patterns:
 * - efficiency_factor: Overall driving efficiency vs baseline
 * - grade_sensitivity: How driver handles hills
 * - flat_terrain_adjustment: Performance on flat routes
 *
 * Uses linear regression to learn coefficients from trip history.
 */

export class PersonalizationEngine {
  // Default coefficients for new drivers
  static DEFAULT_COEFFICIENTS = {
    efficiency_factor: 1.0, // Multiplier on baseline MPG
    grade_sensitivity: 1.0, // Multiplier on grade impact
    flat_terrain_adjustment: 0.0, // MPG offset for flat routes
    route_familiarity_bonus: 0.02, // Bonus per familiar corridor trip
    max_familiarity_bonus: 0.1, // Cap on familiarity bonus
  };

  // Minimum trips before we start personalizing
  static MIN_TRIPS_FOR_PERSONALIZATION = 3;

  // Rolling window for coefficient calculation
  static TRAINING_WINDOW = 20; // Last 20 trips

  /**
   * Adjust physics baseline with personalization
   * @param {Object} physicsResult - Output from PhysicsEngine.calculate()
   * @param {Object} driverModel - Driver model with coefficients
   * @param {Object} context - Additional context (corridor familiarity, etc.)
   * @returns {Object} Adjusted prediction
   */
  adjust(physicsResult, driverModel, context = {}) {
    if (!physicsResult.success) {
      return physicsResult;
    }

    const coefficients = this.getCoefficients(driverModel);
    const baselineMpg = physicsResult.mpg;

    // Calculate average grade from segments
    const avgGrade = this.calculateAverageGrade(physicsResult.breakdown_by_segment);

    // Apply efficiency factor (general driving style)
    let adjustedMpg = baselineMpg * coefficients.efficiency_factor;

    // Apply grade sensitivity (how well driver handles hills)
    if (Math.abs(avgGrade) > 0.5) {
      // Only apply on routes with significant grade
      const gradeImpact = (avgGrade / 100) * 2; // Base impact
      const personalizedImpact = gradeImpact * coefficients.grade_sensitivity;
      adjustedMpg -= personalizedImpact;
    }

    // Apply flat terrain adjustment
    if (Math.abs(avgGrade) < 0.5) {
      adjustedMpg += coefficients.flat_terrain_adjustment;
    }

    // Apply route familiarity bonus
    if (context.corridor_trip_count && context.corridor_trip_count > 0) {
      const familiarityBonus = Math.min(
        context.corridor_trip_count * coefficients.route_familiarity_bonus,
        coefficients.max_familiarity_bonus
      );
      adjustedMpg *= 1 + familiarityBonus;
    }

    // Ensure MPG stays in reasonable range
    adjustedMpg = Math.max(adjustedMpg, 3.0);
    adjustedMpg = Math.min(adjustedMpg, 12.0);

    // Recalculate fuel from adjusted MPG
    const adjustedFuelGallons = physicsResult.total_miles / adjustedMpg;

    return {
      success: true,
      baseline_mpg: baselineMpg,
      personalized_mpg: Math.round(adjustedMpg * 100) / 100,
      fuel_gallons: Math.round(adjustedFuelGallons * 100) / 100,
      total_miles: physicsResult.total_miles,
      adjustments: {
        efficiency_factor: coefficients.efficiency_factor,
        grade_sensitivity: coefficients.grade_sensitivity,
        flat_terrain_adjustment: coefficients.flat_terrain_adjustment,
        familiarity_bonus: context.corridor_trip_count
          ? Math.min(
              context.corridor_trip_count * coefficients.route_familiarity_bonus,
              coefficients.max_familiarity_bonus
            )
          : 0,
      },
      driver_model_version: driverModel?.model_version || 0,
      trips_completed: driverModel?.trips_completed || 0,
    };
  }

  /**
   * Get coefficients from driver model or defaults
   * @param {Object} driverModel - Driver model from database
   * @returns {Object} Coefficients to use
   */
  getCoefficients(driverModel) {
    if (!driverModel || driverModel.trips_completed < PersonalizationEngine.MIN_TRIPS_FOR_PERSONALIZATION) {
      return PersonalizationEngine.DEFAULT_COEFFICIENTS;
    }

    return {
      efficiency_factor: parseFloat(driverModel.efficiency_factor) || PersonalizationEngine.DEFAULT_COEFFICIENTS.efficiency_factor,
      grade_sensitivity: parseFloat(driverModel.grade_sensitivity) || PersonalizationEngine.DEFAULT_COEFFICIENTS.grade_sensitivity,
      flat_terrain_adjustment: parseFloat(driverModel.flat_terrain_adjustment) || PersonalizationEngine.DEFAULT_COEFFICIENTS.flat_terrain_adjustment,
      route_familiarity_bonus: PersonalizationEngine.DEFAULT_COEFFICIENTS.route_familiarity_bonus,
      max_familiarity_bonus: PersonalizationEngine.DEFAULT_COEFFICIENTS.max_familiarity_bonus,
      // Include any custom coefficients from the JSONB field
      ...(driverModel.coefficients || {}),
    };
  }

  /**
   * Calculate average grade from segment breakdown
   * @param {Array} segments - Segment breakdown from physics engine
   * @returns {number} Weighted average grade percentage
   */
  calculateAverageGrade(segments) {
    if (!segments || segments.length === 0) {
      return 0;
    }

    let totalMiles = 0;
    let weightedGrade = 0;

    for (const seg of segments) {
      const miles = seg.miles || 0;
      const grade = seg.grade_pct || 0;
      weightedGrade += miles * Math.abs(grade);
      totalMiles += miles;
    }

    return totalMiles > 0 ? weightedGrade / totalMiles : 0;
  }

  /**
   * Retrain driver model from trip history
   * Uses simple linear regression on efficiency
   * @param {Array} tripCompletions - Array of completed trips with predictions and actuals
   * @param {Object} currentModel - Current driver model
   * @returns {Object} Updated coefficients
   */
  retrain(tripCompletions, currentModel = null) {
    if (!tripCompletions || tripCompletions.length < PersonalizationEngine.MIN_TRIPS_FOR_PERSONALIZATION) {
      return {
        success: false,
        reason: `Need at least ${PersonalizationEngine.MIN_TRIPS_FOR_PERSONALIZATION} trips to train`,
        coefficients: PersonalizationEngine.DEFAULT_COEFFICIENTS,
      };
    }

    // Use most recent trips within training window
    const recentTrips = tripCompletions
      .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))
      .slice(0, PersonalizationEngine.TRAINING_WINDOW)
      .filter(t => t.data_quality_score >= 0.5); // Only use quality data

    if (recentTrips.length < PersonalizationEngine.MIN_TRIPS_FOR_PERSONALIZATION) {
      return {
        success: false,
        reason: 'Not enough quality trips for training',
        coefficients: currentModel?.coefficients || PersonalizationEngine.DEFAULT_COEFFICIENTS,
      };
    }

    // Calculate efficiency factor
    // efficiency_factor = avg(actual_mpg / predicted_physics_mpg)
    let efficiencySum = 0;
    let efficiencyCount = 0;

    // Separate flat vs hilly trips for grade sensitivity
    const flatTrips = [];
    const hillyTrips = [];

    for (const trip of recentTrips) {
      const predictedMpg = trip.predicted_fuel_gallons > 0
        ? trip.route_miles / trip.predicted_fuel_gallons
        : null;
      const actualMpg = trip.actual_fuel_gallons > 0
        ? trip.route_miles / trip.actual_fuel_gallons
        : null;

      if (predictedMpg && actualMpg && predictedMpg > 0) {
        const ratio = actualMpg / predictedMpg;
        // Filter out extreme outliers
        if (ratio > 0.5 && ratio < 2.0) {
          efficiencySum += ratio;
          efficiencyCount++;

          // Categorize by terrain
          const avgGrade = Math.abs(trip.avg_grade || 0);
          if (avgGrade < 1) {
            flatTrips.push({ predicted: predictedMpg, actual: actualMpg, ratio });
          } else {
            hillyTrips.push({ predicted: predictedMpg, actual: actualMpg, ratio, grade: avgGrade });
          }
        }
      }
    }

    // Calculate coefficients
    const efficiency_factor = efficiencyCount > 0
      ? Math.round((efficiencySum / efficiencyCount) * 1000) / 1000
      : 1.0;

    // Calculate flat terrain adjustment
    let flat_terrain_adjustment = 0;
    if (flatTrips.length >= 2) {
      const avgFlatRatio = flatTrips.reduce((s, t) => s + t.ratio, 0) / flatTrips.length;
      // If consistently better on flat routes, add positive adjustment
      flat_terrain_adjustment = Math.round((avgFlatRatio - efficiency_factor) * 1000) / 1000;
    }

    // Calculate grade sensitivity
    let grade_sensitivity = 1.0;
    if (hillyTrips.length >= 2) {
      const avgHillyRatio = hillyTrips.reduce((s, t) => s + t.ratio, 0) / hillyTrips.length;
      // If ratio on hilly routes differs from flat, adjust sensitivity
      if (efficiency_factor > 0) {
        grade_sensitivity = Math.round((efficiency_factor / avgHillyRatio) * 1000) / 1000;
        grade_sensitivity = Math.max(0.5, Math.min(1.5, grade_sensitivity));
      }
    }

    // Calculate model accuracy
    let totalError = 0;
    for (const trip of recentTrips) {
      if (trip.predicted_profit && trip.actual_profit) {
        totalError += Math.abs(trip.predicted_profit - trip.actual_profit);
      }
    }
    const avgError = totalError / recentTrips.length;
    const avgProfit = recentTrips.reduce((s, t) => s + Math.abs(t.actual_profit || 0), 0) / recentTrips.length;
    const accuracy = avgProfit > 0 ? Math.max(0, 1 - avgError / avgProfit) : 0.5;

    const newCoefficients = {
      efficiency_factor: Math.max(0.7, Math.min(1.3, efficiency_factor)),
      grade_sensitivity,
      flat_terrain_adjustment: Math.max(-0.5, Math.min(0.5, flat_terrain_adjustment)),
    };

    return {
      success: true,
      coefficients: newCoefficients,
      model_accuracy: Math.round(accuracy * 100) / 100,
      training_samples: recentTrips.length,
      flat_samples: flatTrips.length,
      hilly_samples: hillyTrips.length,
      model_version: (currentModel?.model_version || 0) + 1,
    };
  }

  /**
   * Initialize default model for new driver
   * @param {Object} truckProfile - Optional truck profile for hints
   * @returns {Object} Initial driver model
   */
  initializeModel(truckProfile = null) {
    const coefficients = { ...PersonalizationEngine.DEFAULT_COEFFICIENTS };

    // Slight adjustments based on truck type
    if (truckProfile) {
      const truckType = (truckProfile.type || '').toLowerCase();

      // Newer trucks tend to be more efficient
      if (truckProfile.year && truckProfile.year >= 2020) {
        coefficients.efficiency_factor = 1.03;
      }

      // Aerodynamic packages
      if (truckProfile.has_aero_package || truckType.includes('aero')) {
        coefficients.efficiency_factor *= 1.02;
      }
    }

    return {
      efficiency_factor: coefficients.efficiency_factor,
      grade_sensitivity: coefficients.grade_sensitivity,
      flat_terrain_adjustment: coefficients.flat_terrain_adjustment,
      coefficients: coefficients,
      trips_completed: 0,
      model_accuracy: null,
      model_version: 1,
    };
  }
}

/**
 * Static method for retraining from API endpoint
 * @param {Array} tripCompletions - Array of completed trips
 * @returns {Object} New coefficients
 */
PersonalizationEngine.retrain = function(tripCompletions) {
  const engine = new PersonalizationEngine();
  const result = engine.retrain(tripCompletions);

  if (result.success) {
    return result.coefficients;
  }

  return PersonalizationEngine.DEFAULT_COEFFICIENTS;
};

// Export singleton instance for convenience
export const personalizationEngine = new PersonalizationEngine();

export default PersonalizationEngine;
