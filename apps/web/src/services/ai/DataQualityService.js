/**
 * Data Quality Service
 * Story 3.6: Anomaly Detection & Data Quality
 *
 * Validates trip completion data and assigns quality scores:
 * - Detects impossible/improbable values
 * - Flags anomalies that could corrupt the learning model
 * - Assigns data_quality_score (0-1)
 * - Returns detailed issues for review
 */

export class DataQualityService {
  // Physics-based constraints
  static CONSTRAINTS = {
    // MPG constraints for loaded Class 8 trucks
    MIN_REALISTIC_MPG: 3.0,
    MAX_REALISTIC_MPG: 12.0,
    TYPICAL_MIN_MPG: 5.0,
    TYPICAL_MAX_MPG: 9.0,

    // Speed constraints (miles per hour)
    MIN_AVG_SPEED: 20, // Probably stuck in traffic
    MAX_AVG_SPEED: 75, // Over highway speed limits
    MAX_LEGAL_SPEED: 65, // Most states' truck limit

    // Fuel price constraints ($/gallon)
    MIN_FUEL_PRICE: 2.00,
    MAX_FUEL_PRICE: 7.00,

    // Rate constraints ($/mile)
    MIN_RATE_PER_MILE: 0.50,
    MAX_RATE_PER_MILE: 10.00,

    // Variance thresholds
    MAX_FUEL_VARIANCE_PERCENT: 50,
    MAX_PROFIT_VARIANCE_PERCENT: 100,
    MAX_TIME_VARIANCE_PERCENT: 50,
  };

