/**
 * Trip Detection Service
 * Story 7.8: ELD Trip Detection
 *
 * Automatically detects trips from ELD telemetry data:
 * - Trip starts when engine turns ON and vehicle moves
 * - Trip ends when engine is OFF for >15 minutes
 * - Calculates trip metrics (miles, fuel used, duration)
 * - Links trips to load_analyses if timestamps match
 */

import sql from "@/app/api/utils/sql";

class TripDetectionService {
  constructor() {
    // Configuration
    this.engineOffThresholdMinutes = 15; // Minutes of engine off to end trip
    this.minTripDistanceMiles = 1; // Minimum miles to count as a trip
    this.minTripDurationMinutes = 5; // Minimum duration to count as a trip
  }

  /**
   * Detect trips for all active ELD vehicles
   * Called after telemetry sync
   */
  async detectTripsForAllVehicles() {
    const vehicles = await sql`
      SELECT ev.*, ec.user_id
      FROM eld_vehicles ev
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      WHERE ev.is_mapped = true
      AND ec.status = 'active'
    `;

    console.log(`Detecting trips for ${vehicles.length} vehicles`);

    const results = {
      vehiclesProcessed: vehicles.length,
      tripsStarted: 0,
      tripsEnded: 0,
      errors: []
    };

    for (const vehicle of vehicles) {
      try {
        const vehicleResult = await this.detectTripsForVehicle(vehicle);
        results.tripsStarted += vehicleResult.tripsStarted;
        results.tripsEnded += vehicleResult.tripsEnded;
      } catch (error) {
        console.error(`Trip detection failed for vehicle ${vehicle.id}:`, error);
        results.errors.push({
          vehicleId: vehicle.id,
          error: error.message
        });
      }
    }

    console.log(`Trip detection complete: ${results.tripsStarted} started, ${results.tripsEnded} ended`);
    return results;
  }

  /**
   * Detect trips for a single vehicle
   */
  async detectTripsForVehicle(vehicle) {
    const results = { tripsStarted: 0, tripsEnded: 0 };

    // Get recent telemetry (last 30 minutes to catch recent events)
    const recentTelemetry = await sql`
      SELECT *
      FROM eld_telemetry_logs
      WHERE eld_vehicle_id = ${vehicle.id}
      AND recorded_at > NOW() - INTERVAL '30 minutes'
      ORDER BY recorded_at ASC
    `;

    if (recentTelemetry.length === 0) {
      return results;
    }

    // Get current in-progress trip (if any)
    const inProgressTrip = await sql`
      SELECT *
      FROM eld_trips
      WHERE eld_vehicle_id = ${vehicle.id}
      AND status = 'in_progress'
      ORDER BY start_time DESC
      LIMIT 1
    `;

    const currentTrip = inProgressTrip[0] || null;
    const latestTelemetry = recentTelemetry[recentTelemetry.length - 1];

    // Determine current engine state
    const engineIsOn = latestTelemetry.engine_state === 'on';
    const engineIsOff = latestTelemetry.engine_state === 'off';

    // CASE 1: No current trip and engine is ON -> Start new trip
    if (!currentTrip && engineIsOn) {
      // Find the first telemetry point where engine turned on
      const tripStartPoint = recentTelemetry.find(t => t.engine_state === 'on') || latestTelemetry;

      await this.startTrip(vehicle, tripStartPoint);
      results.tripsStarted++;
    }

    // CASE 2: Have current trip and engine is OFF -> Check if trip should end
    if (currentTrip && engineIsOff) {
      // Find how long engine has been off
      const engineOffDuration = await this.getEngineOffDuration(vehicle.id, latestTelemetry.recorded_at);

      if (engineOffDuration >= this.engineOffThresholdMinutes) {
        // Find the last point where engine was ON
        const lastOnPoint = await this.getLastEngineOnPoint(vehicle.id, currentTrip.start_time);

        await this.endTrip(currentTrip, lastOnPoint || latestTelemetry, vehicle);
        results.tripsEnded++;
      }
    }

    // CASE 3: Have current trip and engine is ON -> Update trip (optional live tracking)
    if (currentTrip && engineIsOn) {
      // Could update live metrics here if needed
      // For now, we just wait for trip to end
    }

    return results;
  }

  /**
   * Start a new trip
   */
  async startTrip(vehicle, startTelemetry) {
    const trip = await sql`
      INSERT INTO eld_trips (
        eld_vehicle_id,
        start_time,
        start_lat,
        start_lng,
        start_odometer,
        start_fuel_percent,
        status
      ) VALUES (
        ${vehicle.id},
        ${startTelemetry.recorded_at},
        ${startTelemetry.latitude},
        ${startTelemetry.longitude},
        ${startTelemetry.odometer_miles},
        ${startTelemetry.fuel_percent},
        'in_progress'
      )
      RETURNING id
    `;

    console.log(`Started trip ${trip[0].id} for vehicle ${vehicle.id} at ${startTelemetry.recorded_at}`);

    // Try to match to a pending load_analysis
    await this.tryMatchToLoadAnalysis(trip[0].id, vehicle, startTelemetry);

    return trip[0];
  }

