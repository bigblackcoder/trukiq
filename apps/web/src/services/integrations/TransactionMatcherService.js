/**
 * Transaction Matcher Service
 * Story 8.7: Fuel Transaction to Trip Matching
 *
 * Automatically matches fuel transactions to ELD trips:
 * - Matches by time (transaction within trip duration)
 * - Matches by location (transaction near trip route)
 * - Calculates match confidence score
 * - Links transactions to trips for auto-completion
 */

import sql from "@/app/api/utils/sql";

class TransactionMatcherService {
  constructor() {
    // Configuration
    this.timeWindowMinutes = 30; // Transaction within 30 min of trip time
    this.locationRadiusMiles = 15; // Transaction within 15 miles of trip route
    this.minConfidenceThreshold = 0.5; // Minimum confidence to auto-match
  }

  /**
   * Match all unmatched transactions
   */
  async matchAllUnmatchedTransactions() {
    // Get all unmatched transactions
    const unmatchedTransactions = await sql`
      SELECT
        ft.*,
        fc.user_id
      FROM fuel_transactions ft
      JOIN fuel_card_connections fc ON ft.fuel_card_connection_id = fc.id
      WHERE ft.match_status = 'unmatched'
      AND fc.status = 'active'
      ORDER BY ft.transaction_time DESC
      LIMIT 500
    `;

    console.log(`Processing ${unmatchedTransactions.length} unmatched transactions`);

    const results = {
      processed: unmatchedTransactions.length,
      matched: 0,
      unmatched: 0,
      errors: []
    };

    for (const transaction of unmatchedTransactions) {
      try {
        const matchResult = await this.matchTransaction(transaction);
        if (matchResult.matched) {
          results.matched++;
        } else {
          results.unmatched++;
        }
      } catch (error) {
        console.error(`Failed to match transaction ${transaction.id}:`, error);
        results.errors.push({
          transactionId: transaction.id,
          error: error.message
        });
      }
    }

    console.log(`Transaction matching complete: ${results.matched} matched, ${results.unmatched} unmatched`);
    return results;
  }

  /**
   * Match a single transaction to a trip
   */
  async matchTransaction(transaction) {
    // Find potential matching trips
    const potentialTrips = await this.findPotentialTrips(transaction);

    if (potentialTrips.length === 0) {
      return { matched: false, reason: 'No potential trips found' };
    }

    // Calculate match confidence for each trip
    const scoredTrips = potentialTrips.map(trip => ({
      trip,
      confidence: this.calculateMatchConfidence(transaction, trip)
    }));

    // Sort by confidence
    scoredTrips.sort((a, b) => b.confidence - a.confidence);

    const bestMatch = scoredTrips[0];

    if (bestMatch.confidence >= this.minConfidenceThreshold) {
      // Auto-match
      await sql`
        UPDATE fuel_transactions
        SET
          eld_trip_id = ${bestMatch.trip.id},
          match_status = 'auto_matched',
          matched_at = NOW(),
          match_confidence = ${bestMatch.confidence}
        WHERE id = ${transaction.id}
      `;

      console.log(`Matched transaction ${transaction.id} to trip ${bestMatch.trip.id} (confidence: ${bestMatch.confidence.toFixed(2)})`);

      return {
        matched: true,
        tripId: bestMatch.trip.id,
        confidence: bestMatch.confidence
      };
    }

    return {
      matched: false,
      reason: 'No match with sufficient confidence',
      bestConfidence: bestMatch.confidence
    };
  }

  /**
   * Find potential trips that could match a transaction
   */
  async findPotentialTrips(transaction) {
    const txTime = new Date(transaction.transaction_time);
    const timeWindowMs = this.timeWindowMinutes * 60 * 1000;

    // Look for trips where:
    // 1. Same user (via connection -> user mapping)
    // 2. Transaction time is within trip duration (+/- time window)
    // 3. Trip is completed or in progress
    const trips = await sql`
      SELECT
        et.*,
        ev.truck_profile_id,
        ec.user_id
      FROM eld_trips et
      JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      WHERE ec.user_id = ${transaction.user_id}
      AND et.status IN ('completed', 'in_progress')
      AND et.start_time <= ${new Date(txTime.getTime() + timeWindowMs)}
      AND (
        et.end_time IS NULL
        OR et.end_time >= ${new Date(txTime.getTime() - timeWindowMs)}
      )
      ORDER BY et.start_time DESC
      LIMIT 10
    `;

    return trips;
  }

  /**
   * Calculate match confidence score (0-1)
   */
  calculateMatchConfidence(transaction, trip) {
    let score = 0;
    let factors = 0;

    // Factor 1: Time alignment (0-0.4)
    const timeScore = this.calculateTimeScore(transaction, trip);
    score += timeScore * 0.4;
    factors++;

    // Factor 2: Location proximity (0-0.4)
    const locationScore = this.calculateLocationScore(transaction, trip);
    score += locationScore * 0.4;
    factors++;

    // Factor 3: Truck/vehicle match (0-0.2)
    const vehicleScore = this.calculateVehicleScore(transaction, trip);
    score += vehicleScore * 0.2;
    factors++;

    return score;
  }

