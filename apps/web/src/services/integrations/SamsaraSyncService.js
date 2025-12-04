/**
 * Samsara Sync Service
 * Story 7.7: Samsara Telemetry Sync Service
 *
 * Handles periodic synchronization of telemetry data from Samsara:
 * - Fetches vehicle stats (GPS, fuel, engine state)
 * - Stores in eld_telemetry_logs table
 * - Updates sync status on connection
 * - Handles pagination and rate limiting
 */

import sql from "@/app/api/utils/sql";
import { SamsaraClient, encryptToken } from "./SamsaraClient";

class SamsaraSyncService {
  constructor() {
    this.rateLimitDelay = 200; // 5 req/sec = 200ms between requests
  }

  /**
   * Sync all active Samsara connections
   * Called by cron job or API endpoint
   */
  async syncAllConnections() {
    const connections = await sql`
      SELECT * FROM eld_connections
      WHERE provider = 'samsara'
      AND status = 'active'
    `;

    console.log(`Starting Samsara sync for ${connections.length} connections`);

    const results = {
      total: connections.length,
      success: 0,
      failed: 0,
      errors: []
    };

    for (const connection of connections) {
      try {
        await this.syncConnection(connection);
        results.success++;
      } catch (error) {
        console.error(`Sync failed for connection ${connection.id}:`, error);
        results.failed++;
        results.errors.push({
          connectionId: connection.id,
          error: error.message
        });

        // Update connection with error
        await sql`
          UPDATE eld_connections
          SET
            sync_error = ${error.message},
            status = CASE WHEN ${error.message} LIKE '%401%' OR ${error.message} LIKE '%expired%' THEN 'expired' ELSE status END,
            updated_at = NOW()
          WHERE id = ${connection.id}
        `;
      }

      // Rate limiting between connections
      await this.delay(this.rateLimitDelay);
    }

    console.log(`Samsara sync complete: ${results.success}/${results.total} successful`);
    return results;
  }

  /**
   * Sync a single connection
   */
  async syncConnection(connection) {
    const startTime = Date.now();

    // Create sync log entry
    const syncLog = await sql`
      INSERT INTO integration_sync_logs (
        connection_type,
        connection_id,
        sync_type,
        status,
        metadata
      ) VALUES (
        'eld',
        ${connection.id},
        'incremental',
        'running',
        ${JSON.stringify({ provider: 'samsara' })}
      )
      RETURNING id
    `;
    const syncLogId = syncLog[0].id;

    try {
      // Initialize Samsara client
      const client = new SamsaraClient(connection);
      await client.init();

      // Get mapped vehicles for this connection
      const vehicles = await sql`
        SELECT * FROM eld_vehicles
        WHERE eld_connection_id = ${connection.id}
        AND is_mapped = true
      `;

      if (vehicles.length === 0) {
        console.log(`No mapped vehicles for connection ${connection.id}, skipping telemetry sync`);
        await this.completeSyncLog(syncLogId, 'success', 0, 0, 0);
        return;
      }

      // Fetch vehicle stats snapshot
      const vehicleStats = await client.getVehicleStatsSnapshot([
        'gps',
        'engineStates',
        'fuelPercents',
        'obdOdometerMeters'
      ]);

      let recordsCreated = 0;
      let recordsUpdated = 0;

      // Process each vehicle's stats
      for (const vehicleStat of vehicleStats) {
        const eldVehicle = vehicles.find(v => v.provider_vehicle_id === vehicleStat.id);
        if (!eldVehicle) continue;

        // Extract the latest values from each stat type
        const telemetryRecord = this.extractTelemetryRecord(vehicleStat, eldVehicle.id);

        if (telemetryRecord) {
          await sql`
            INSERT INTO eld_telemetry_logs (
              eld_vehicle_id,
              recorded_at,
              latitude,
              longitude,
              speed_mph,
              odometer_miles,
              fuel_percent,
              engine_state,
              raw_data
            ) VALUES (
              ${telemetryRecord.eld_vehicle_id},
              ${telemetryRecord.recorded_at},
              ${telemetryRecord.latitude},
              ${telemetryRecord.longitude},
              ${telemetryRecord.speed_mph},
              ${telemetryRecord.odometer_miles},
              ${telemetryRecord.fuel_percent},
              ${telemetryRecord.engine_state},
              ${JSON.stringify(vehicleStat)}
            )
          `;
          recordsCreated++;
        }

        // Rate limiting
        await this.delay(50);
      }

      // Check for token refresh
      const refreshResult = await this.checkAndRefreshToken(client, connection);
      if (refreshResult) {
        await sql`
          UPDATE eld_connections
          SET
            access_token = ${refreshResult.accessToken},
            refresh_token = ${refreshResult.refreshToken},
            token_expires_at = ${refreshResult.expiresAt},
            updated_at = NOW()
          WHERE id = ${connection.id}
        `;
      }

      // Update connection sync status
      await sql`
        UPDATE eld_connections
        SET
          last_sync_at = NOW(),
          sync_error = NULL,
          updated_at = NOW()
        WHERE id = ${connection.id}
      `;

      // Complete sync log
      const duration = Date.now() - startTime;
      await this.completeSyncLog(syncLogId, 'success', vehicleStats.length, recordsCreated, recordsUpdated, { duration });

      console.log(`Synced ${recordsCreated} telemetry records for connection ${connection.id} in ${duration}ms`);

    } catch (error) {
      await this.completeSyncLog(syncLogId, 'error', 0, 0, 0, { error: error.message });
      throw error;
    }
  }

