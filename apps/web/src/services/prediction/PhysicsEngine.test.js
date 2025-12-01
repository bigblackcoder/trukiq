/**
 * PhysicsEngine Tests
 * Tests for fuel consumption calculation from physics principles
 */

import { describe, it, expect, beforeEach } from "vitest";
import { PhysicsEngine, physicsEngine } from "./PhysicsEngine";

describe("PhysicsEngine", () => {
  let engine;

  beforeEach(() => {
    engine = new PhysicsEngine();
  });

  describe("Physical Constants", () => {
    it("should have correct physical constants", () => {
      expect(PhysicsEngine.GRAVITY).toBe(9.81);
      expect(PhysicsEngine.AIR_DENSITY).toBe(1.225);
      expect(PhysicsEngine.DIESEL_ENERGY).toBe(35.8);
      expect(PhysicsEngine.GALLONS_PER_LITER).toBeCloseTo(0.264172, 4);
      expect(PhysicsEngine.KG_PER_LB).toBeCloseTo(0.453592, 4);
      expect(PhysicsEngine.MS_PER_MPH).toBeCloseTo(0.44704, 4);
      expect(PhysicsEngine.METERS_PER_MILE).toBeCloseTo(1609.34, 1);
    });

    it("should have truck defaults for all classes", () => {
      expect(PhysicsEngine.TRUCK_DEFAULTS.class_8_sleeper).toBeDefined();
      expect(PhysicsEngine.TRUCK_DEFAULTS.class_8_day_cab).toBeDefined();
      expect(PhysicsEngine.TRUCK_DEFAULTS.class_7).toBeDefined();
    });
  });

  describe("validateInputs", () => {
    it("should reject null route", () => {
      const result = engine.validateInputs(null, { id: "truck-1" });
      expect(result.valid).toBe(false);
      expect(result.error).toBe("Route data is required");
    });

    it("should reject route without miles or segments", () => {
      const result = engine.validateInputs({}, { id: "truck-1" });
      expect(result.valid).toBe(false);
      expect(result.error).toBe("Route must have miles or grade_segments");
    });

    it("should reject invalid miles", () => {
      const result = engine.validateInputs({ miles: -10 }, { id: "truck-1" });
      expect(result.valid).toBe(false);
      expect(result.error).toBe("Route miles must be between 0 and 5000");
    });

    it("should reject miles over 5000", () => {
      const result = engine.validateInputs({ miles: 6000 }, { id: "truck-1" });
      expect(result.valid).toBe(false);
    });

    it("should reject null truck", () => {
      const result = engine.validateInputs({ miles: 100 }, null);
      expect(result.valid).toBe(false);
      expect(result.error).toBe("Truck data is required");
    });

    it("should reject invalid load weight", () => {
      const result = engine.validateInputs(
        { miles: 100, load_weight_lbs: 60000 },
        { id: "truck-1" }
      );
      expect(result.valid).toBe(false);
      expect(result.error).toBe("Load weight must be between 0 and 50,000 lbs");
    });

    it("should reject extreme grade values", () => {
      const result = engine.validateInputs(
        {
          miles: 100,
          grade_segments: [{ grade: 25, distance: 10 }],
        },
        { id: "truck-1" }
      );
      expect(result.valid).toBe(false);
      expect(result.error).toBe("Grade must be between -20% and 20%");
    });

    it("should accept valid inputs", () => {
      const result = engine.validateInputs(
        { miles: 200, load_weight_lbs: 30000 },
        { id: "truck-1" }
      );
      expect(result.valid).toBe(true);
    });
  });

  describe("getTruckParams", () => {
    it("should return class 8 sleeper defaults for generic truck", () => {
      const params = engine.getTruckParams({});
      expect(params.Crr).toBe(0.006);
      expect(params.Cd).toBe(0.65);
      expect(params.frontalArea).toBe(10);
      expect(params.emptyWeight).toBe(35000);
    });

    it("should return day cab defaults when specified", () => {
      const params = engine.getTruckParams({ type: "day_cab" });
      expect(params.Cd).toBe(0.62);
      expect(params.emptyWeight).toBe(32000);
    });

    it("should return class 7 defaults when specified", () => {
      const params = engine.getTruckParams({ truck_class: "class_7" });
      expect(params.Crr).toBe(0.007);
      expect(params.Cd).toBe(0.55);
      expect(params.emptyWeight).toBe(20000);
    });

    it("should allow parameter overrides", () => {
      const params = engine.getTruckParams({
        rolling_resistance: 0.008,
        drag_coefficient: 0.7,
        frontal_area: 12,
      });
      expect(params.Crr).toBe(0.008);
      expect(params.Cd).toBe(0.7);
      expect(params.frontalArea).toBe(12);
    });
  });

  describe("calculateTotalWeight", () => {
    it("should add load weight to empty weight", () => {
      const truck = {}; // Uses default empty weight of 35000
      const weight = engine.calculateTotalWeight(truck, 40000);
      expect(weight).toBe(75000);
    });

    it("should use truck load_weight_lbs if no param provided", () => {
      const truck = { load_weight_lbs: 25000 };
      const weight = engine.calculateTotalWeight(truck);
      expect(weight).toBe(60000); // 35000 + 25000
    });

    it("should handle zero load weight", () => {
      const truck = {};
      const weight = engine.calculateTotalWeight(truck, 0);
      expect(weight).toBe(35000);
    });
  });

  describe("calculateSegment", () => {
    it("should calculate fuel for flat terrain", () => {
      const params = engine.getTruckParams({});
      const fuel = engine.calculateSegment(100, 0, 70000, 60, params);

      expect(fuel).toBeGreaterThan(0);
      expect(fuel).toBeLessThan(50); // Reasonable range for 100 miles
    });

    it("should use more fuel uphill", () => {
      const params = engine.getTruckParams({});
      const fuelFlat = engine.calculateSegment(100, 0, 70000, 60, params);
      const fuelUphill = engine.calculateSegment(100, 5, 70000, 60, params);

      expect(fuelUphill).toBeGreaterThan(fuelFlat);
    });

    it("should use less fuel downhill", () => {
      const params = engine.getTruckParams({});
      const fuelFlat = engine.calculateSegment(100, 0, 70000, 60, params);
      const fuelDownhill = engine.calculateSegment(100, -5, 70000, 60, params);

      expect(fuelDownhill).toBeLessThan(fuelFlat);
    });

    it("should use more fuel at higher speeds (aerodynamic drag)", () => {
      const params = engine.getTruckParams({});
      const fuelSlow = engine.calculateSegment(100, 0, 70000, 50, params);
      const fuelFast = engine.calculateSegment(100, 0, 70000, 70, params);

      expect(fuelFast).toBeGreaterThan(fuelSlow);
    });

    it("should use more fuel with heavier loads", () => {
      const params = engine.getTruckParams({});
      const fuelLight = engine.calculateSegment(100, 0, 50000, 60, params);
      const fuelHeavy = engine.calculateSegment(100, 0, 80000, 60, params);

      expect(fuelHeavy).toBeGreaterThan(fuelLight);
    });

    it("should return minimum fuel on steep downhill", () => {
      const params = engine.getTruckParams({});
      const fuel = engine.calculateSegment(10, -15, 70000, 40, params);

      expect(fuel).toBeGreaterThan(0);
    });
  });

  describe("calculate (main method)", () => {
    it("should return error for invalid inputs", () => {
      const result = engine.calculate(null, null);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.fuel_gallons).toBeNull();
    });

    it("should calculate fuel for simple flat route", () => {
      const route = { miles: 200, load_weight_lbs: 30000 };
      const truck = { avg_speed_mph: 60 };

      const result = engine.calculate(route, truck);

      expect(result.success).toBe(true);
      expect(result.fuel_gallons).toBeGreaterThan(0);
      expect(result.mpg).toBeGreaterThan(0);
      expect(result.total_miles).toBe(200);
    });

    it("should calculate fuel with grade segments", () => {
      const route = {
        miles: 100,
        load_weight_lbs: 35000,
        grade_segments: [
          { distance: 30, grade: 2 },
          { distance: 40, grade: 0 },
          { distance: 30, grade: -3 },
        ],
      };
      const truck = { avg_speed_mph: 55 };

      const result = engine.calculate(route, truck);

      expect(result.success).toBe(true);
      expect(result.breakdown_by_segment).toHaveLength(3);
      expect(result.breakdown_by_segment[0].grade_pct).toBe(2);
    });

    it("should return segment-level breakdown", () => {
      const route = {
        miles: 50,
        grade_segments: [
          { distance: 25, grade: 1 },
          { distance: 25, grade: -1 },
        ],
      };
      const truck = {};

      const result = engine.calculate(route, truck);

      expect(result.breakdown_by_segment).toBeDefined();
      expect(result.breakdown_by_segment.length).toBe(2);
      result.breakdown_by_segment.forEach((seg) => {
        expect(seg.miles).toBeDefined();
        expect(seg.fuel_gallons).toBeDefined();
        expect(seg.mpg).toBeDefined();
      });
    });

    it("should include params used in result", () => {
      const route = { miles: 100 };
      const truck = {};

      const result = engine.calculate(route, truck);

      expect(result.params_used).toBeDefined();
      expect(result.params_used.Crr).toBeDefined();
      expect(result.params_used.Cd).toBeDefined();
    });

    it("should produce reasonable MPG values", () => {
      const route = { miles: 300, load_weight_lbs: 40000 };
      const truck = {};

      const result = engine.calculate(route, truck);

      // Typical semi-truck MPG is 5-8
      expect(result.mpg).toBeGreaterThan(4);
      expect(result.mpg).toBeLessThan(10);
    });
  });

  describe("estimateTime", () => {
    it("should estimate time including breaks and loading", () => {
      const route = { miles: 500 };
      const truck = { avg_speed_mph: 55 };

      const time = engine.estimateTime(route, truck);

      // 500/55 = ~9 hours driving
      // Plus breaks and loading
      expect(time).toBeGreaterThan(9);
      expect(time).toBeLessThan(15);
    });

    it("should use default speed if not provided", () => {
      const route = { miles: 220 };
      const truck = {};

      const time = engine.estimateTime(route, truck);

      // 220/55 = 4 hours driving + breaks + loading
      expect(time).toBeGreaterThan(4);
    });

    it("should add breaks every 4 hours", () => {
      const route = { miles: 440 }; // 8 hours at 55 mph
      const truck = { avg_speed_mph: 55 };

      const time = engine.estimateTime(route, truck);

      // Should have 2 breaks (30 min each) + 1.5 loading
      expect(time).toBeGreaterThan(10); // 8 driving + 1 breaks + 1.5 loading
    });
  });

  describe("quickEstimateMpg", () => {
    it("should return base MPG for flat terrain", () => {
      const mpg = engine.quickEstimateMpg(100, 0);
      expect(mpg).toBeCloseTo(6.7, 0); // 6.5 base + efficiency adjustment
    });

    it("should reduce MPG for uphill grades", () => {
      const mpgFlat = engine.quickEstimateMpg(100, 0);
      const mpgHill = engine.quickEstimateMpg(100, 3);

      expect(mpgHill).toBeLessThan(mpgFlat);
    });

    it("should increase MPG for downhill grades", () => {
      const mpgFlat = engine.quickEstimateMpg(100, 0);
      const mpgDown = engine.quickEstimateMpg(100, -2);

      expect(mpgDown).toBeGreaterThan(mpgFlat);
    });

    it("should return minimum MPG of 3.0", () => {
      const mpg = engine.quickEstimateMpg(100, 15); // Very steep
      expect(mpg).toBeGreaterThanOrEqual(3.0);
    });

    it("should use truck class defaults", () => {
      const mpgClass7 = engine.quickEstimateMpg(100, 0, "class_7");
      // Class 7 has lower engine efficiency, so no adjustment
      expect(mpgClass7).toBeDefined();
    });
  });

  describe("Singleton Export", () => {
    it("should export singleton instance", () => {
      expect(physicsEngine).toBeInstanceOf(PhysicsEngine);
    });

    it("should be usable without instantiation", () => {
      const result = physicsEngine.calculate(
        { miles: 100 },
        {}
      );
      expect(result.success).toBe(true);
    });
  });
});
