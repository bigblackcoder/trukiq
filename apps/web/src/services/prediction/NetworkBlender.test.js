/**
 * NetworkBlender Tests
 * Tests for collective intelligence integration
 */

import { describe, it, expect, beforeEach } from "vitest";
import { NetworkBlender, networkBlender } from "./NetworkBlender";

describe("NetworkBlender", () => {
  let blender;

  beforeEach(() => {
    blender = new NetworkBlender();
  });

  describe("Blend Weight Constants", () => {
    it("should have weights for all density levels", () => {
      expect(NetworkBlender.BLEND_WEIGHTS.HIGH).toBeDefined();
      expect(NetworkBlender.BLEND_WEIGHTS.MEDIUM).toBeDefined();
      expect(NetworkBlender.BLEND_WEIGHTS.LOW).toBeDefined();
      expect(NetworkBlender.BLEND_WEIGHTS.SPARSE).toBeDefined();
      expect(NetworkBlender.BLEND_WEIGHTS.NONE).toBeDefined();
    });

    it("should have higher personal weight for sparse data", () => {
      expect(NetworkBlender.BLEND_WEIGHTS.SPARSE.personal).toBeGreaterThan(
        NetworkBlender.BLEND_WEIGHTS.HIGH.personal
      );
    });

    it("should have equal weights for high density", () => {
      expect(NetworkBlender.BLEND_WEIGHTS.HIGH.personal).toBe(0.5);
      expect(NetworkBlender.BLEND_WEIGHTS.HIGH.network).toBe(0.5);
    });

    it("should sum to 1.0 for all levels", () => {
      Object.values(NetworkBlender.BLEND_WEIGHTS).forEach((weights) => {
        expect(weights.personal + weights.network).toBeCloseTo(1.0, 5);
      });
    });
  });

  describe("getBlendWeights", () => {
    it("should return correct weights for each density level", () => {
      expect(blender.getBlendWeights("HIGH")).toEqual(
        NetworkBlender.BLEND_WEIGHTS.HIGH
      );
      expect(blender.getBlendWeights("MEDIUM")).toEqual(
        NetworkBlender.BLEND_WEIGHTS.MEDIUM
      );
    });

    it("should return NONE weights for unknown density", () => {
      expect(blender.getBlendWeights("UNKNOWN")).toEqual(
        NetworkBlender.BLEND_WEIGHTS.NONE
      );
    });

    it("should increase personal weight with corridor familiarity", () => {
      const context = { personal_corridor_trips: 10 };
      const weights = blender.getBlendWeights("HIGH", context);
      expect(weights.personal).toBeGreaterThan(0.5);
    });

    it("should not adjust weights for low familiarity", () => {
      const context = { personal_corridor_trips: 3 };
      const weights = blender.getBlendWeights("HIGH", context);
      expect(weights.personal).toBe(0.5);
    });

    it("should cap personal weight at 0.95", () => {
      const context = { personal_corridor_trips: 100 };
      const weights = blender.getBlendWeights("HIGH", context);
      expect(weights.personal).toBeLessThanOrEqual(0.95);
      expect(weights.network).toBeGreaterThanOrEqual(0.05);
    });
  });

  describe("getNetworkMpg", () => {
    it("should return overall average when no class stats", () => {
      const corridorStats = { avg_mpg: 6.5 };
      const mpg = blender.getNetworkMpg(corridorStats);
      expect(mpg).toBe(6.5);
    });

    it("should return class-specific MPG when available", () => {
      const corridorStats = {
        avg_mpg: 6.5,
        stats_by_class: {
          class_8: { avg_mpg: 6.2, count: 10 },
        },
      };
      const context = { truck_class: "class_8" };
      const mpg = blender.getNetworkMpg(corridorStats, context);
      expect(mpg).toBe(6.2);
    });

    it("should fall back to overall if class has insufficient data", () => {
      const corridorStats = {
        avg_mpg: 6.5,
        stats_by_class: {
          class_8: { avg_mpg: 6.2, count: 3 },
        },
      };
      const context = { truck_class: "class_8" };
      const mpg = blender.getNetworkMpg(corridorStats, context);
      expect(mpg).toBe(6.5);
    });
  });

  describe("monthToQuarter", () => {
    it("should return Q1 for months 1-3", () => {
      expect(blender.monthToQuarter(1)).toBe("Q1");
      expect(blender.monthToQuarter(2)).toBe("Q1");
      expect(blender.monthToQuarter(3)).toBe("Q1");
    });

    it("should return Q2 for months 4-6", () => {
      expect(blender.monthToQuarter(4)).toBe("Q2");
      expect(blender.monthToQuarter(5)).toBe("Q2");
      expect(blender.monthToQuarter(6)).toBe("Q2");
    });

    it("should return Q3 for months 7-9", () => {
      expect(blender.monthToQuarter(7)).toBe("Q3");
      expect(blender.monthToQuarter(9)).toBe("Q3");
    });

    it("should return Q4 for months 10-12", () => {
      expect(blender.monthToQuarter(10)).toBe("Q4");
      expect(blender.monthToQuarter(12)).toBe("Q4");
    });

    it("should return Q1 for null/undefined", () => {
      expect(blender.monthToQuarter(null)).toBe("Q1");
      expect(blender.monthToQuarter(undefined)).toBe("Q1");
    });
  });

  describe("calculateConfidence", () => {
    const mockPersonalResult = {
      trips_completed: 10,
    };

    it("should start with base confidence", () => {
      const confidence = blender.calculateConfidence(
        { trips_completed: 0 },
        null,
        {}
      );
      expect(confidence).toBeGreaterThanOrEqual(0.1);
    });

    it("should add bonus for network data", () => {
      const corridorStats = { trip_count: 100 };
      const confidence = blender.calculateConfidence(
        mockPersonalResult,
        corridorStats,
        {}
      );
      expect(confidence).toBeGreaterThan(0.5);
    });

    it("should add bonus for personal history", () => {
      const confidenceNew = blender.calculateConfidence(
        { trips_completed: 0 },
        null,
        {}
      );
      const confidenceExp = blender.calculateConfidence(
        { trips_completed: 20 },
        null,
        {}
      );
      expect(confidenceExp).toBeGreaterThan(confidenceNew);
    });

    it("should penalize high variance in network data", () => {
      const lowVariance = { trip_count: 50, avg_mpg: 6.5, std_dev_mpg: 0.5 };
      const highVariance = { trip_count: 50, avg_mpg: 6.5, std_dev_mpg: 2.0 };

      const confLow = blender.calculateConfidence(
        mockPersonalResult,
        lowVariance,
        {}
      );
      const confHigh = blender.calculateConfidence(
        mockPersonalResult,
        highVariance,
        {}
      );
      expect(confLow).toBeGreaterThan(confHigh);
    });

    it("should add bonus for route familiarity", () => {
      const context = { personal_corridor_trips: 5 };
      const confNoFam = blender.calculateConfidence(
        mockPersonalResult,
        null,
        {}
      );
      const confFam = blender.calculateConfidence(
        mockPersonalResult,
        null,
        context
      );
      expect(confFam).toBeGreaterThan(confNoFam);
    });

    it("should add bonus for model accuracy", () => {
      const context = { model_accuracy: 0.9 };
      const confNoAcc = blender.calculateConfidence(
        mockPersonalResult,
        null,
        {}
      );
      const confAcc = blender.calculateConfidence(
        mockPersonalResult,
        null,
        context
      );
      expect(confAcc).toBeGreaterThan(confNoAcc);
    });

    it("should bound confidence between 0.1 and 0.99", () => {
      // Very low confidence scenario
      const lowConf = blender.calculateConfidence(
        { trips_completed: 0 },
        null,
        {}
      );
      expect(lowConf).toBeGreaterThanOrEqual(0.1);

      // Very high confidence scenario
      const highConf = blender.calculateConfidence(
        { trips_completed: 100 },
        { trip_count: 1000, avg_mpg: 6.5, std_dev_mpg: 0.1 },
        { model_accuracy: 0.95, personal_corridor_trips: 50 }
      );
      expect(highConf).toBeLessThanOrEqual(0.99);
    });
  });

  describe("blend", () => {
    const mockPersonalResult = {
      success: true,
      personalized_mpg: 6.5,
      baseline_mpg: 6.2,
      total_miles: 200,
      adjustments: { efficiency_factor: 1.05 },
      trips_completed: 10,
    };

    it("should return failed result if personal result failed", () => {
      const failedPersonal = { success: false, error: "Error" };
      const result = blender.blend(failedPersonal, null);
      expect(result.success).toBe(false);
    });

    it("should use personal MPG when no network data", () => {
      const result = blender.blend(mockPersonalResult, null);
      expect(result.final_mpg).toBe(mockPersonalResult.personalized_mpg);
      expect(result.network_mpg).toBeNull();
    });

    it("should blend personal and network MPG", () => {
      const corridorStats = {
        avg_mpg: 7.0,
        data_density: "HIGH",
        trip_count: 100,
      };
      const result = blender.blend(mockPersonalResult, corridorStats);

      // With HIGH density, weights are 50/50
      expect(result.final_mpg).toBeCloseTo(6.75, 1);
      expect(result.blend_weights.personal).toBe(0.5);
      expect(result.blend_weights.network).toBe(0.5);
    });

    it("should apply seasonal factor", () => {
      const corridorStats = {
        avg_mpg: 6.5,
        data_density: "NONE",
        seasonal_factors: { Q1: 0.95 },
      };
      const context = { month: 2 };
      const result = blender.blend(mockPersonalResult, corridorStats, context);

      expect(result.final_mpg).toBeLessThan(mockPersonalResult.personalized_mpg);
    });

    it("should recalculate fuel from blended MPG", () => {
      const corridorStats = { avg_mpg: 7.0, data_density: "HIGH" };
      const result = blender.blend(mockPersonalResult, corridorStats);

      const expectedFuel = 200 / result.final_mpg;
      expect(result.fuel_gallons).toBeCloseTo(expectedFuel, 1);
    });

    it("should include network insight", () => {
      const corridorStats = {
        avg_mpg: 6.5,
        data_density: "MEDIUM",
        trip_count: 50,
        std_dev_mpg: 0.8,
      };
      const result = blender.blend(mockPersonalResult, corridorStats);

      expect(result.network_insight).toBeDefined();
      expect(result.network_insight.corridor_trips).toBe(50);
      expect(result.network_insight.data_density).toBe("MEDIUM");
    });

    it("should bound MPG within reasonable range", () => {
      const extremePersonal = {
        ...mockPersonalResult,
        personalized_mpg: 15.0, // Unrealistic
      };
      const result = blender.blend(extremePersonal, null);

      expect(result.final_mpg).toBeLessThanOrEqual(12.0);
      expect(result.final_mpg).toBeGreaterThanOrEqual(3.0);
    });
  });

  describe("generateExplanation", () => {
    it("should explain route distance", () => {
      const result = {
        total_miles: 350,
        personalized_mpg: 6.5,
        baseline_mpg: 6.5,
        confidence: 0.75,
      };
      const explanation = blender.generateExplanation(result);
      expect(explanation.some((e) => e.includes("350 miles"))).toBe(true);
    });

    it("should explain efficiency vs baseline", () => {
      const result = {
        total_miles: 200,
        personalized_mpg: 7.15, // 10% better
        baseline_mpg: 6.5,
        confidence: 0.75,
      };
      const explanation = blender.generateExplanation(result);
      expect(explanation.some((e) => e.includes("better than average"))).toBe(
        true
      );
    });

    it("should explain network insight", () => {
      const result = {
        total_miles: 200,
        personalized_mpg: 6.5,
        baseline_mpg: 6.5,
        confidence: 0.75,
        network_insight: {
          corridor_trips: 75,
          data_density: "MEDIUM",
          avg_mpg: 6.4,
        },
      };
      const explanation = blender.generateExplanation(result);
      expect(explanation.some((e) => e.includes("75 drivers"))).toBe(true);
      expect(explanation.some((e) => e.includes("Network average"))).toBe(true);
    });

    it("should explain high confidence", () => {
      const result = {
        total_miles: 200,
        personalized_mpg: 6.5,
        baseline_mpg: 6.5,
        confidence: 0.85,
      };
      const explanation = blender.generateExplanation(result);
      expect(explanation.some((e) => e.includes("High confidence"))).toBe(true);
    });

    it("should explain low confidence", () => {
      const result = {
        total_miles: 200,
        personalized_mpg: 6.5,
        baseline_mpg: 6.5,
        confidence: 0.45,
      };
      const explanation = blender.generateExplanation(result);
      expect(explanation.some((e) => e.includes("Lower confidence"))).toBe(true);
    });
  });

  describe("getRecommendation", () => {
    it("should return TAKE for high profit and confidence", () => {
      const rec = blender.getRecommendation(600, 0.8);
      expect(rec).toBe("TAKE");
    });

    it("should return PASS for negative profit", () => {
      const rec = blender.getRecommendation(-100, 0.9);
      expect(rec).toBe("PASS");
    });

    it("should return PASS for low profit below threshold", () => {
      const rec = blender.getRecommendation(150, 0.9);
      expect(rec).toBe("PASS");
    });

    it("should return CONSIDER for moderate profit", () => {
      const rec = blender.getRecommendation(300, 0.6);
      expect(rec).toBe("CONSIDER");
    });

    it("should return CONSIDER for low confidence", () => {
      const rec = blender.getRecommendation(400, 0.4);
      expect(rec).toBe("CONSIDER");
    });

    it("should use custom thresholds from context", () => {
      const context = { min_profit_threshold: 100, min_confidence_threshold: 0.3 };
      const rec = blender.getRecommendation(150, 0.4, context);
      expect(rec).toBe("CONSIDER");
    });
  });

  describe("Singleton Export", () => {
    it("should export singleton instance", () => {
      expect(networkBlender).toBeInstanceOf(NetworkBlender);
    });
  });
});