  /**
   * Extract telemetry record from Samsara vehicle stats response
   */
  extractTelemetryRecord(vehicleStat, eldVehicleId) {
    const record = {
      eld_vehicle_id: eldVehicleId,
      recorded_at: new Date(),
      latitude: null,
      longitude: null,
      speed_mph: null,
      odometer_miles: null,
      fuel_percent: null,
      engine_state: 'unknown'
    };

    // Extract GPS data
    if (vehicleStat.gps && vehicleStat.gps.length > 0) {
      const latestGps = vehicleStat.gps[vehicleStat.gps.length - 1];
      record.latitude = latestGps.latitude;
      record.longitude = latestGps.longitude;
      record.speed_mph = latestGps.speedMilesPerHour;
      record.recorded_at = new Date(latestGps.time);
    }

    // Extract fuel percent
    if (vehicleStat.fuelPercents && vehicleStat.fuelPercents.length > 0) {
      const latestFuel = vehicleStat.fuelPercents[vehicleStat.fuelPercents.length - 1];
      record.fuel_percent = latestFuel.value;
    }

    // Extract engine state
    if (vehicleStat.engineStates && vehicleStat.engineStates.length > 0) {
      const latestEngine = vehicleStat.engineStates[vehicleStat.engineStates.length - 1];
      record.engine_state = latestEngine.value?.toLowerCase() || 'unknown';
    }

    // Extract odometer
    if (vehicleStat.obdOdometerMeters && vehicleStat.obdOdometerMeters.length > 0) {
      const latestOdo = vehicleStat.obdOdometerMeters[vehicleStat.obdOdometerMeters.length - 1];
      // Convert meters to miles
      record.odometer_miles = latestOdo.value * 0.000621371;
    }

    // Only return if we have at least GPS data
    if (record.latitude !== null && record.longitude !== null) {
      return record;
    }

    return null;
  }

