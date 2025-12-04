/**
 * Samsara API Client
 * Story 7.7: Samsara Telemetry Sync Service
 *
 * Handles all communication with the Samsara API including:
 * - Vehicle stats (telemetry)
 * - Trip events
 * - HOS compliance data
 * - Token refresh
 */

import { decryptToken, encryptToken } from './crypto-utils.server';

class SamsaraClient {
  constructor(connection) {
    this.connection = connection;
    this.baseUrl = 'https://api.samsara.com';
    this.accessToken = null;
  }

  /**
   * Initialize the client with decrypted access token
   */
  async init() {
    this.accessToken = decryptToken(this.connection.access_token);
    if (!this.accessToken) {
      throw new Error('Failed to decrypt access token');
    }
    return this;
  }

  /**
   * Make an authenticated API request
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Authorization': `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json',
      ...options.headers
    };

    const response = await fetch(url, {
      ...options,
      headers
    });

    if (response.status === 401) {
      // Token expired, try refresh
      const refreshed = await this.refreshToken();
      if (refreshed) {
        // Retry request with new token
        headers['Authorization'] = `Bearer ${this.accessToken}`;
        const retryResponse = await fetch(url, { ...options, headers });
        return this.handleResponse(retryResponse);
      }
      throw new Error('Token refresh failed');
    }

    return this.handleResponse(response);
  }

  async handleResponse(response) {
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Samsara API error (${response.status}): ${errorText}`);
    }
    return response.json();
  }

  /**
   * Refresh the OAuth access token
   */
  async refreshToken() {
    const refreshToken = decryptToken(this.connection.refresh_token);
    if (!refreshToken) {
      return false;
    }

    try {
      const clientId = process.env.SAMSARA_CLIENT_ID;
      const clientSecret = process.env.SAMSARA_CLIENT_SECRET;

      const response = await fetch('https://api.samsara.com/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: refreshToken
        })
      });

      if (!response.ok) {
        console.error('Token refresh failed:', await response.text());
        return false;
      }

      const tokens = await response.json();
      this.accessToken = tokens.access_token;

      // Return new tokens for storage
      return {
        accessToken: encryptToken(tokens.access_token),
        refreshToken: tokens.refresh_token ? encryptToken(tokens.refresh_token) : this.connection.refresh_token,
        expiresAt: new Date(Date.now() + (tokens.expires_in * 1000))
      };
    } catch (error) {
      console.error('Token refresh error:', error);
      return false;
    }
  }

  /**
   * Get list of vehicles
   */
  async getVehicles() {
    const data = await this.request('/fleet/vehicles');
    return data.data || [];
  }

  /**
   * Get vehicle stats using the Feed endpoint (for incremental sync)
   * @param {string} afterCursor - Pagination cursor from previous request
   * @param {string[]} types - Stat types to fetch (max 3)
   */
  async getVehicleStatsFeed(afterCursor = null, types = ['gps', 'engineStates', 'fuelPercents']) {
    const params = new URLSearchParams({
      types: types.join(',')
    });

    if (afterCursor) {
      params.append('after', afterCursor);
    }

    const data = await this.request(`/fleet/vehicles/stats/feed?${params}`);
    return {
      vehicles: data.data || [],
      pagination: data.pagination || {}
    };
  }

  /**
   * Get vehicle stats history for a time range
   * @param {Date} startTime - Start of time range
   * @param {Date} endTime - End of time range
   * @param {string[]} types - Stat types to fetch
   * @param {string[]} vehicleIds - Optional specific vehicle IDs
   */
  async getVehicleStatsHistory(startTime, endTime, types = ['gps', 'engineStates', 'fuelPercents'], vehicleIds = null) {
    const params = new URLSearchParams({
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      types: types.join(',')
    });

    if (vehicleIds && vehicleIds.length > 0) {
      params.append('vehicleIds', vehicleIds.join(','));
    }

    const data = await this.request(`/fleet/vehicles/stats/history?${params}`);
    return data.data || [];
  }

  /**
   * Get current vehicle stats snapshot
   * @param {string[]} types - Stat types to fetch
   */
  async getVehicleStatsSnapshot(types = ['gps', 'engineStates', 'fuelPercents', 'obdOdometerMeters']) {
    const params = new URLSearchParams({
      types: types.join(',')
    });

    const data = await this.request(`/fleet/vehicles/stats?${params}`);
    return data.data || [];
  }

  /**
   * Get HOS logs for compliance
   * @param {Date} startTime - Start of time range
   * @param {Date} endTime - End of time range
   * @param {string[]} driverIds - Optional specific driver IDs
   */
  async getHOSLogs(startTime, endTime, driverIds = null) {
    const params = new URLSearchParams({
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString()
    });

    if (driverIds && driverIds.length > 0) {
      params.append('driverIds', driverIds.join(','));
    }

    const data = await this.request(`/fleet/hos/logs?${params}`);
    return data.data || [];
  }

  /**
   * Get fuel purchase data (if available through Samsara)
   * @param {Date} startTime - Start of time range
   * @param {Date} endTime - End of time range
   */
  async getFuelPurchases(startTime, endTime) {
    try {
      const params = new URLSearchParams({
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString()
      });

      const data = await this.request(`/fleet/fuel-purchases?${params}`);
      return data.data || [];
    } catch (error) {
      // Fuel purchases endpoint may not be available for all accounts
      console.log('Fuel purchases endpoint not available:', error.message);
      return [];
    }
  }

  /**
   * Get IFTA data for fuel tax reporting
   * @param {number} year - Year
   * @param {number} month - Month (1-12)
   */
  async getIFTAData(year, month) {
    try {
      const params = new URLSearchParams({
        year: year.toString(),
        month: month.toString()
      });

      const data = await this.request(`/fleet/reports/ifta/vehicle-mileage?${params}`);
      return data.data || [];
    } catch (error) {
      console.log('IFTA endpoint not available:', error.message);
      return [];
    }
  }
}

export { SamsaraClient, decryptToken, encryptToken };
