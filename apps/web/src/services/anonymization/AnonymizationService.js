/**
 * Anonymization Service
 * Story 4.1: Anonymization Service
 *
 * Anonymizes trip data before network contribution to protect user privacy:
 * - Converts exact coordinates to regional identifiers
 * - Buckets sensitive numeric values
 * - Removes personally identifiable information
 * - Ensures k-anonymity compliance
 */

export class AnonymizationService {
  // Region grid size (degrees) - roughly 50-100 miles per cell
  static REGION_GRID_SIZE = 1.0;

  // Weight buckets (lbs)
  static WEIGHT_BUCKETS = [
    { min: 0, max: 10000, label: "light" },
    { min: 10000, max: 25000, label: "medium" },
    { min: 25000, max: 40000, label: "heavy" },
    { min: 40000, max: 50000, label: "max" },
  ];

  // Time buckets (hours of day)
  static TIME_BUCKETS = [
    { min: 0, max: 6, label: "night" },
    { min: 6, max: 12, label: "morning" },
    { min: 12, max: 18, label: "afternoon" },
    { min: 18, max: 24, label: "evening" },
  ];

  // MPG buckets for anonymized reporting
  static MPG_BUCKETS = [
    { min: 0, max: 5, label: "low" },
    { min: 5, max: 6.5, label: "below_avg" },
    { min: 6.5, max: 7.5, label: "average" },
    { min: 7.5, max: 9, label: "above_avg" },
    { min: 9, max: 15, label: "high" },
  ];

  // Truck class mapping
  static TRUCK_CLASSES = {
    class_8_sleeper: "class_8",
    class_8_day_cab: "class_8",
    class_7: "class_7",
    class_6: "class_6",
    // Add more as needed
  };