  /**
   * Sync historical data for a connection (backfill)
   * @param {string} connectionId - Connection UUID
   * @param {Date} startTime - Start of history range
   * @param {Date} endTime - End of history range
   */
  async syncHistoricalData(connectionId, startTime, endTime) {
    const connection = await sql`
      SELECT * FROM eld_connections
      WHERE id = ${connectionId}
      AND provider = 'samsara'
    `;

    if (connection.length === 0) {
      throw new Error('Connection not found');
    }

    const client = new SamsaraClient(connection[0]);
    await client.init();

    // Get mapped vehicles
    const vehicles = await sql`
      SELECT * FROM eld_vehicles
      WHERE eld_connection_id = ${connectionId}
      AND is_mapped = true
    `;

    const vehicleIds = vehicles.map(v => v.provider_vehicle_id);

    // Fetch historical stats
    const historicalStats = await client.getVehicleStatsHistory(
      startTime,
      endTime,
      ['gps', 'engineStates', 'fuelPercents', 'obdOdometerMeters'],
      vehicleIds
    );

    let recordsCreated = 0;

    for (const vehicleStat of historicalStats) {
      const eldVehicle = vehicles.find(v => v.provider_vehicle_id === vehicleStat.id);
      if (!eldVehicle) continue;

      // Process all GPS points in the history
      if (vehicleStat.gps) {
        for (const gpsPoint of vehicleStat.gps) {
          const telemetryRecord = {
            eld_vehicle_id: eldVehicle.id,
            recorded_at: new Date(gpsPoint.time),
            latitude: gpsPoint.latitude,
            longitude: gpsPoint.longitude,
            speed_mph: gpsPoint.speedMilesPerHour,
            odometer_miles: null,
            fuel_percent: null,
            engine_state: 'unknown'
          };

          // Find corresponding fuel/engine data by timestamp
          if (vehicleStat.fuelPercents) {
            const closestFuel = this.findClosestByTime(vehicleStat.fuelPercents, gpsPoint.time);
            if (closestFuel) telemetryRecord.fuel_percent = closestFuel.value;
          }

          if (vehicleStat.engineStates) {
            const closestEngine = this.findClosestByTime(vehicleStat.engineStates, gpsPoint.time);
            if (closestEngine) telemetryRecord.engine_state = closestEngine.value?.toLowerCase() || 'unknown';
          }

          await sql`
            INSERT INTO eld_telemetry_logs (
              eld_vehicle_id,
              recorded_at,
              latitude,
              longitude,
              speed_mph,
              odometer_miles,
              fuel_percent,
              engine_state
            ) VALUES (
              ${telemetryRecord.eld_vehicle_id},
              ${telemetryRecord.recorded_at},
              ${telemetryRecord.latitude},
              ${telemetryRecord.longitude},
              ${telemetryRecord.speed_mph},
              ${telemetryRecord.odometer_miles},
              ${telemetryRecord.fuel_percent},
              ${telemetryRecord.engine_state}
            )
            ON CONFLICT DO NOTHING
          `;
          recordsCreated++;
        }
      }
    }

    return { recordsCreated };
  }

  /**
   * Find the data point closest to a target time
   */
  findClosestByTime(dataPoints, targetTime) {
    if (!dataPoints || dataPoints.length === 0) return null;

    const targetMs = new Date(targetTime).getTime();
    let closest = dataPoints[0];
    let closestDiff = Math.abs(new Date(closest.time).getTime() - targetMs);

    for (const point of dataPoints) {
      const diff = Math.abs(new Date(point.time).getTime() - targetMs);
      if (diff < closestDiff) {
        closest = point;
        closestDiff = diff;
      }
    }

    // Only return if within 5 minutes
    if (closestDiff < 5 * 60 * 1000) {
      return closest;
    }
    return null;
  }

  /**
   * Check if token needs refresh (within 1 hour of expiry)
   */
  async checkAndRefreshToken(client, connection) {
    if (!connection.token_expires_at) return null;

    const expiresAt = new Date(connection.token_expires_at);
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);

    if (expiresAt < oneHourFromNow) {
      console.log(`Token expiring soon for connection ${connection.id}, refreshing...`);
      return await client.refreshToken();
    }

    return null;
  }

  /**
   * Complete a sync log entry
   */
  async completeSyncLog(syncLogId, status, fetched, created, updated, metadata = {}) {
    await sql`
      UPDATE integration_sync_logs
      SET
        completed_at = NOW(),
        status = ${status},
        records_fetched = ${fetched},
        records_created = ${created},
        records_updated = ${updated},
        metadata = metadata || ${JSON.stringify(metadata)}
      WHERE id = ${syncLogId}
    `;
  }

  /**
   * Utility delay function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export { SamsaraSyncService };
