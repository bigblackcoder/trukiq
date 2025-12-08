/**
 * Regulatory Service
 * 
 * Manages weight regulations including:
 * - Federal Bridge Formula calculations
 * - State-specific weight limits
 * - Axle group configurations
 * - Regulation updates and sync
 */

import sql from "@/app/api/utils/sql";

export class RegulatoryService {
  /**
   * Get weight limits for a jurisdiction (federal or state)
   * @param {string} jurisdiction - 'federal' or state code (e.g., 'CA', 'TX')
   * @param {Object} axleConfig - Axle configuration { steerSpacing, driveSpacing, trailerSpacing, driveAxles, trailerAxles }
   * @returns {Object} Weight limits object
   */
  async getWeightLimits(jurisdiction = "federal", axleConfig = {}) {
    try {
      // Get fixed limits
      const steerLimit = await this.getRegulation(jurisdiction, "steer_axle");
      const totalLimit = await this.getRegulation(jurisdiction, "total_weight");

      // Calculate drive axle limit (may use Bridge Formula)
      const driveLimit = await this.calculateDriveAxleLimit(
        jurisdiction,
        axleConfig.driveSpacing || 8.5,
        axleConfig.driveAxles || 2
      );

      // Calculate trailer axle limit (may use Bridge Formula)
      const trailerLimit = await this.calculateTrailerAxleLimit(
        jurisdiction,
        axleConfig.trailerSpacing || 8.5,
        axleConfig.trailerAxles || 2
      );

      return {
        steer: steerLimit?.limit_value || 12000,
        drive: driveLimit,
        trailer: trailerLimit,
        total: totalLimit?.limit_value || 80000,
        jurisdiction,
        source: steerLimit?.source || "federal",
        effective_date: steerLimit?.effective_date || new Date().toISOString(),
      };
    } catch (error) {
      console.error("Error fetching weight limits:", error);
      // Return federal defaults on error
      return this.getFederalDefaults();
    }
  }

  /**
   * Get a specific regulation
   * @param {string} jurisdiction - 'federal' or state code
   * @param {string} regulationType - 'steer_axle', 'drive_axle', 'trailer_axle', 'total_weight'
   * @returns {Object|null} Regulation object
   */
  async getRegulation(jurisdiction, regulationType) {
    try {
      const result = await sql`
        SELECT 
          limit_value,
          formula_type,
          formula_params,
          effective_date,
          source,
          notes
        FROM get_active_regulation(${jurisdiction}, ${regulationType})
      `;

      if (result.length > 0) {
        return {
          limit_value: result[0].limit_value,
          formula_type: result[0].formula_type,
          formula_params: result[0].formula_params,
          effective_date: result[0].effective_date,
          source: result[0].source,
          notes: result[0].notes,
        };
      }

      return null;
    } catch (error) {
      console.error(`Error fetching regulation ${regulationType} for ${jurisdiction}:`, error);
      return null;
    }
  }

  /**
   * Calculate drive axle limit using Bridge Formula if applicable
   * @param {string} jurisdiction - 'federal' or state code
   * @param {number} axleSpacing - Axle spacing in feet
   * @param {number} numberOfAxles - Number of axles in group
   * @returns {number} Weight limit in lbs
   */
  async calculateDriveAxleLimit(jurisdiction, axleSpacing = 8.5, numberOfAxles = 2) {
    try {
      // Check if there's a fixed limit for tandem axles
      const tandemReg = await this.getRegulation(jurisdiction, "tandem_axle");
      if (tandemReg?.limit_value) {
        // Use fixed limit if available
        return tandemReg.limit_value;
      }

      // Otherwise calculate using Bridge Formula
      return this.calculateBridgeFormula(axleSpacing, numberOfAxles);
    } catch (error) {
      console.error("Error calculating drive axle limit:", error);
      return 34000; // Federal default
    }
  }

  /**
   * Calculate trailer axle limit using Bridge Formula if applicable
   * @param {string} jurisdiction - 'federal' or state code
   * @param {number} axleSpacing - Axle spacing in feet
   * @param {number} numberOfAxles - Number of axles in group
   * @returns {number} Weight limit in lbs
   */
  async calculateTrailerAxleLimit(jurisdiction, axleSpacing = 8.5, numberOfAxles = 2) {
    try {
      // Check if there's a fixed limit for tandem axles
      const tandemReg = await this.getRegulation(jurisdiction, "tandem_axle");
      if (tandemReg?.limit_value) {
        return tandemReg.limit_value;
      }

      // Otherwise calculate using Bridge Formula
      return this.calculateBridgeFormula(axleSpacing, numberOfAxles);
    } catch (error) {
      console.error("Error calculating trailer axle limit:", error);
      return 34000; // Federal default
    }
  }