  /**
   * Assess quality of trip completion data
   * @param {Object} tripData - Trip completion data
   * @returns {Object} Quality assessment
   */
  assessQuality(tripData) {
    const issues = [];
    let score = 1.0; // Start with perfect score
    let flagged = false;

    const {
      actual_fuel_gallons,
      actual_fuel_cost,
      actual_revenue,
      actual_time_hours,
      route_miles,
      load_weight_lbs,
      predicted_fuel_gallons,
      predicted_profit,
      predicted_time_hours,
      context_tags = [],
    } = tripData;

    // Calculate derived values
    const actualMpg = route_miles / actual_fuel_gallons;
    const fuelPricePerGallon = actual_fuel_cost / actual_fuel_gallons;
    const avgSpeed = route_miles / actual_time_hours;
    const actualProfit = actual_revenue - actual_fuel_cost;

    // 1. MPG Checks
    if (actualMpg < DataQualityService.CONSTRAINTS.MIN_REALISTIC_MPG) {
      issues.push({
        type: "MPG_TOO_LOW",
        severity: "high",
        message: `MPG ${actualMpg.toFixed(1)} is below physical minimum`,
        value: actualMpg,
        threshold: DataQualityService.CONSTRAINTS.MIN_REALISTIC_MPG,
      });
      score -= 0.4;
      flagged = true;
    } else if (actualMpg > DataQualityService.CONSTRAINTS.MAX_REALISTIC_MPG) {
      issues.push({
        type: "MPG_TOO_HIGH",
        severity: "high",
        message: `MPG ${actualMpg.toFixed(1)} exceeds physical maximum`,
        value: actualMpg,
        threshold: DataQualityService.CONSTRAINTS.MAX_REALISTIC_MPG,
      });
      score -= 0.4;
      flagged = true;
    } else if (actualMpg < DataQualityService.CONSTRAINTS.TYPICAL_MIN_MPG) {
      issues.push({
        type: "MPG_UNUSUALLY_LOW",
        severity: "medium",
        message: `MPG ${actualMpg.toFixed(1)} is unusually low`,
        value: actualMpg,
      });
      score -= 0.1;
    } else if (actualMpg > DataQualityService.CONSTRAINTS.TYPICAL_MAX_MPG) {
      issues.push({
        type: "MPG_UNUSUALLY_HIGH",
        severity: "medium",
        message: `MPG ${actualMpg.toFixed(1)} is unusually high`,
        value: actualMpg,
      });
      score -= 0.1;
    }

    // 2. Speed Checks
    if (avgSpeed > DataQualityService.CONSTRAINTS.MAX_AVG_SPEED) {
      issues.push({
        type: "SPEED_TOO_HIGH",
        severity: "high",
        message: `Average speed ${avgSpeed.toFixed(0)} mph exceeds maximum`,
        value: avgSpeed,
        threshold: DataQualityService.CONSTRAINTS.MAX_AVG_SPEED,
      });
      score -= 0.3;
      flagged = true;
    } else if (avgSpeed < DataQualityService.CONSTRAINTS.MIN_AVG_SPEED) {
      issues.push({
        type: "SPEED_TOO_LOW",
        severity: "low",
        message: `Average speed ${avgSpeed.toFixed(0)} mph is very low`,
        value: avgSpeed,
      });
      // Don't penalize much - could be legitimate traffic
      score -= 0.05;
    }

    // 3. Fuel Price Checks
    if (fuelPricePerGallon < DataQualityService.CONSTRAINTS.MIN_FUEL_PRICE) {
      issues.push({
        type: "FUEL_PRICE_TOO_LOW",
        severity: "medium",
        message: `Fuel price $${fuelPricePerGallon.toFixed(2)}/gal is suspiciously low`,
        value: fuelPricePerGallon,
      });
      score -= 0.15;
    } else if (fuelPricePerGallon > DataQualityService.CONSTRAINTS.MAX_FUEL_PRICE) {
      issues.push({
        type: "FUEL_PRICE_TOO_HIGH",
        severity: "medium",
        message: `Fuel price $${fuelPricePerGallon.toFixed(2)}/gal is suspiciously high`,
        value: fuelPricePerGallon,
      });
      score -= 0.1;
    }

    // 4. Rate Per Mile Checks
    const ratePerMile = actual_revenue / route_miles;
    if (ratePerMile < DataQualityService.CONSTRAINTS.MIN_RATE_PER_MILE) {
      issues.push({
        type: "RATE_TOO_LOW",
        severity: "low",
        message: `Rate $${ratePerMile.toFixed(2)}/mi is very low`,
        value: ratePerMile,
      });
      score -= 0.05;
    } else if (ratePerMile > DataQualityService.CONSTRAINTS.MAX_RATE_PER_MILE) {
      issues.push({
        type: "RATE_TOO_HIGH",
        severity: "medium",
        message: `Rate $${ratePerMile.toFixed(2)}/mi is unusually high`,
        value: ratePerMile,
      });
      score -= 0.1;
    }

    // 5. Variance Checks (prediction vs actual)
    if (predicted_fuel_gallons && predicted_fuel_gallons > 0) {
      const fuelVariance = Math.abs(
        ((actual_fuel_gallons - predicted_fuel_gallons) / predicted_fuel_gallons) * 100
      );
      if (fuelVariance > DataQualityService.CONSTRAINTS.MAX_FUEL_VARIANCE_PERCENT) {
        issues.push({
          type: "FUEL_VARIANCE_HIGH",
          severity: "medium",
          message: `Fuel variance ${fuelVariance.toFixed(0)}% exceeds threshold`,
          value: fuelVariance,
          threshold: DataQualityService.CONSTRAINTS.MAX_FUEL_VARIANCE_PERCENT,
        });
        score -= 0.15;
      }
    }

    if (predicted_profit) {
      const profitVariance = Math.abs(
        ((actualProfit - predicted_profit) / Math.abs(predicted_profit)) * 100
      );
      if (profitVariance > DataQualityService.CONSTRAINTS.MAX_PROFIT_VARIANCE_PERCENT) {
        issues.push({
          type: "PROFIT_VARIANCE_HIGH",
          severity: "low",
          message: `Profit variance ${profitVariance.toFixed(0)}% is high`,
          value: profitVariance,
        });
        score -= 0.05;
      }
    }

    if (predicted_time_hours && predicted_time_hours > 0) {
      const timeVariance = Math.abs(
        ((actual_time_hours - predicted_time_hours) / predicted_time_hours) * 100
      );
      if (timeVariance > DataQualityService.CONSTRAINTS.MAX_TIME_VARIANCE_PERCENT) {
        issues.push({
          type: "TIME_VARIANCE_HIGH",
          severity: "low",
          message: `Time variance ${timeVariance.toFixed(0)}% is high`,
          value: timeVariance,
        });
        score -= 0.05;
      }
    }

    // 6. Context tag considerations (can explain anomalies)
    if (context_tags.length > 0) {
      const explanatoryTags = [
        "weather_rain",
        "weather_snow",
        "weather_wind",
        "traffic_heavy",
        "traffic_construction",
        "route_detour",
        "mechanical",
      ];

      const hasExplanation = context_tags.some((tag) =>
        explanatoryTags.includes(tag)
      );

      if (hasExplanation && issues.some((i) => i.severity === "medium")) {
        // Context explains some variance - reduce penalty
        score = Math.min(1.0, score + 0.1);
        issues.push({
          type: "CONTEXT_EXPLAINED",
          severity: "info",
          message: "Context tags may explain unusual values",
        });
      }
    }

    // Ensure score stays in valid range
    score = Math.max(0, Math.min(1, score));

    // Flag for review if score is below threshold or has high severity issues
    if (score < 0.5 || issues.some((i) => i.severity === "high")) {
      flagged = true;
    }

    return {
      score: Math.round(score * 100) / 100,
      flagged,
      issues,
      derived: {
        actual_mpg: actualMpg,
        avg_speed_mph: avgSpeed,
        fuel_price_per_gallon: fuelPricePerGallon,
        rate_per_mile: ratePerMile,
        actual_profit: actualProfit,
      },
    };
  }

