/**
 * Network Blender for Collective Intelligence
 * Story 1.4: Network Blender Service
 *
 * Combines personal predictions with network intelligence:
 * - Weighted average based on data density
 * - Confidence calculation from multiple signals
 * - Seasonal factor application
 *
 * Enables drivers to benefit from collective wisdom while
 * maintaining personalized accuracy.
 */

export class NetworkBlender {
  // Blend weights by data density
  static BLEND_WEIGHTS = {
    HIGH: { personal: 0.5, network: 0.5 }, // 100+ trips
    MEDIUM: { personal: 0.65, network: 0.35 }, // 25-99 trips
    LOW: { personal: 0.8, network: 0.2 }, // 10-24 trips
    SPARSE: { personal: 0.95, network: 0.05 }, // <10 trips
    NONE: { personal: 1.0, network: 0.0 }, // No network data
  };

  // Confidence thresholds
  static CONFIDENCE_FACTORS = {
    base: 0.5, // Starting confidence
    network_bonus_max: 0.3, // Max bonus from network data
    personal_trips_bonus_max: 0.15, // Max bonus from personal history
    model_accuracy_weight: 0.1, // Weight of model accuracy
  };

  /**
   * Blend personal prediction with network intelligence
   * @param {Object} personalResult - Output from PersonalizationEngine.adjust()
   * @param {Object} corridorStats - Network corridor statistics
   * @param {Object} context - Additional context
   * @returns {Object} Blended prediction with confidence
   */
  blend(personalResult, corridorStats, context = {}) {
    if (!personalResult.success) {
      return personalResult;
    }

    const personalMpg = personalResult.personalized_mpg;
    const density = corridorStats?.data_density || 'NONE';
    const weights = this.getBlendWeights(density, context);

    let blendedMpg;
    let networkMpg = null;

    if (corridorStats && corridorStats.avg_mpg) {
      networkMpg = this.getNetworkMpg(corridorStats, context);
      blendedMpg =
        personalMpg * weights.personal + networkMpg * weights.network;
    } else {
      blendedMpg = personalMpg;
    }

    // Apply seasonal factor if available
    if (corridorStats?.seasonal_factors && context.month) {
      const quarter = this.monthToQuarter(context.month);
      const seasonalFactor = corridorStats.seasonal_factors[quarter] || 1.0;
      blendedMpg *= seasonalFactor;
    }

    // Ensure MPG stays reasonable
    blendedMpg = Math.max(blendedMpg, 3.0);
    blendedMpg = Math.min(blendedMpg, 12.0);

    // Calculate confidence score
    const confidence = this.calculateConfidence(
      personalResult,
      corridorStats,
      context
    );

    // Recalculate fuel from blended MPG
    const blendedFuelGallons = personalResult.total_miles / blendedMpg;

    return {
      success: true,
      baseline_mpg: personalResult.baseline_mpg,
      personalized_mpg: personalResult.personalized_mpg,
      network_mpg: networkMpg,
      final_mpg: Math.round(blendedMpg * 100) / 100,
      fuel_gallons: Math.round(blendedFuelGallons * 100) / 100,
      total_miles: personalResult.total_miles,
      confidence: Math.round(confidence * 100) / 100,
      blend_weights: weights,
      network_insight: corridorStats
        ? {
            corridor_trips: corridorStats.trip_count || 0,
            data_density: density,
            avg_mpg: corridorStats.avg_mpg,
            std_dev_mpg: corridorStats.std_dev_mpg,
            seasonal_factor: corridorStats.seasonal_factors?.[this.monthToQuarter(context.month)] || null,
          }
        : null,
      adjustments: personalResult.adjustments,
    };
  }

  /**
   * Get blend weights based on data density and context
   * @param {string} density - Data density level
   * @param {Object} context - Additional context
   * @returns {Object} Personal and network weights
   */
  getBlendWeights(density, context = {}) {
    const baseWeights =
      NetworkBlender.BLEND_WEIGHTS[density] ||
      NetworkBlender.BLEND_WEIGHTS.NONE;

    // Adjust weights if driver has many trips on this corridor
    if (context.personal_corridor_trips && context.personal_corridor_trips >= 5) {
      // Driver knows this route well, weight personal more
      const familiarity = Math.min(context.personal_corridor_trips / 20, 0.3);
      return {
        personal: Math.min(baseWeights.personal + familiarity, 0.95),
        network: Math.max(baseWeights.network - familiarity, 0.05),
      };
    }

    return baseWeights;
  }

  /**
   * Get network MPG adjusted for truck class
   * @param {Object} corridorStats - Network corridor statistics
   * @param {Object} context - Additional context including truck class
   * @returns {number} Network MPG for this truck class
   */
  getNetworkMpg(corridorStats, context = {}) {
    // Try to get class-specific stats first
    if (context.truck_class && corridorStats.stats_by_class) {
      const classStats = corridorStats.stats_by_class[context.truck_class];
      if (classStats && classStats.avg_mpg && classStats.count >= 5) {
        return classStats.avg_mpg;
      }
    }

    // Fall back to overall average
    return corridorStats.avg_mpg;
  }