  /**
   * Calculate Federal Bridge Formula weight
   * Formula: W = 500 * (LN / (N-1) + 12N + 36)
   * Where: W = max weight (lbs), L = axle spacing (feet), N = number of axles
   * @param {number} axleSpacing - Axle spacing in feet
   * @param {number} numberOfAxles - Number of axles in group
   * @returns {number} Maximum weight in lbs
   */
  calculateBridgeFormula(axleSpacing, numberOfAxles) {
    if (numberOfAxles < 2) {
      return 0;
    }

    // Federal Bridge Formula: W = 500 * (LN / (N-1) + 12N + 36)
    const maxWeight = Math.round(
      500 * ((axleSpacing * numberOfAxles) / (numberOfAxles - 1) + 12 * numberOfAxles + 36)
    );

    return maxWeight;
  }

  /**
   * Get federal default limits (fallback)
   * @returns {Object} Default weight limits
   */
  getFederalDefaults() {
    return {
      steer: 12000,
      drive: 34000,
      trailer: 34000,
      total: 80000,
      jurisdiction: "federal",
      source: "federal_defaults",
      effective_date: new Date().toISOString(),
    };
  }

  /**
   * Check if a weight configuration is legal
   * @param {Object} weights - { steer, drive, trailer, total }
   * @param {Object} limits - { steer, drive, trailer, total }
   * @returns {Object} Compliance check result
   */
  checkCompliance(weights, limits) {
    const violations = [];
    const warnings = [];

    // Check steer axle
    if (weights.steer > limits.steer) {
      violations.push({
        axle: "steer",
        weight: weights.steer,
        limit: limits.steer,
        overage: weights.steer - limits.steer,
        severity: "critical",
      });
    } else if (weights.steer > limits.steer * 0.95) {
      warnings.push({
        axle: "steer",
        weight: weights.steer,
        limit: limits.steer,
        percentage: (weights.steer / limits.steer) * 100,
        severity: "warning",
      });
    }

    // Check drive axles
    if (weights.drive > limits.drive) {
      violations.push({
        axle: "drive",
        weight: weights.drive,
        limit: limits.drive,
        overage: weights.drive - limits.drive,
        severity: "critical",
      });
    } else if (weights.drive > limits.drive * 0.95) {
      warnings.push({
        axle: "drive",
        weight: weights.drive,
        limit: limits.drive,
        percentage: (weights.drive / limits.drive) * 100,
        severity: "warning",
      });
    }

    // Check trailer axles
    if (weights.trailer > limits.trailer) {
      violations.push({
        axle: "trailer",
        weight: weights.trailer,
        limit: limits.trailer,
        overage: weights.trailer - limits.trailer,
        severity: "critical",
      });
    } else if (weights.trailer > limits.trailer * 0.95) {
      warnings.push({
        axle: "trailer",
        weight: weights.trailer,
        limit: limits.trailer,
        percentage: (weights.trailer / limits.trailer) * 100,
        severity: "warning",
      });
    }

    // Check total weight
    if (weights.total > limits.total) {
      violations.push({
        axle: "total",
        weight: weights.total,
        limit: limits.total,
        overage: weights.total - limits.total,
        severity: "critical",
      });
    }

    return {
      isLegal: violations.length === 0,
      violations,
      warnings,
      limits,
    };
  }

  /**
   * Sync regulations from external source (future implementation)
   * @param {string} source - Source identifier ('dot', 'fmcsa', etc.)
   * @returns {Object} Sync result
   */
  async syncRegulations(source = "manual") {
    // TODO: Implement API integration with DOT/FMCSA
    // For now, this is a placeholder for future functionality
    console.log(`Regulation sync from ${source} - not yet implemented`);
    return {
      success: false,
      message: "Regulation sync not yet implemented",
    };
  }

  /**
   * Update a regulation (admin function)
   * @param {Object} regulation - Regulation data
   * @returns {Object} Update result
   */
  async updateRegulation(regulation) {
    try {
      const {
        jurisdiction,
        regulation_type,
        limit_value,
        formula_type,
        formula_params,
        effective_date,
        expiration_date,
        source,
        notes,
      } = regulation;

      const result = await sql`
        INSERT INTO weight_regulations (
          jurisdiction,
          regulation_type,
          limit_value,
          formula_type,
          formula_params,
          effective_date,
          expiration_date,
          source,
          notes
        ) VALUES (
          ${jurisdiction},
          ${regulation_type},
          ${limit_value},
          ${formula_type || null},
          ${formula_params ? JSON.stringify(formula_params) : null},
          ${effective_date || new Date()},
          ${expiration_date || null},
          ${source || "manual"},
          ${notes || null}
        )
        ON CONFLICT (jurisdiction, regulation_type, effective_date) 
        DO UPDATE SET
          limit_value = EXCLUDED.limit_value,
          formula_type = EXCLUDED.formula_type,
          formula_params = EXCLUDED.formula_params,
          expiration_date = EXCLUDED.expiration_date,
          source = EXCLUDED.source,
          notes = EXCLUDED.notes,
          updated_at = NOW()
        RETURNING id
      `;

      return {
        success: true,
        regulation_id: result[0].id,
      };
    } catch (error) {
      console.error("Error updating regulation:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

// Export singleton instance
export const regulatoryService = new RegulatoryService();