  /**
   * Calculate time alignment score
   */
  calculateTimeScore(transaction, trip) {
    const txTime = new Date(transaction.transaction_time).getTime();
    const tripStart = new Date(trip.start_time).getTime();
    const tripEnd = trip.end_time
      ? new Date(trip.end_time).getTime()
      : Date.now();

    // Perfect match if transaction is during trip
    if (txTime >= tripStart && txTime <= tripEnd) {
      return 1.0;
    }

    // Calculate how far outside the trip window
    const beforeTrip = tripStart - txTime;
    const afterTrip = txTime - tripEnd;
    const outsideMs = Math.max(0, beforeTrip, afterTrip);
    const outsideMinutes = outsideMs / (60 * 1000);

    // Decay score based on how far outside
    if (outsideMinutes <= 15) return 0.8;
    if (outsideMinutes <= 30) return 0.5;
    if (outsideMinutes <= 60) return 0.2;
    return 0;
  }

  /**
   * Calculate location proximity score
   */
  calculateLocationScore(transaction, trip) {
    // If transaction doesn't have location, assume moderate match
    if (!transaction.location_lat || !transaction.location_lng) {
      return 0.5;
    }

    // Check distance to trip start
    const distanceToStart = this.haversineDistance(
      parseFloat(transaction.location_lat),
      parseFloat(transaction.location_lng),
      parseFloat(trip.start_lat),
      parseFloat(trip.start_lng)
    );

    // Check distance to trip end (if completed)
    let distanceToEnd = Infinity;
    if (trip.end_lat && trip.end_lng) {
      distanceToEnd = this.haversineDistance(
        parseFloat(transaction.location_lat),
        parseFloat(transaction.location_lng),
        parseFloat(trip.end_lat),
        parseFloat(trip.end_lng)
      );
    }

    // Use closest point
    const minDistance = Math.min(distanceToStart, distanceToEnd);

    // Score based on distance
    if (minDistance <= 5) return 1.0;
    if (minDistance <= 10) return 0.8;
    if (minDistance <= 15) return 0.6;
    if (minDistance <= 25) return 0.4;
    if (minDistance <= 50) return 0.2;
    return 0;
  }

  /**
   * Calculate vehicle match score
   */
  calculateVehicleScore(transaction, trip) {
    // If transaction has a truck_profile_id, check if it matches
    if (transaction.truck_profile_id && trip.truck_profile_id) {
      if (transaction.truck_profile_id === trip.truck_profile_id) {
        return 1.0;
      }
      return 0;
    }

    // If no vehicle info on transaction, moderate match
    return 0.5;
  }

  /**
   * Haversine formula for distance between two GPS points (in miles)
   */
  haversineDistance(lat1, lon1, lat2, lon2) {
    if (!lat1 || !lon1 || !lat2 || !lon2) return Infinity;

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
   * Re-match transactions for a specific trip
   * Useful when a trip is updated or completed
   */
  async matchTransactionsForTrip(tripId) {
    const trip = await sql`
      SELECT et.*, ec.user_id
      FROM eld_trips et
      JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      WHERE et.id = ${tripId}
    `;

    if (trip.length === 0) {
      throw new Error('Trip not found');
    }

    const tripData = trip[0];
    const timeWindowMs = this.timeWindowMinutes * 60 * 1000;

    // Find unmatched transactions in the time window
    const transactions = await sql`
      SELECT ft.*, fc.user_id
      FROM fuel_transactions ft
      JOIN fuel_card_connections fc ON ft.fuel_card_connection_id = fc.id
      WHERE fc.user_id = ${tripData.user_id}
      AND ft.match_status = 'unmatched'
      AND ft.transaction_time >= ${new Date(new Date(tripData.start_time).getTime() - timeWindowMs)}
      AND ft.transaction_time <= ${new Date((tripData.end_time ? new Date(tripData.end_time) : new Date()).getTime() + timeWindowMs)}
    `;

    let matched = 0;
    for (const tx of transactions) {
      const confidence = this.calculateMatchConfidence(tx, tripData);
      if (confidence >= this.minConfidenceThreshold) {
        await sql`
          UPDATE fuel_transactions
          SET
            eld_trip_id = ${tripId},
            match_status = 'auto_matched',
            matched_at = NOW(),
            match_confidence = ${confidence}
          WHERE id = ${tx.id}
        `;
        matched++;
      }
    }

    return { transactionsChecked: transactions.length, matched };
  }

  /**
   * Get match suggestions for manual matching
   * Returns potential matches with confidence scores
   */
  async getMatchSuggestions(transactionId) {
    const transaction = await sql`
      SELECT ft.*, fc.user_id
      FROM fuel_transactions ft
      JOIN fuel_card_connections fc ON ft.fuel_card_connection_id = fc.id
      WHERE ft.id = ${transactionId}
    `;

    if (transaction.length === 0) {
      throw new Error('Transaction not found');
    }

    const potentialTrips = await this.findPotentialTrips(transaction[0]);

    return potentialTrips.map(trip => ({
      tripId: trip.id,
      startTime: trip.start_time,
      endTime: trip.end_time,
      startAddress: trip.start_address,
      endAddress: trip.end_address,
      totalMiles: trip.total_miles,
      confidence: this.calculateMatchConfidence(transaction[0], trip)
    })).sort((a, b) => b.confidence - a.confidence);
  }
}

export { TransactionMatcherService };