  /**
   * Check if a single value is within physics constraints
   * @param {string} type - Type of value (mpg, speed, fuel_price, etc.)
   * @param {number} value - Value to check
   * @returns {Object} Validation result
   */
  validateValue(type, value) {
    switch (type) {
      case "mpg":
        return {
          valid:
            value >= DataQualityService.CONSTRAINTS.MIN_REALISTIC_MPG &&
            value <= DataQualityService.CONSTRAINTS.MAX_REALISTIC_MPG,
          typical:
            value >= DataQualityService.CONSTRAINTS.TYPICAL_MIN_MPG &&
            value <= DataQualityService.CONSTRAINTS.TYPICAL_MAX_MPG,
          min: DataQualityService.CONSTRAINTS.MIN_REALISTIC_MPG,
          max: DataQualityService.CONSTRAINTS.MAX_REALISTIC_MPG,
        };

      case "speed":
        return {
          valid:
            value >= DataQualityService.CONSTRAINTS.MIN_AVG_SPEED &&
            value <= DataQualityService.CONSTRAINTS.MAX_AVG_SPEED,
          legal: value <= DataQualityService.CONSTRAINTS.MAX_LEGAL_SPEED,
          min: DataQualityService.CONSTRAINTS.MIN_AVG_SPEED,
          max: DataQualityService.CONSTRAINTS.MAX_AVG_SPEED,
        };

      case "fuel_price":
        return {
          valid:
            value >= DataQualityService.CONSTRAINTS.MIN_FUEL_PRICE &&
            value <= DataQualityService.CONSTRAINTS.MAX_FUEL_PRICE,
          min: DataQualityService.CONSTRAINTS.MIN_FUEL_PRICE,
          max: DataQualityService.CONSTRAINTS.MAX_FUEL_PRICE,
        };

      default:
        return { valid: true };
    }
  }

  /**
   * Get quality level label from score
   * @param {number} score - Quality score (0-1)
   * @returns {string} Quality level
   */
  static getQualityLevel(score) {
    if (score >= 0.9) return "excellent";
    if (score >= 0.7) return "good";
    if (score >= 0.5) return "acceptable";
    if (score >= 0.3) return "poor";
    return "invalid";
  }
}

export default DataQualityService;