  /**
   * End an in-progress trip
   */
  async endTrip(trip, endTelemetry, vehicle) {
    // Calculate trip metrics
    const totalMiles = endTelemetry.odometer_miles && trip.start_odometer
      ? endTelemetry.odometer_miles - trip.start_odometer
      : await this.calculateDistanceFromTelemetry(vehicle.id, trip.start_time, endTelemetry.recorded_at);

    const totalHours = (new Date(endTelemetry.recorded_at) - new Date(trip.start_time)) / (1000 * 60 * 60);

    // Calculate fuel used from fuel percent change and estimated tank capacity
    let calculatedFuelGallons = null;
    let calculatedMpg = null;

    if (trip.start_fuel_percent && endTelemetry.fuel_percent) {
      const fuelPercentUsed = trip.start_fuel_percent - endTelemetry.fuel_percent;
      if (fuelPercentUsed > 0) {
        // Assume 150 gallon tank (common for Class 8)
        const tankCapacity = 150;
        calculatedFuelGallons = (fuelPercentUsed / 100) * tankCapacity;

        if (totalMiles > 0 && calculatedFuelGallons > 0) {
          calculatedMpg = totalMiles / calculatedFuelGallons;
        }
      }
    }

    // Get address for end location (could use reverse geocoding API)
    const endAddress = await this.reverseGeocode(endTelemetry.latitude, endTelemetry.longitude);

    // Update trip record
    await sql`
      UPDATE eld_trips
      SET
        end_time = ${endTelemetry.recorded_at},
        end_lat = ${endTelemetry.latitude},
        end_lng = ${endTelemetry.longitude},
        end_address = ${endAddress},
        end_odometer = ${endTelemetry.odometer_miles},
        end_fuel_percent = ${endTelemetry.fuel_percent},
        total_miles = ${totalMiles},
        total_hours = ${totalHours},
        calculated_fuel_gallons = ${calculatedFuelGallons},
        calculated_mpg = ${calculatedMpg},
        status = 'completed',
        updated_at = NOW()
      WHERE id = ${trip.id}
    `;

    console.log(`Ended trip ${trip.id}: ${totalMiles?.toFixed(1)} miles, ${totalHours?.toFixed(1)} hours, ${calculatedMpg?.toFixed(1)} MPG`);

    // Trigger auto-completion if trip meets criteria
    if (totalMiles >= this.minTripDistanceMiles && totalHours * 60 >= this.minTripDurationMinutes) {
      await this.triggerAutoCompletion(trip.id, vehicle);
    }

    return trip.id;
  }

  /**
   * Get duration (in minutes) that engine has been off
   */
  async getEngineOffDuration(vehicleId, currentTime) {
    const lastOnRecord = await sql`
      SELECT recorded_at
      FROM eld_telemetry_logs
      WHERE eld_vehicle_id = ${vehicleId}
      AND engine_state = 'on'
      AND recorded_at < ${currentTime}
      ORDER BY recorded_at DESC
      LIMIT 1
    `;

    if (lastOnRecord.length === 0) {
      return 999; // No "on" record found, assume long time
    }

    const diffMs = new Date(currentTime) - new Date(lastOnRecord[0].recorded_at);
    return diffMs / (1000 * 60); // Convert to minutes
  }

  /**
   * Get the last telemetry point where engine was ON
   */
  async getLastEngineOnPoint(vehicleId, afterTime) {
    const lastOnPoint = await sql`
      SELECT *
      FROM eld_telemetry_logs
      WHERE eld_vehicle_id = ${vehicleId}
      AND engine_state = 'on'
      AND recorded_at > ${afterTime}
      ORDER BY recorded_at DESC
      LIMIT 1
    `;

    return lastOnPoint[0] || null;
  }

  /**
   * Calculate distance from GPS points when odometer not available
   */
  async calculateDistanceFromTelemetry(vehicleId, startTime, endTime) {
    const points = await sql`
      SELECT latitude, longitude
      FROM eld_telemetry_logs
      WHERE eld_vehicle_id = ${vehicleId}
      AND recorded_at BETWEEN ${startTime} AND ${endTime}
      AND latitude IS NOT NULL
      ORDER BY recorded_at ASC
    `;

    if (points.length < 2) return 0;

    let totalDistance = 0;
    for (let i = 1; i < points.length; i++) {
      totalDistance += this.haversineDistance(
        points[i - 1].latitude, points[i - 1].longitude,
        points[i].latitude, points[i].longitude
      );
    }

    return totalDistance;
  }

  /**
   * Haversine formula for distance between two GPS points (in miles)
   */
  haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 3959; // Earth's radius in miles
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  toRad(deg) {
    return deg * (Math.PI / 180);
  }

