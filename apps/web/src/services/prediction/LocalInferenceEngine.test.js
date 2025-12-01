/**
 * LocalInferenceEngine Tests
 * Tests for the prediction orchestrator
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { LocalInferenceEngine, localInferenceEngine } from "./LocalInferenceEngine";

describe("LocalInferenceEngine", () => {
  let engine;

  beforeEach(() => {
    engine = new LocalInferenceEngine();
  });

  describe("Constructor", () => {
    it("should use default engines when no options provided", () => {
      expect(engine.physics).toBeDefined();
      expect(engine.personalization).toBeDefined();
      expect(engine.blender).toBeDefined();
    });

    it("should use default fuel price", () => {
      expect(engine.defaultFuelPrice).toBe(3.5);
    });

    it("should allow custom options", () => {
      const customEngine = new LocalInferenceEngine({
        defaultFuelPrice: 4.0,
      });
      expect(customEngine.defaultFuelPrice).toBe(4.0);
    });
  });

  describe("calculateOtherCosts", () => {
    it("should return zero costs for empty route", () => {
      const costs = engine.calculateOtherCosts({ miles: 100 });
      expect(costs.toll_cost).toBe(0);
      expect(costs.other).toBe(0);
      expect(costs.total).toBe(0);
    });

    it("should use provided toll estimate", () => {
      const route = { miles: 100 };
      const context = { toll_estimate: 25 };
      const costs = engine.calculateOtherCosts(route, context);
      expect(costs.toll_cost).toBe(25);
    });

    it("should estimate tolls for toll roads", () => {
      const route = { miles: 100, has_tolls: true };
      const costs = engine.calculateOtherCosts(route);
      expect(costs.toll_cost).toBeGreaterThan(0);
      expect(costs.toll_cost).toBeCloseTo(12, 0); // ~$0.12/mile
    });

    it("should estimate tolls for turnpike corridors", () => {
      const route = { miles: 200, corridor_id: "i80-turnpike-pa" };
      const costs = engine.calculateOtherCosts(route);
      expect(costs.toll_cost).toBeGreaterThan(0);
    });

    it("should add lumper fees", () => {
      const route = { miles: 100 };
      const context = { lumper_fee: 75 };
      const costs = engine.calculateOtherCosts(route, context);
      expect(costs.other).toBe(75);
    });

    it("should add detention charges", () => {
      const route = { miles: 100 };
      const context = { detention_hours: 2 };
      const costs = engine.calculateOtherCosts(route, context);
      expect(costs.other).toBe(100); // 2 * $50
    });

    it("should combine all costs", () => {
      const route = { miles: 100, has_tolls: true };
      const context = { lumper_fee: 50, detention_hours: 1 };
      const costs = engine.calculateOtherCosts(route, context);
      expect(costs.total).toBe(costs.toll_cost + costs.other);
    });
  });

  describe("getRecommendationRationale", () => {
    it("should explain TAKE recommendation with high confidence", () => {
      const rationale = engine.getRecommendationRationale(750, 0.85, "TAKE");
      expect(rationale).toContain("Strong predicted profit");
      expect(rationale).toContain("$750.00");
      expect(rationale).toContain("85%");
    });

    it("should explain TAKE recommendation with moderate confidence", () => {
      const rationale = engine.getRecommendationRationale(600, 0.72, "TAKE");
      expect(rationale).toContain("Good predicted profit");
    });

    it("should explain PASS recommendation for loss", () => {
      const rationale = engine.getRecommendationRationale(-150, 0.8, "PASS");
      expect(rationale).toContain("loss");
      expect(rationale).toContain("$150.00");
      expect(rationale).toContain("declining");
    });

    it("should explain PASS recommendation for low profit", () => {
      const rationale = engine.getRecommendationRationale(150, 0.8, "PASS");
      expect(rationale).toContain("Low predicted profit");
      expect(rationale).toContain("below threshold");
    });

    it("should explain CONSIDER recommendation with low confidence", () => {
      const rationale = engine.getRecommendationRationale(400, 0.4, "CONSIDER");
      expect(rationale).toContain("lower confidence");
      expect(rationale).toContain("verify");
    });

    it("should explain CONSIDER recommendation for acceptable profit", () => {
      const rationale = engine.getRecommendationRationale(350, 0.6, "CONSIDER");
      expect(rationale).toContain("Acceptable profit");
      expect(rationale).toContain("schedule");
    });
  });

  describe("quickEstimate", () => {
    const route = { miles: 300, avg_grade: 1 };
    const truck = { truck_class: "class_8_sleeper" };

    it("should return quick MPG estimate", () => {
      const result = engine.quickEstimate(route, truck, 900);
      expect(result.estimated_mpg).toBeDefined();
      expect(result.estimated_mpg).toBeGreaterThan(0);
    });

    it("should calculate estimated fuel gallons", () => {
      const result = engine.quickEstimate(route, truck, 900);
      expect(result.estimated_fuel_gallons).toBeCloseTo(300 / result.estimated_mpg, 0);
    });

    it("should calculate estimated profit", () => {
      const result = engine.quickEstimate(route, truck, 900, 4.0);
      const expectedProfit = 900 - (result.estimated_fuel_gallons * 4.0);
      expect(result.estimated_profit).toBeCloseTo(expectedProfit, 0);
    });

    it("should return LIKELY_GOOD for high profit", () => {
      const result = engine.quickEstimate(route, truck, 1500);
      expect(result.quick_recommendation).toBe("LIKELY_GOOD");
    });

    it("should return LIKELY_BAD for negative profit", () => {
      const result = engine.quickEstimate(route, truck, 50);
      expect(result.quick_recommendation).toBe("LIKELY_BAD");
    });

    it("should return NEEDS_ANALYSIS for moderate profit", () => {
      const result = engine.quickEstimate(route, truck, 400);
      expect(result.quick_recommendation).toBe("NEEDS_ANALYSIS");
    });

    it("should use default fuel price if not provided", () => {
      const result = engine.quickEstimate(route, truck, 900);
      expect(result.estimated_profit).toBeDefined();
    });
  });

  describe("errorResponse", () => {
    it("should create error response with message", () => {
      const startTime = Date.now() - 100;
      const response = engine.errorResponse("Test error", startTime);

      expect(response.success).toBe(false);
      expect(response.error.code).toBe("PREDICTION_ERROR");
      expect(response.error.message).toBe("Test error");
    });

    it("should include latency in meta", () => {
      const startTime = Date.now() - 50;
      const response = engine.errorResponse("Error", startTime);

      expect(response.meta.latency_ms).toBeGreaterThanOrEqual(50);
      expect(response.meta.calculated_at).toBeDefined();
    });
  });

  describe("predict", () => {
    const route = {
      miles: 250,
      load_weight_lbs: 35000,
    };
    const truck = {
      truck_class: "class_8_sleeper",
      avg_speed_mph: 55,
    };
    const driverModel = {
      trips_completed: 15,
      efficiency_factor: 1.02,
      model_version: 2,
    };

    it("should return success response for valid inputs", async () => {
      const context = { rate_offered: 800 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.success).toBe(true);
      expect(result.prediction).toBeDefined();
    });

    it("should return error for invalid route", async () => {
      const result = await engine.predict(null, truck, driverModel, null);
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it("should calculate fuel consumption", async () => {
      const context = { rate_offered: 800 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.prediction.fuel_gallons).toBeGreaterThan(0);
      expect(result.prediction.fuel_cost).toBeGreaterThan(0);
    });

    it("should calculate profit", async () => {
      const context = { rate_offered: 1000 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.prediction.profit).toBeDefined();
      expect(result.revenue).toBe(1000);
    });

    it("should generate recommendation", async () => {
      const context = { rate_offered: 1000 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(["TAKE", "PASS", "CONSIDER"]).toContain(result.prediction.recommendation);
    });

    it("should include breakdown", async () => {
      const context = { rate_offered: 800 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.breakdown.physics_mpg).toBeDefined();
      expect(result.breakdown.personalized_mpg).toBeDefined();
      expect(result.breakdown.final_mpg).toBeDefined();
      expect(result.breakdown.blend_weights).toBeDefined();
    });

    it("should include cost breakdown", async () => {
      const context = { rate_offered: 800, toll_estimate: 30 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.costs.fuel_cost).toBeDefined();
      expect(result.costs.toll_cost).toBe(30);
      expect(result.costs.total_costs).toBeDefined();
    });

    it("should include explanation", async () => {
      const context = { rate_offered: 800 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.explanation).toBeInstanceOf(Array);
      expect(result.explanation.length).toBeGreaterThan(0);
    });

    it("should include reasoning for recommendation", async () => {
      const context = { rate_offered: 800 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.reasoning).toBeDefined();
      expect(result.reasoning.profit_calculation).toBeDefined();
      expect(result.reasoning.recommendation_rationale).toBeDefined();
    });

    it("should include meta information", async () => {
      const context = { rate_offered: 800 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.meta.model_version).toBe(2);
      expect(result.meta.latency_ms).toBeDefined();
      expect(result.meta.calculated_at).toBeDefined();
    });

    it("should use custom fuel price", async () => {
      const context = { rate_offered: 800, fuel_price: 4.50 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.breakdown.fuel_price_used).toBe(4.50);
    });

    it("should estimate time", async () => {
      const context = { rate_offered: 800 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.prediction.time_hours).toBeGreaterThan(0);
    });

    it("should include network insight when available", async () => {
      const networkCache = {
        avg_mpg: 6.3,
        data_density: "HIGH",
        trip_count: 150,
      };
      const context = { rate_offered: 800 };
      const result = await engine.predict(route, truck, driverModel, networkCache, context);

      expect(result.network_insight).toBeDefined();
      expect(result.network_insight.corridor_trips).toBe(150);
    });

    it("should handle toll cost in explanation", async () => {
      const context = { rate_offered: 800, toll_estimate: 45 };
      const result = await engine.predict(route, truck, driverModel, null, context);

      expect(result.explanation.some((e) => e.includes("tolls"))).toBe(true);
    });
  });

  describe("batchPredict", () => {
    const truck = { truck_class: "class_8_sleeper" };
    const driverModel = { trips_completed: 10, efficiency_factor: 1.0 };

    it("should predict for multiple loads", async () => {
      const loads = [
        { id: "load-1", miles: 200, rate_offered: 600 },
        { id: "load-2", miles: 350, rate_offered: 1000 },
      ];

      const results = await engine.batchPredict(loads, truck, driverModel, null);

      expect(results).toHaveLength(2);
      expect(results[0].load_id).toBe("load-1");
      expect(results[1].load_id).toBe("load-2");
    });

    it("should use network cache for each load", async () => {
      const loads = [
        { id: "load-1", miles: 200, rate_offered: 600, corridor_id: "LA-PHX" },
      ];
      const networkCacheMap = new Map([
        ["LA-PHX", { avg_mpg: 6.4, trip_count: 50 }],
      ]);

      const results = await engine.batchPredict(loads, truck, driverModel, networkCacheMap);

      expect(results[0].network_insight).toBeDefined();
    });

    it("should handle empty loads array", async () => {
      const results = await engine.batchPredict([], truck, driverModel, null);
      expect(results).toHaveLength(0);
    });
  });

  describe("Singleton Export", () => {
    it("should export singleton instance", () => {
      expect(localInferenceEngine).toBeInstanceOf(LocalInferenceEngine);
    });

    it("should be usable without instantiation", async () => {
      const route = { miles: 100 };
      const truck = {};
      const result = await localInferenceEngine.predict(route, truck, null, null, {
        rate_offered: 400,
      });
      expect(result.success).toBe(true);
    });
  });
});