  /**
   * Calculate confidence score from multiple signals
   * @param {Object} personalResult - Personal prediction result
   * @param {Object} corridorStats - Network corridor statistics
   * @param {Object} context - Additional context
   * @returns {number} Confidence score 0-1
   */
  calculateConfidence(personalResult, corridorStats, context = {}) {
    const factors = NetworkBlender.CONFIDENCE_FACTORS;
    let confidence = factors.base;

    // Network data bonus
    if (corridorStats) {
      const tripCount = corridorStats.trip_count || 0;
      // Logarithmic scale: more trips = higher confidence, but diminishing returns
      const networkBonus =
        Math.min(Math.log10(tripCount + 1) / 3, 1) * factors.network_bonus_max;
      confidence += networkBonus;

      // Lower confidence if high variance in network data
      if (corridorStats.std_dev_mpg && corridorStats.avg_mpg) {
        const cv = corridorStats.std_dev_mpg / corridorStats.avg_mpg; // Coefficient of variation
        if (cv > 0.15) {
          confidence -= cv * 0.1; // Penalty for high variance
        }
      }
    }

    // Personal history bonus
    const personalTrips = personalResult.trips_completed || 0;
    const personalBonus =
      Math.min(personalTrips / 20, 1) * factors.personal_trips_bonus_max;
    confidence += personalBonus;

    // Model accuracy factor
    if (context.model_accuracy) {
      confidence += context.model_accuracy * factors.model_accuracy_weight;
    }

    // Route familiarity bonus
    if (context.personal_corridor_trips && context.personal_corridor_trips >= 3) {
      confidence += 0.05;
    }

    // Ensure confidence is bounded
    return Math.max(0.1, Math.min(0.99, confidence));
  }

  /**
   * Convert month to quarter string
   * @param {number} month - Month number (1-12)
   * @returns {string} Quarter string (Q1-Q4)
   */
  monthToQuarter(month) {
    if (!month) return 'Q1';
    const m = parseInt(month);
    if (m <= 3) return 'Q1';
    if (m <= 6) return 'Q2';
    if (m <= 9) return 'Q3';
    return 'Q4';
  }

  /**
   * Generate explanation for prediction
   * @param {Object} blendedResult - Output from blend()
   * @returns {Array} Array of explanation strings
   */
  generateExplanation(blendedResult) {
    const explanations = [];

    // Route info
    explanations.push(
      `Route is ${blendedResult.total_miles} miles`
    );

    // Personal vs baseline
    if (blendedResult.personalized_mpg !== blendedResult.baseline_mpg) {
      const diff = blendedResult.personalized_mpg - blendedResult.baseline_mpg;
      const pct = Math.round((diff / blendedResult.baseline_mpg) * 100);
      if (pct > 0) {
        explanations.push(
          `Your truck typically gets ${pct}% better than average`
        );
      } else if (pct < 0) {
        explanations.push(
          `Your truck typically uses ${Math.abs(pct)}% more fuel than average`
        );
      }
    }

    // Network insight
    if (blendedResult.network_insight) {
      const ni = blendedResult.network_insight;
      if (ni.corridor_trips > 0) {
        explanations.push(
          `${ni.corridor_trips} drivers have run this corridor (${ni.data_density.toLowerCase()} data)`
        );
        if (ni.avg_mpg) {
          explanations.push(
            `Network average is ${ni.avg_mpg.toFixed(1)} MPG`
          );
        }
      }
    }

    // Confidence explanation
    if (blendedResult.confidence >= 0.8) {
      explanations.push('High confidence based on strong historical data');
    } else if (blendedResult.confidence >= 0.6) {
      explanations.push('Moderate confidence - prediction likely accurate');
    } else {
      explanations.push('Lower confidence - actual results may vary');
    }

    return explanations;
  }

  /**
   * Determine recommendation based on prediction
   * @param {number} predictedProfit - Predicted profit amount
   * @param {number} confidence - Confidence score
   * @param {Object} context - Additional context
   * @returns {string} Recommendation: TAKE, PASS, or CONSIDER
   */
  getRecommendation(predictedProfit, confidence, context = {}) {
    const minProfit = context.min_profit_threshold || 200;
    const minConfidence = context.min_confidence_threshold || 0.5;

    if (predictedProfit >= 500 && confidence >= 0.7) {
      return 'TAKE';
    }

    if (predictedProfit < 0) {
      return 'PASS';
    }

    if (predictedProfit < minProfit) {
      return 'PASS';
    }

    if (confidence < minConfidence) {
      return 'CONSIDER';
    }

    if (predictedProfit >= minProfit && confidence >= minConfidence) {
      return 'CONSIDER';
    }

    return 'CONSIDER';
  }
}

// Export singleton instance for convenience
export const networkBlender = new NetworkBlender();

export default NetworkBlender;