  /**
   * Try to match a new trip to a pending load_analysis
   */
  async tryMatchToLoadAnalysis(tripId, vehicle, startTelemetry) {
    // Find load_analyses created in the last 24 hours for this user
    // that don't have a linked trip yet and match the start location
    const potentialMatches = await sql`
      SELECT la.*
      FROM load_analyses la
      JOIN eld_vehicles ev ON ev.truck_profile_id::text = la.truck_id::text
      WHERE ev.id = ${vehicle.id}
      AND la.created_at > NOW() - INTERVAL '24 hours'
      AND la.user_decision = 'ACCEPTED'
      AND NOT EXISTS (
        SELECT 1 FROM eld_trips et
        WHERE et.load_analysis_id = la.id
      )
      ORDER BY la.created_at DESC
    `;

    for (const analysis of potentialMatches) {
      // Check if trip start location is within 10 miles of analysis origin
      if (analysis.origin_lat && analysis.origin_lng && startTelemetry.latitude && startTelemetry.longitude) {
        const distance = this.haversineDistance(
          analysis.origin_lat, analysis.origin_lng,
          startTelemetry.latitude, startTelemetry.longitude
        );

        if (distance < 10) {
          // Link the trip to this load analysis
          await sql`
            UPDATE eld_trips
            SET load_analysis_id = ${analysis.id}
            WHERE id = ${tripId}
          `;

          console.log(`Matched trip ${tripId} to load_analysis ${analysis.id}`);
          return analysis.id;
        }
      }
    }

    return null;
  }

  /**
   * Trigger auto-completion for a completed trip
   * This will be expanded in Story 9.1
   */
  async triggerAutoCompletion(tripId, vehicle) {
    // For now, just mark that auto-completion should happen
    await sql`
      UPDATE eld_trips
      SET auto_completed = true
      WHERE id = ${tripId}
    `;

    console.log(`Trip ${tripId} marked for auto-completion`);

    // TODO: In Story 9.1, this will:
    // 1. Create a trip_completion record
    // 2. Match fuel transactions
    // 3. Trigger driver model retraining
    // 4. Send notification to user
  }

  /**
   * Simple reverse geocode (placeholder - would use API in production)
   */
  async reverseGeocode(lat, lng) {
    if (!lat || !lng) return null;

    // In production, use Google Maps, Mapbox, or similar API
    // For now, return coordinates as string
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }

  /**
   * Process historical telemetry to detect past trips
   * Useful for backfilling after initial connection
   */
  async detectHistoricalTrips(vehicleId, startDate, endDate) {
    const telemetry = await sql`
      SELECT *
      FROM eld_telemetry_logs
      WHERE eld_vehicle_id = ${vehicleId}
      AND recorded_at BETWEEN ${startDate} AND ${endDate}
      ORDER BY recorded_at ASC
    `;

    if (telemetry.length === 0) {
      return { tripsDetected: 0 };
    }

    let tripsDetected = 0;
    let currentTripStart = null;
    let lastEngineOnTime = null;

    for (let i = 0; i < telemetry.length; i++) {
      const point = telemetry[i];

      if (point.engine_state === 'on') {
        if (!currentTripStart) {
          currentTripStart = point;
        }
        lastEngineOnTime = point.recorded_at;
      } else if (point.engine_state === 'off' && currentTripStart) {
        // Check if engine has been off long enough
        const offDuration = (new Date(point.recorded_at) - new Date(lastEngineOnTime)) / (1000 * 60);

        if (offDuration >= this.engineOffThresholdMinutes) {
          // Create historical trip
          await this.createHistoricalTrip(vehicleId, currentTripStart, telemetry[i - 1] || point);
          tripsDetected++;
          currentTripStart = null;
        }
      }
    }

    return { tripsDetected };
  }

  /**
   * Create a historical trip from telemetry data
   */
  async createHistoricalTrip(vehicleId, startPoint, endPoint) {
    const totalMiles = endPoint.odometer_miles && startPoint.odometer_miles
      ? endPoint.odometer_miles - startPoint.odometer_miles
      : 0;

    const totalHours = (new Date(endPoint.recorded_at) - new Date(startPoint.recorded_at)) / (1000 * 60 * 60);

    let calculatedFuelGallons = null;
    if (startPoint.fuel_percent && endPoint.fuel_percent) {
      const fuelPercentUsed = startPoint.fuel_percent - endPoint.fuel_percent;
      if (fuelPercentUsed > 0) {
        calculatedFuelGallons = (fuelPercentUsed / 100) * 150;
      }
    }

    await sql`
      INSERT INTO eld_trips (
        eld_vehicle_id,
        start_time,
        end_time,
        start_lat,
        start_lng,
        end_lat,
        end_lng,
        start_odometer,
        end_odometer,
        start_fuel_percent,
        end_fuel_percent,
        total_miles,
        total_hours,
        calculated_fuel_gallons,
        status
      ) VALUES (
        ${vehicleId},
        ${startPoint.recorded_at},
        ${endPoint.recorded_at},
        ${startPoint.latitude},
        ${startPoint.longitude},
        ${endPoint.latitude},
        ${endPoint.longitude},
        ${startPoint.odometer_miles},
        ${endPoint.odometer_miles},
        ${startPoint.fuel_percent},
        ${endPoint.fuel_percent},
        ${totalMiles},
        ${totalHours},
        ${calculatedFuelGallons},
        'completed'
      )
      ON CONFLICT DO NOTHING
    `;
  }
}

export { TripDetectionService };
