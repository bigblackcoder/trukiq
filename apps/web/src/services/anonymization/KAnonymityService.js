/**
 * K-Anonymity Service
 * Story 4.2: K-Anonymity Check
 *
 * Verifies k-anonymity before contributing data to the network:
 * - Checks that similar records exist (k >= 5)
 * - Holds trips in pending queue if threshold not met
 * - Releases pending trips when threshold is reached
 */

import sql from "@/app/api/utils/sql";

export class KAnonymityService {
  // Minimum k value for anonymity (industry standard for location data)
  static K_THRESHOLD = 5;

  // Quasi-identifiers used for k-anonymity grouping
  static QUASI_IDENTIFIERS = [
    "origin_region",
    "destination_region",
    "truck_class",
    "weight_bucket",
    "season",
  ];

  /**
   * Check if an anonymized trip can be contributed (meets k-anonymity)
   * @param {Object} anonymizedTrip - Anonymized trip data
   * @returns {Object} Check result with canContribute boolean
   */
  async canContribute(anonymizedTrip) {
    try {
      // Build combination key from quasi-identifiers
      const combinationKey = this.buildCombinationKey(anonymizedTrip);

      // Count similar records in network pool
      const similarCount = await this.countSimilarRecords(anonymizedTrip);

      // Check pending queue count as well
      const pendingCount = await this.countPendingRecords(combinationKey);

      const totalCount = similarCount + pendingCount;
      const meetsThreshold = totalCount >= KAnonymityService.K_THRESHOLD - 1; // -1 because current record will be added

      return {
        canContribute: meetsThreshold,
        similar_count: similarCount,
        pending_count: pendingCount,
        total_count: totalCount,
        threshold: KAnonymityService.K_THRESHOLD,
        combination_key: combinationKey,
        reason: meetsThreshold
          ? "Meets k-anonymity threshold"
          : `Need ${KAnonymityService.K_THRESHOLD - totalCount - 1} more similar trips`,
      };
    } catch (error) {
      console.error("K-anonymity check error:", error);
      return {
        canContribute: false,
        error: error.message,
        reason: "Error checking k-anonymity",
      };
    }
  }

  /**
   * Count similar records in the network trip pool
   */
  async countSimilarRecords(anonymizedTrip) {
    const result = await sql`
      SELECT COUNT(*) as count
      FROM network_trip_pool
      WHERE origin_region = ${anonymizedTrip.origin_region}
        AND destination_region = ${anonymizedTrip.destination_region}
        AND truck_class = ${anonymizedTrip.truck_class}
        AND weight_bucket = ${anonymizedTrip.weight_bucket}
        AND season = ${anonymizedTrip.season}
    `;

    return parseInt(result[0]?.count || 0);
  }

  /**
   * Count similar records in the pending contribution queue
   */
  async countPendingRecords(combinationKey) {
    const result = await sql`
      SELECT COUNT(*) as count
      FROM network_contribution_pending
      WHERE combination_key = ${combinationKey}
        AND status = 'pending'
    `;

    return parseInt(result[0]?.count || 0);
  }

  /**
   * Add trip to pending queue (doesn't meet k-anonymity yet)
   */
  async addToPendingQueue(anonymizedTrip, tripCompletionId) {
    const combinationKey = this.buildCombinationKey(anonymizedTrip);

    await sql`
      INSERT INTO network_contribution_pending (
        trip_completion_id,
        combination_key,
        anonymized_data,
        status,
        created_at
      ) VALUES (
        ${tripCompletionId},
        ${combinationKey},
        ${JSON.stringify(anonymizedTrip)},
        'pending',
        NOW()
      )
      ON CONFLICT (trip_completion_id) DO NOTHING
    `;

    return {
      success: true,
      queued: true,
      combination_key: combinationKey,
    };
  }

  /**
   * Check and release pending trips that now meet k-anonymity
   */
  async releasePendingTrips(combinationKey) {
    // Count how many are now in this combination
    const countResult = await sql`
      SELECT COUNT(*) as count
      FROM network_contribution_pending
      WHERE combination_key = ${combinationKey}
        AND status = 'pending'
    `;

    const pendingCount = parseInt(countResult[0]?.count || 0);

    // Also count existing network pool records
    const existingResult = await sql`
      SELECT COUNT(*) as count
      FROM network_trip_pool
      WHERE corridor_id LIKE ${`%${combinationKey.split('_')[0]}_to_${combinationKey.split('_')[1]}%`}
    `;

    const existingCount = parseInt(existingResult[0]?.count || 0);
    const totalCount = pendingCount + existingCount;

    if (totalCount >= KAnonymityService.K_THRESHOLD) {
      // Get all pending records for this combination
      const pendingRecords = await sql`
        SELECT id, trip_completion_id, anonymized_data
        FROM network_contribution_pending
        WHERE combination_key = ${combinationKey}
          AND status = 'pending'
      `;

      // Return records ready for contribution
      return {
        ready: true,
        records: pendingRecords.map((r) => ({
          id: r.id,
          trip_completion_id: r.trip_completion_id,
          anonymized_data: typeof r.anonymized_data === "string"
            ? JSON.parse(r.anonymized_data)
            : r.anonymized_data,
        })),
        count: pendingRecords.length,
      };
    }

    return {
      ready: false,
      pending_count: pendingCount,
      needed: KAnonymityService.K_THRESHOLD - totalCount,
    };
  }

  /**
   * Mark pending records as contributed
   */
  async markAsContributed(pendingIds) {
    if (!pendingIds || pendingIds.length === 0) return;

    await sql`
      UPDATE network_contribution_pending
      SET status = 'contributed', contributed_at = NOW()
      WHERE id = ANY(${pendingIds})
    `;
  }

  /**
   * Build combination key from quasi-identifiers
   */
  buildCombinationKey(anonymizedTrip) {
    return KAnonymityService.QUASI_IDENTIFIERS
      .map((qi) => anonymizedTrip[qi] || "unknown")
      .join("_");
  }

  /**
   * Get anonymity statistics for a corridor
   */
  async getCorridorAnonymityStats(originRegion, destRegion) {
    const result = await sql`
      SELECT
        truck_class,
        weight_bucket,
        season,
        COUNT(*) as count
      FROM network_trip_pool
      WHERE origin_region = ${originRegion}
        AND destination_region = ${destRegion}
      GROUP BY truck_class, weight_bucket, season
      ORDER BY count DESC
    `;

    return {
      origin_region: originRegion,
      destination_region: destRegion,
      combinations: result,
      total_combinations: result.length,
    };
  }

  /**
   * Check diversity of a dataset (l-diversity)
   * Ensures sensitive attributes have sufficient diversity
   */
  async checkLDiversity(combinationKey, sensitiveAttribute = "actual_mpg", l = 3) {
    // Get distinct values of sensitive attribute for this combination
    const result = await sql`
      SELECT COUNT(DISTINCT ${sql.raw(sensitiveAttribute)}) as distinct_count
      FROM network_trip_pool
      WHERE corridor_id LIKE ${`%${combinationKey}%`}
    `;

    const distinctCount = parseInt(result[0]?.distinct_count || 0);

    return {
      meets_l_diversity: distinctCount >= l,
      distinct_values: distinctCount,
      required: l,
    };
  }
}

export default KAnonymityService;