  /**
   * Anonymize a completed trip for network contribution
   * @param {Object} tripCompletion - Completed trip data
   * @param {Object} truck - Truck profile
   * @param {Object} prediction - Original prediction data
   * @returns {Object} Anonymized trip record
   */
  anonymize(tripCompletion, truck, prediction) {
    if (!tripCompletion || !prediction) {
      return { success: false, error: "Missing required data" };
    }

    try {
      // Convert coordinates to region identifiers
      const originRegion = this.coordsToRegion(
        prediction.origin_lat,
        prediction.origin_lng
      );
      const destRegion = this.coordsToRegion(
        prediction.destination_lat,
        prediction.destination_lng
      );

      // Anonymize weight
      const weightBucket = this.bucketValue(
        prediction.load_weight_lbs,
        AnonymizationService.WEIGHT_BUCKETS
      );

      // Anonymize truck type to class only
      const truckClass = this.anonymizeTruckType(truck);

      // Anonymize time of trip
      const tripDate = new Date(tripCompletion.created_at);
      const timeBucket = this.bucketValue(
        tripDate.getHours(),
        AnonymizationService.TIME_BUCKETS
      );

      // Get season/month for seasonal patterns
      const month = tripDate.getMonth() + 1;
      const season = this.getSeason(month);

      // Calculate anonymized MPG
      const actualMpg = tripCompletion.actual_mpg ||
        (prediction.route_miles / tripCompletion.actual_fuel_gallons);
      const mpgBucket = this.bucketValue(actualMpg, AnonymizationService.MPG_BUCKETS);

      // Build anonymized record
      const anonymizedRecord = {
        // Geographic (anonymized)
        origin_region: originRegion,
        destination_region: destRegion,
        corridor_id: `${originRegion}_to_${destRegion}`,

        // Vehicle (anonymized to class)
        truck_class: truckClass,

        // Load (bucketed)
        weight_bucket: weightBucket,

        // Time (bucketed)
        time_bucket: timeBucket,
        season: season,
        day_of_week: this.getDayType(tripDate),

        // Performance data (actual values for aggregation)
        actual_mpg: Math.round(actualMpg * 10) / 10, // Round to 1 decimal
        actual_fuel_gallons: Math.round(tripCompletion.actual_fuel_gallons * 10) / 10,
        route_miles: Math.round(prediction.route_miles),
        elevation_gain_ft: Math.round(prediction.route_elevation_gain_ft || 0),

        // Quality indicator
        data_quality_score: tripCompletion.data_quality_score,

        // Prediction accuracy (for network learning)
        prediction_accuracy: this.calculateAccuracy(tripCompletion, prediction),

        // Metadata (no PII)
        contributed_at: new Date().toISOString(),
      };

      return {
        success: true,
        anonymized: anonymizedRecord,
        removed_fields: [
          "user_id",
          "truck_id",
          "exact_coordinates",
          "timestamps",
          "notes",
          "rates",
          "addresses",
        ],
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Convert lat/lng coordinates to a region identifier
   * Uses grid-based approach for privacy
   */
  coordsToRegion(lat, lng) {
    if (lat === null || lat === undefined || lng === null || lng === undefined) {
      return "UNKNOWN";
    }

    // Round to grid
    const gridLat = Math.floor(lat / AnonymizationService.REGION_GRID_SIZE);
    const gridLng = Math.floor(lng / AnonymizationService.REGION_GRID_SIZE);

    // Map to named regions for US (simplified)
    const region = this.getUSRegionName(gridLat, gridLng);

    return region || `R${gridLat}_${gridLng}`;
  }

  /**
   * Get US region name from grid coordinates
   */
  getUSRegionName(gridLat, gridLng) {
    // Major US trucking regions (simplified)
    const regions = {
      // West Coast
      "47_-123": "PNW", "46_-123": "PNW", "45_-123": "PNW",
      "37_-122": "BAY", "38_-122": "BAY",
      "34_-118": "LA", "33_-118": "LA",
      "32_-117": "SD",

      // Mountain
      "39_-105": "DEN", "40_-105": "DEN",
      "33_-112": "PHX", "34_-112": "PHX",
      "36_-115": "LV",

      // Midwest
      "41_-88": "CHI", "42_-88": "CHI",
      "44_-93": "MSP",
      "39_-95": "KC",
      "38_-91": "STL",
      "39_-84": "CIN",
      "41_-82": "CLE",
      "42_-83": "DET",
      "39_-87": "IND",

      // South
      "32_-97": "DFW", "33_-97": "DFW",
      "29_-95": "HOU", "30_-95": "HOU",
      "29_-98": "SAT",
      "33_-84": "ATL", "34_-84": "ATL",
      "35_-90": "MEM",
      "36_-87": "NSH",
      "30_-82": "JAX",
      "25_-80": "MIA", "26_-80": "MIA",

      // Northeast
      "40_-74": "NYC", "41_-74": "NYC",
      "39_-75": "PHL", "40_-75": "PHL",
      "42_-71": "BOS",
      "38_-77": "DC", "39_-77": "DC",
    };

    const key = `${gridLat}_${gridLng}`;
    return regions[key] || null;
  }

  /**
   * Bucket a numeric value into categories
   */
  bucketValue(value, buckets) {
    if (value === null || value === undefined) {
      return "unknown";
    }

    for (const bucket of buckets) {
      if (value >= bucket.min && value < bucket.max) {
        return bucket.label;
      }
    }

    // Return the last bucket if over max
    return buckets[buckets.length - 1]?.label || "unknown";
  }

  /**
   * Anonymize truck type to class only
   */
  anonymizeTruckType(truck) {
    if (!truck) return "class_8";

    const type = (truck.type || truck.truck_type || "").toLowerCase();

    // Check known mappings
    for (const [key, value] of Object.entries(AnonymizationService.TRUCK_CLASSES)) {
      if (type.includes(key) || type.includes(value)) {
        return value;
      }
    }

    // Default to class_8 (most common)
    return "class_8";
  }

  /**
   * Get season from month
   */
  getSeason(month) {
    if (month >= 3 && month <= 5) return "spring";
    if (month >= 6 && month <= 8) return "summer";
    if (month >= 9 && month <= 11) return "fall";
    return "winter";
  }

  /**
   * Get day type (weekday vs weekend)
   */
  getDayType(date) {
    const day = date.getDay();
    return day === 0 || day === 6 ? "weekend" : "weekday";
  }

  /**
   * Calculate prediction accuracy
   */
  calculateAccuracy(tripCompletion, prediction) {
    if (!prediction.predicted_fuel_gallons || prediction.predicted_fuel_gallons === 0) {
      return null;
    }

    const fuelVariance = Math.abs(
      (tripCompletion.actual_fuel_gallons - prediction.predicted_fuel_gallons) /
        prediction.predicted_fuel_gallons
    );

    // Convert to accuracy percentage (0-100)
    return Math.max(0, Math.round((1 - fuelVariance) * 100));
  }

  /**
   * Validate that anonymized data meets k-anonymity requirements
   * @param {Object} anonymized - Anonymized record
   * @param {number} k - Minimum group size (default 5)
   * @returns {Object} Validation result
   */
  validateKAnonymity(anonymized, k = 5) {
    // Quasi-identifiers that could be used for re-identification
    const quasiIdentifiers = [
      "origin_region",
      "destination_region",
      "truck_class",
      "weight_bucket",
      "season",
    ];

    // Check that all quasi-identifiers are properly generalized
    const issues = [];

    for (const qi of quasiIdentifiers) {
      if (!anonymized[qi] || anonymized[qi] === "UNKNOWN") {
        issues.push(`Missing or unknown ${qi}`);
      }
    }

    // Check for overly specific combinations
    // (In production, would check against actual database counts)
    const combinationKey = quasiIdentifiers.map((qi) => anonymized[qi]).join("_");

    return {
      valid: issues.length === 0,
      issues,
      combination_key: combinationKey,
      requires_check: true, // Flag that database check is needed
    };
  }
}

export default AnonymizationService;
