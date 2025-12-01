/**
 * PersonalizationEngine Tests
 * Tests for driver-specific prediction adjustments
 */

import { describe, it, expect, beforeEach } from "vitest";
import { PersonalizationEngine, personalizationEngine } from "./PersonalizationEngine";

describe("PersonalizationEngine", () => {
  let engine;

  beforeEach(() => {
    engine = new PersonalizationEngine();
  });

  describe("Default Constants", () => {
    it("should have default coefficients", () => {
      expect(PersonalizationEngine.DEFAULT_COEFFICIENTS.efficiency_factor).toBe(1.0);
      expect(PersonalizationEngine.DEFAULT_COEFFICIENTS.grade_sensitivity).toBe(1.0);
      expect(PersonalizationEngine.DEFAULT_COEFFICIENTS.flat_terrain_adjustment).toBe(0.0);
    });

    it("should require minimum trips for personalization", () => {
      expect(PersonalizationEngine.MIN_TRIPS_FOR_PERSONALIZATION).toBe(3);
    });

    it("should have training window size", () => {
      expect(PersonalizationEngine.TRAINING_WINDOW).toBe(20);
    });
  });

  describe("getCoefficients", () => {
    it("should return defaults for null driver model", () => {
      const coefficients = engine.getCoefficients(null);
      expect(coefficients).toEqual(PersonalizationEngine.DEFAULT_COEFFICIENTS);
    });

    it("should return defaults for new driver with few trips", () => {
      const driverModel = { trips_completed: 2 };
      const coefficients = engine.getCoefficients(driverModel);
      expect(coefficients).toEqual(PersonalizationEngine.DEFAULT_COEFFICIENTS);
    });

    it("should use driver model coefficients for experienced driver", () => {
      const driverModel = {
        trips_completed: 10,
        efficiency_factor: 1.05,
        grade_sensitivity: 0.9,
        flat_terrain_adjustment: 0.2,
      };
      const coefficients = engine.getCoefficients(driverModel);
      expect(coefficients.efficiency_factor).toBe(1.05);
      expect(coefficients.grade_sensitivity).toBe(0.9);
      expect(coefficients.flat_terrain_adjustment).toBe(0.2);
    });

    it("should merge custom coefficients from JSONB field", () => {
      const driverModel = {
        trips_completed: 5,
        efficiency_factor: 1.0,
        coefficients: { custom_factor: 1.5 },
      };
      const coefficients = engine.getCoefficients(driverModel);
      expect(coefficients.custom_factor).toBe(1.5);
    });
  });

  describe("calculateAverageGrade", () => {
    it("should return 0 for empty segments", () => {
      expect(engine.calculateAverageGrade([])).toBe(0);
      expect(engine.calculateAverageGrade(null)).toBe(0);
    });

    it("should calculate weighted average grade", () => {
      const segments = [
        { miles: 50, grade_pct: 2 },
        { miles: 50, grade_pct: 0 },
      ];
      const avgGrade = engine.calculateAverageGrade(segments);
      expect(avgGrade).toBe(1); // (50*2 + 50*0) / 100
    });

    it("should use absolute values for grade", () => {
      const segments = [
        { miles: 50, grade_pct: 3 },
        { miles: 50, grade_pct: -3 },
      ];
      const avgGrade = engine.calculateAverageGrade(segments);
      expect(avgGrade).toBe(3); // (50*3 + 50*3) / 100
    });
  });

  describe("adjust", () => {
    const mockPhysicsResult = {
      success: true,
      mpg: 6.5,
      fuel_gallons: 30.77,
      total_miles: 200,
      breakdown_by_segment: [{ miles: 200, grade_pct: 0 }],
    };

    it("should return failed result if physics failed", () => {
      const failedPhysics = { success: false, error: "Invalid route" };
      const result = engine.adjust(failedPhysics, null);
      expect(result.success).toBe(false);
    });

    it("should return baseline when no driver model", () => {
      const result = engine.adjust(mockPhysicsResult, null);
      expect(result.success).toBe(true);
      expect(result.baseline_mpg).toBe(6.5);
      expect(result.personalized_mpg).toBeCloseTo(6.5, 1);
    });

    it("should apply efficiency factor", () => {
      const driverModel = {
        trips_completed: 10,
        efficiency_factor: 1.1, // 10% more efficient
      };
      const result = engine.adjust(mockPhysicsResult, driverModel);
      expect(result.personalized_mpg).toBeGreaterThan(6.5);
      expect(result.adjustments.efficiency_factor).toBe(1.1);
    });

    it("should apply flat terrain adjustment on flat routes", () => {
      const driverModel = {
        trips_completed: 10,
        efficiency_factor: 1.0,
        flat_terrain_adjustment: 0.3,
      };
      const result = engine.adjust(mockPhysicsResult, driverModel);
      expect(result.personalized_mpg).toBeCloseTo(6.8, 1);
    });

    it("should apply route familiarity bonus", () => {
      const driverModel = { trips_completed: 10, efficiency_factor: 1.0 };
      const context = { corridor_trip_count: 5 };

      const result = engine.adjust(mockPhysicsResult, driverModel, context);
      expect(result.personalized_mpg).toBeGreaterThan(6.5);
      expect(result.adjustments.familiarity_bonus).toBeGreaterThan(0);
    });

    it("should cap familiarity bonus at max", () => {
      const driverModel = { trips_completed: 10, efficiency_factor: 1.0 };
      const context = { corridor_trip_count: 100 };

      const result = engine.adjust(mockPhysicsResult, driverModel, context);
      expect(result.adjustments.familiarity_bonus).toBeLessThanOrEqual(0.1);
    });

    it("should bound MPG within reasonable range", () => {
      const driverModel = {
        trips_completed: 10,
        efficiency_factor: 3.0, // Unrealistic
      };
      const result = engine.adjust(mockPhysicsResult, driverModel);
      expect(result.personalized_mpg).toBeLessThanOrEqual(12.0);
      expect(result.personalized_mpg).toBeGreaterThanOrEqual(3.0);
    });

    it("should recalculate fuel from adjusted MPG", () => {
      const driverModel = {
        trips_completed: 10,
        efficiency_factor: 1.1,
      };
      const result = engine.adjust(mockPhysicsResult, driverModel);
      const expectedFuel = 200 / result.personalized_mpg;
      expect(result.fuel_gallons).toBeCloseTo(expectedFuel, 1);
    });
  });

  describe("retrain", () => {
    it("should fail with insufficient trips", () => {
      const trips = [{ completed_at: new Date() }];
      const result = engine.retrain(trips);
      expect(result.success).toBe(false);
      expect(result.reason).toContain("at least 3 trips");
    });

    it("should filter out low quality trips", () => {
      const trips = [
        { completed_at: new Date(), data_quality_score: 0.3 },
        { completed_at: new Date(), data_quality_score: 0.2 },
        { completed_at: new Date(), data_quality_score: 0.1 },
      ];
      const result = engine.retrain(trips);
      expect(result.success).toBe(false);
      expect(result.reason).toContain("quality trips");
    });

    it("should calculate efficiency factor from trip history", () => {
      const trips = [
        {
          completed_at: new Date(),
          data_quality_score: 0.8,
          predicted_fuel_gallons: 30,
          actual_fuel_gallons: 27, // 10% better
          route_miles: 180,
          avg_grade: 0,
        },
        {
          completed_at: new Date(),
          data_quality_score: 0.8,
          predicted_fuel_gallons: 40,
          actual_fuel_gallons: 36,
          route_miles: 240,
          avg_grade: 0,
        },
        {
          completed_at: new Date(),
          data_quality_score: 0.8,
          predicted_fuel_gallons: 35,
          actual_fuel_gallons: 31.5,
          route_miles: 210,
          avg_grade: 0,
        },
      ];

      const result = engine.retrain(trips);
      expect(result.success).toBe(true);
      expect(result.coefficients.efficiency_factor).toBeGreaterThan(1.0);
    });

    it("should use most recent trips within training window", () => {
      const oldTrips = Array(25).fill(null).map((_, i) => ({
        completed_at: new Date(Date.now() - (i + 1) * 86400000), // Days ago
        data_quality_score: 0.8,
        predicted_fuel_gallons: 30,
        actual_fuel_gallons: 30,
        route_miles: 180,
        avg_grade: 0,
      }));

      const result = engine.retrain(oldTrips);
      expect(result.training_samples).toBeLessThanOrEqual(20);
    });

    it("should bound efficiency factor within valid range", () => {
      const trips = [
        {
          completed_at: new Date(),
          data_quality_score: 0.8,
          predicted_fuel_gallons: 30,
          actual_fuel_gallons: 10, // Unrealistically efficient
          route_miles: 180,
        },
        {
          completed_at: new Date(),
          data_quality_score: 0.8,
          predicted_fuel_gallons: 40,
          actual_fuel_gallons: 15,
          route_miles: 240,
        },
        {
          completed_at: new Date(),
          data_quality_score: 0.8,
          predicted_fuel_gallons: 35,
          actual_fuel_gallons: 12,
          route_miles: 210,
        },
      ];

      const result = engine.retrain(trips);
      expect(result.coefficients.efficiency_factor).toBeLessThanOrEqual(1.3);
      expect(result.coefficients.efficiency_factor).toBeGreaterThanOrEqual(0.7);
    });

    it("should increment model version", () => {
      const trips = Array(5).fill(null).map(() => ({
        completed_at: new Date(),
        data_quality_score: 0.8,
        predicted_fuel_gallons: 30,
        actual_fuel_gallons: 28,
        route_miles: 180,
      }));

      const currentModel = { model_version: 3 };
      const result = engine.retrain(trips, currentModel);
      expect(result.model_version).toBe(4);
    });
  });

  describe("initializeModel", () => {
    it("should create default model without truck profile", () => {
      const model = engine.initializeModel();
      expect(model.efficiency_factor).toBe(1.0);
      expect(model.trips_completed).toBe(0);
      expect(model.model_version).toBe(1);
    });

    it("should adjust for newer trucks", () => {
      const truckProfile = { year: 2022 };
      const model = engine.initializeModel(truckProfile);
      expect(model.efficiency_factor).toBe(1.03);
    });

    it("should adjust for aero package", () => {
      const truckProfile = { has_aero_package: true };
      const model = engine.initializeModel(truckProfile);
      expect(model.efficiency_factor).toBeGreaterThan(1.0);
    });

    it("should combine year and aero bonuses", () => {
      const truckProfile = { year: 2021, has_aero_package: true };
      const model = engine.initializeModel(truckProfile);
      expect(model.efficiency_factor).toBeCloseTo(1.0506, 3);
    });
  });

  describe("Static retrain method", () => {
    it("should return default coefficients on failure", () => {
      const result = PersonalizationEngine.retrain([]);
      expect(result).toEqual(PersonalizationEngine.DEFAULT_COEFFICIENTS);
    });

    it("should return new coefficients on success", () => {
      const trips = Array(5).fill(null).map(() => ({
        completed_at: new Date(),
        data_quality_score: 0.8,
        predicted_fuel_gallons: 30,
        actual_fuel_gallons: 28,
        route_miles: 180,
      }));

      const result = PersonalizationEngine.retrain(trips);
      expect(result.efficiency_factor).toBeDefined();
    });
  });

  describe("Singleton Export", () => {
    it("should export singleton instance", () => {
      expect(personalizationEngine).toBeInstanceOf(PersonalizationEngine);
    });
  });
});
