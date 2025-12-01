/**
 * Local Inference Engine - Prediction Orchestrator
 * Story 1.5: Local Inference Engine (Orchestrator)
 *
 * Orchestrates the three-layer prediction pipeline:
 * 1. Physics Engine - Baseline fuel calculation
 * 2. Personalization Engine - Driver-specific adjustments
 * 3. Network Blender - Collective intelligence integration
 *
 * Single entry point for generating complete predictions.
 */

import { PhysicsEngine, physicsEngine } from './PhysicsEngine.js';
import { PersonalizationEngine, personalizationEngine } from './PersonalizationEngine.js';
import { NetworkBlender, networkBlender } from './NetworkBlender.js';

export class LocalInferenceEngine {
  constructor(options = {}) {
    this.physics = options.physicsEngine || physicsEngine;
    this.personalization = options.personalizationEngine || personalizationEngine;
    this.blender = options.networkBlender || networkBlender;
    this.defaultFuelPrice = options.defaultFuelPrice || 3.50; // $/gallon
  }

  /**
   * Generate complete prediction for a load
   * @param {Object} route - Route data with miles, grade segments
   * @param {Object} truck - Truck profile
   * @param {Object} driverModel - Driver model with coefficients
   * @param {Object} networkCache - Network corridor stats
   * @param {Object} context - Additional context (fuel price, rate, etc.)
   * @returns {Object} Complete prediction
   */
  async predict(route, truck, driverModel, networkCache, context = {}) {
    const startTime = Date.now();

    try {
      // Step 1: Physics baseline
      const physicsResult = this.physics.calculate(route, truck);
      if (!physicsResult.success) {
        return this.errorResponse(physicsResult.error, startTime);
      }

      // Step 2: Personalization adjustment
      const personalContext = {
        corridor_trip_count: context.personal_corridor_trips || 0,
      };
      const personalResult = this.personalization.adjust(
        physicsResult,
        driverModel,
        personalContext
      );

      // Step 3: Network blending
      const blendContext = {
        month: context.month || new Date().getMonth() + 1,
        truck_class: truck.truck_class || truck.type || 'class_8_sleeper',
        personal_corridor_trips: context.personal_corridor_trips || 0,
        model_accuracy: driverModel?.model_accuracy || null,
      };
      const blendedResult = this.blender.blend(
        personalResult,
        networkCache,
        blendContext
      );

      // Calculate profit
      const fuelPrice = context.fuel_price || this.defaultFuelPrice;
      const fuelCost = blendedResult.fuel_gallons * fuelPrice;
      const revenue = context.rate_offered || 0;
      const otherCosts = this.calculateOtherCosts(route, context);
      const profit = revenue - fuelCost - otherCosts.total;

      // Generate recommendation
      const recommendation = this.blender.getRecommendation(
        profit,
        blendedResult.confidence,
        {
          min_profit_threshold: context.min_profit_threshold || 200,
          min_confidence_threshold: context.min_confidence_threshold || 0.5,
        }
      );

      // Generate explanations
      const explanation = this.blender.generateExplanation(blendedResult);

      // Add cost-specific explanations
      if (otherCosts.toll_cost > 0) {
        explanation.push(`Estimated tolls: $${otherCosts.toll_cost.toFixed(2)}`);
      }

      const latencyMs = Date.now() - startTime;

      return {
        success: true,
        prediction: {
          fuel_gallons: blendedResult.fuel_gallons,
          fuel_cost: Math.round(fuelCost * 100) / 100,
          time_hours: this.physics.estimateTime(route, truck),
          profit: Math.round(profit * 100) / 100,
          confidence: blendedResult.confidence,
          recommendation,
        },
        breakdown: {
          physics_mpg: physicsResult.mpg,
          personalized_mpg: personalResult.personalized_mpg,
          network_mpg: blendedResult.network_mpg,
          final_mpg: blendedResult.final_mpg,
          blend_weights: blendedResult.blend_weights,
          fuel_price_used: fuelPrice,
        },
        costs: {
          fuel_cost: Math.round(fuelCost * 100) / 100,
          toll_cost: otherCosts.toll_cost,
          other_costs: otherCosts.other,
          total_costs: Math.round((fuelCost + otherCosts.total) * 100) / 100,
        },
        revenue: revenue,
        route: {
          miles: route.miles,
          elevation_gain_ft: route.elevation_gain_ft || route.route_elevation_gain_ft,
          grade_segments: physicsResult.breakdown_by_segment,
          corridor_id: route.corridor_id,
        },
        explanation,
        network_insight: blendedResult.network_insight,
        reasoning: {
          profit_calculation: {
            revenue,
            fuel_cost: Math.round(fuelCost * 100) / 100,
            other_costs: otherCosts.total,
            net_profit: Math.round(profit * 100) / 100,
          },
          confidence_factors: {
            network_trips: blendedResult.network_insight?.corridor_trips || 0,
            personal_trips: personalResult.trips_completed || 0,
            data_density: blendedResult.network_insight?.data_density || 'NONE',
          },
          recommendation_rationale: this.getRecommendationRationale(
            profit,
            blendedResult.confidence,
            recommendation
          ),
        },
        meta: {
          model_version: driverModel?.model_version || 0,
          physics_version: 1,
          latency_ms: latencyMs,
          calculated_at: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('LocalInferenceEngine.predict error:', error);
      return this.errorResponse(error.message, startTime);
    }
  }

  /**
   * Calculate other costs (tolls, etc.)
   * @param {Object} route - Route data
   * @param {Object} context - Additional context
   * @returns {Object} Other costs breakdown
   */
  calculateOtherCosts(route, context = {}) {
    let tollCost = 0;
    let otherCost = 0;

    // Estimate tolls based on route
    // This is a simplified model; real implementation would use toll API
    if (context.toll_estimate) {
      tollCost = context.toll_estimate;
    } else if (route.has_tolls || route.corridor_id?.includes('turnpike')) {
      // Rough estimate: $0.10-0.20 per mile for toll roads
      tollCost = route.miles * 0.12;
    }

    // Lumper fees, detention, etc.
    if (context.lumper_fee) {
      otherCost += context.lumper_fee;
    }

    if (context.detention_hours) {
      // Typical detention rate: $50/hour
      otherCost += context.detention_hours * 50;
    }

    return {
      toll_cost: Math.round(tollCost * 100) / 100,
      other: Math.round(otherCost * 100) / 100,
      total: Math.round((tollCost + otherCost) * 100) / 100,
    };
  }

  /**
   * Get rationale for recommendation
   * @param {number} profit - Predicted profit
   * @param {number} confidence - Confidence score
   * @param {string} recommendation - The recommendation
   * @returns {string} Rationale text
   */
  getRecommendationRationale(profit, confidence, recommendation) {
    switch (recommendation) {
      case 'TAKE':
        if (confidence >= 0.8) {
          return `Strong predicted profit of $${profit.toFixed(2)} with high confidence (${(confidence * 100).toFixed(0)}%)`;
        }
        return `Good predicted profit of $${profit.toFixed(2)} with confidence (${(confidence * 100).toFixed(0)}%)`;

      case 'PASS':
        if (profit < 0) {
          return `Predicted loss of $${Math.abs(profit).toFixed(2)} - recommend declining`;
        }
        return `Low predicted profit of $${profit.toFixed(2)} - below threshold`;

      case 'CONSIDER':
        if (confidence < 0.5) {
          return `Moderate profit potential ($${profit.toFixed(2)}) but lower confidence - verify conditions`;
        }
        return `Acceptable profit ($${profit.toFixed(2)}) - consider based on your schedule`;

      default:
        return `Predicted profit: $${profit.toFixed(2)}, Confidence: ${(confidence * 100).toFixed(0)}%`;
    }
  }

  /**
   * Quick prediction without full pipeline (for filtering/sorting)
   * @param {Object} route - Route data
   * @param {Object} truck - Truck profile
   * @param {number} rate - Rate offered
   * @param {number} fuelPrice - Current fuel price
   * @returns {Object} Quick estimate
   */
  quickEstimate(route, truck, rate, fuelPrice = null) {
    const avgGrade = route.avg_grade || 0;
    const truckClass = truck.truck_class || 'class_8_sleeper';

    const estimatedMpg = this.physics.quickEstimateMpg(
      route.miles,
      avgGrade,
      truckClass
    );

    const fuelGallons = route.miles / estimatedMpg;
    const fuelCost = fuelGallons * (fuelPrice || this.defaultFuelPrice);
    const profit = rate - fuelCost;

    return {
      estimated_mpg: estimatedMpg,
      estimated_fuel_gallons: Math.round(fuelGallons * 10) / 10,
      estimated_profit: Math.round(profit * 100) / 100,
      quick_recommendation:
        profit >= 500 ? 'LIKELY_GOOD' : profit < 0 ? 'LIKELY_BAD' : 'NEEDS_ANALYSIS',
    };
  }

  /**
   * Create error response
   * @param {string} error - Error message
   * @param {number} startTime - Start timestamp
   * @returns {Object} Error response
   */
  errorResponse(error, startTime) {
    return {
      success: false,
      error: {
        code: 'PREDICTION_ERROR',
        message: error,
      },
      meta: {
        latency_ms: Date.now() - startTime,
        calculated_at: new Date().toISOString(),
      },
    };
  }

  /**
   * Batch predict for multiple loads (for feed sorting)
   * @param {Array} loads - Array of load objects
   * @param {Object} truck - Truck profile
   * @param {Object} driverModel - Driver model
   * @param {Map} networkCacheMap - Map of corridor_id -> stats
   * @returns {Array} Array of predictions
   */
  async batchPredict(loads, truck, driverModel, networkCacheMap) {
    const results = [];

    for (const load of loads) {
      const networkCache = networkCacheMap?.get(load.corridor_id) || null;
      const context = {
        rate_offered: load.rate_offered,
        fuel_price: load.fuel_price,
        personal_corridor_trips: load.personal_corridor_trips,
      };

      const prediction = await this.predict(
        load,
        truck,
        driverModel,
        networkCache,
        context
      );

      results.push({
        load_id: load.id,
        ...prediction,
      });
    }

    return results;
  }
}

// Export singleton instance for convenience
export const localInferenceEngine = new LocalInferenceEngine();

export default LocalInferenceEngine;
