/**
 * Feature Flag Service
 * Story 1.9: Feature Flags Service
 *
 * Simple A/B testing and gradual rollout system:
 * - Percentage-based rollout
 * - User allowlists for beta testing
 * - Consistent hashing for user assignment
 */

import sql from '@/app/api/utils/sql';

export class FeatureFlagService {
  constructor() {
    this.cache = new Map();
    this.cacheTTL = 5 * 60 * 1000; // 5 minutes cache
    this.lastCacheRefresh = 0;
  }

  /**
   * Check if user is in experiment/feature
   * @param {string} userId - User ID
   * @param {string} flagName - Feature flag name
   * @returns {Promise<boolean>} Whether feature is enabled for user
   */
  async isEnabled(userId, flagName) {
    const flag = await this.getFlag(flagName);

    if (!flag) {
      return false; // Flag doesn't exist - default to disabled
    }

    // Check allowlist first
    if (flag.user_allowlist && flag.user_allowlist.includes(userId)) {
      return true;
    }

    // Check percentage rollout
    if (flag.enabled_percentage >= 100) {
      return true;
    }

    if (flag.enabled_percentage <= 0) {
      return false;
    }

    // Use consistent hashing for deterministic assignment
    const hash = this.hashUserFlag(userId, flagName);
    const bucket = hash % 100;

    return bucket < flag.enabled_percentage;
  }

  /**
   * Get feature flag configuration
   * @param {string} flagName - Feature flag name
   * @returns {Promise<Object|null>} Flag configuration or null
   */
  async getFlag(flagName) {
    // Refresh cache if stale
    await this.refreshCacheIfNeeded();

    return this.cache.get(flagName) || null;
  }

  /**
   * Get all feature flags
   * @returns {Promise<Array>} All flags
   */
  async getAllFlags() {
    await this.refreshCacheIfNeeded();
    return Array.from(this.cache.values());
  }

  /**
   * Refresh cache if needed
   */
  async refreshCacheIfNeeded() {
    const now = Date.now();
    if (now - this.lastCacheRefresh < this.cacheTTL) {
      return; // Cache still fresh
    }

    try {
      const flags = await sql`
        SELECT flag_name, enabled_percentage, user_allowlist, metadata
        FROM feature_flags
      `;

      this.cache.clear();
      for (const flag of flags) {
        this.cache.set(flag.flag_name, {
          name: flag.flag_name,
          enabled_percentage: flag.enabled_percentage,
          user_allowlist: flag.user_allowlist || [],
          metadata: flag.metadata || {},
        });
      }

      this.lastCacheRefresh = now;
    } catch (error) {
      console.error('FeatureFlagService: Failed to refresh cache', error);
      // Keep stale cache rather than failing
    }
  }

  /**
   * Force cache refresh
   */
  async refreshCache() {
    this.lastCacheRefresh = 0;
    await this.refreshCacheIfNeeded();
  }

  /**
   * Create or update a feature flag
   * @param {string} flagName - Flag name
   * @param {Object} config - Flag configuration
   * @returns {Promise<Object>} Created/updated flag
   */
  async setFlag(flagName, config) {
    const result = await sql`
      INSERT INTO feature_flags (flag_name, enabled_percentage, user_allowlist, metadata)
      VALUES (
        ${flagName},
        ${config.enabled_percentage || 0},
        ${config.user_allowlist || []},
        ${JSON.stringify(config.metadata || {})}
      )
      ON CONFLICT (flag_name) DO UPDATE SET
        enabled_percentage = ${config.enabled_percentage || 0},
        user_allowlist = ${config.user_allowlist || []},
        metadata = ${JSON.stringify(config.metadata || {})},
        updated_at = NOW()
      RETURNING *
    `;

    // Invalidate cache
    this.lastCacheRefresh = 0;

    return result[0];
  }

  /**
   * Add user to flag allowlist
   * @param {string} flagName - Flag name
   * @param {string} userId - User ID to add
   */
  async addToAllowlist(flagName, userId) {
    await sql`
      UPDATE feature_flags
      SET user_allowlist = array_append(user_allowlist, ${userId}),
          updated_at = NOW()
      WHERE flag_name = ${flagName}
      AND NOT (${userId} = ANY(user_allowlist))
    `;

    this.lastCacheRefresh = 0;
  }

  /**
   * Remove user from flag allowlist
   * @param {string} flagName - Flag name
   * @param {string} userId - User ID to remove
   */
  async removeFromAllowlist(flagName, userId) {
    await sql`
      UPDATE feature_flags
      SET user_allowlist = array_remove(user_allowlist, ${userId}),
          updated_at = NOW()
      WHERE flag_name = ${flagName}
    `;

    this.lastCacheRefresh = 0;
  }

  /**
   * Update rollout percentage
   * @param {string} flagName - Flag name
   * @param {number} percentage - New percentage (0-100)
   */
  async setRolloutPercentage(flagName, percentage) {
    const clampedPct = Math.max(0, Math.min(100, percentage));

    await sql`
      UPDATE feature_flags
      SET enabled_percentage = ${clampedPct},
          updated_at = NOW()
      WHERE flag_name = ${flagName}
    `;

    this.lastCacheRefresh = 0;
  }

  /**
   * Consistent hash for user+flag combination
   * Ensures same user gets same result for same flag
   * @param {string} userId - User ID
   * @param {string} flagName - Flag name
   * @returns {number} Hash value (0-99999999)
   */
  hashUserFlag(userId, flagName) {
    const str = `${userId}:${flagName}`;
    let hash = 0;

    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }

    return Math.abs(hash);
  }

  /**
   * Get multiple flags at once for a user
   * @param {string} userId - User ID
   * @param {Array<string>} flagNames - Flag names to check
   * @returns {Promise<Object>} Map of flag name -> enabled status
   */
  async getEnabledFlags(userId, flagNames) {
    const result = {};

    for (const flagName of flagNames) {
      result[flagName] = await this.isEnabled(userId, flagName);
    }

    return result;
  }

  /**
   * Check AI-specific feature flags
   * @param {string} userId - User ID
   * @returns {Promise<Object>} AI feature enablement
   */
  async getAIFeatureFlags(userId) {
    return this.getEnabledFlags(userId, [
      'ai_predictions_enabled',
      'network_learning_enabled',
      'new_fuel_model_v2',
      'push_notifications_enabled',
      'profit_dashboard_enabled',
    ]);
  }
}

// Export singleton instance
export const featureFlagService = new FeatureFlagService();

export default FeatureFlagService;
