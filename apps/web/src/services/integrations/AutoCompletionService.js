/**
 * Auto Completion Service
 * Stories 9.1-9.3: Auto Trip Completion
 *
 * Automatically completes trips from ELD data:
 * - Creates trip_completion records from ELD trip data
 * - Merges fuel card transactions
 * - Triggers driver model retraining
 * - Sends notifications to users
 *
 * This is the "Zero-Entry Trip Tracking" feature - the core value prop.
 */

import sql from "@/app/api/utils/sql";
import { TransactionMatcherService } from "./TransactionMatcherService";

class AutoCompletionService {
  constructor() {
    this.transactionMatcher = new TransactionMatcherService();
  }

  /**
   * Process all trips marked for auto-completion
   */
  async processAllPendingCompletions() {
    // Find completed ELD trips that need auto-completion
    const pendingTrips = await sql`
      SELECT
        et.*,
        ev.truck_profile_id,
        ec.user_id,
        tp.nickname as truck_nickname
      FROM eld_trips et
      JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      LEFT JOIN truck_profiles tp ON ev.truck_profile_id = tp.id
      WHERE et.status = 'completed'
      AND et.auto_completed = true
      AND et.trip_completion_id IS NULL
      AND et.total_miles >= 1
      ORDER BY et.end_time DESC
      LIMIT 50
    `;

    console.log(`Processing ${pendingTrips.length} trips for auto-completion`);

    const results = {
      processed: pendingTrips.length,
      completed: 0,
      skipped: 0,
      errors: []
    };

    for (const trip of pendingTrips) {
      try {
        const completionResult = await this.autoCompleteTrip(trip);
        if (completionResult.success) {
          results.completed++;
        } else {
          results.skipped++;
        }
      } catch (error) {
        console.error(`Auto-completion failed for trip ${trip.id}:`, error);
        results.errors.push({
          tripId: trip.id,
          error: error.message
        });
      }
    }

    console.log(`Auto-completion complete: ${results.completed} completed, ${results.skipped} skipped`);
    return results;
  }

  /**
   * Auto-complete a single ELD trip
   */
  async autoCompleteTrip(eldTrip) {
    // Skip if already has a completion
    if (eldTrip.trip_completion_id) {
      return { success: false, reason: 'Already completed' };
    }

    // Get matched fuel transactions for this trip
    const fuelTransactions = await sql`
      SELECT * FROM fuel_transactions
      WHERE eld_trip_id = ${eldTrip.id}
      AND match_status IN ('auto_matched', 'manual_matched')
      ORDER BY transaction_time ASC
    `;

    // Calculate actual fuel cost from transactions
    let actualFuelCost = 0;
    let actualFuelGallons = 0;
    let avgPricePerGallon = null;

    if (fuelTransactions.length > 0) {
      actualFuelCost = fuelTransactions.reduce((sum, tx) => sum + parseFloat(tx.total_amount), 0);
      actualFuelGallons = fuelTransactions.reduce((sum, tx) => sum + parseFloat(tx.gallons), 0);
      avgPricePerGallon = actualFuelCost / actualFuelGallons;
    } else if (eldTrip.calculated_fuel_gallons) {
      // Use ELD-calculated fuel if no transactions
      actualFuelGallons = parseFloat(eldTrip.calculated_fuel_gallons);
      // Estimate cost using user's fuel price or default
      const userFuelPrice = await this.getUserFuelPrice(eldTrip.user_id);
      actualFuelCost = actualFuelGallons * userFuelPrice;
      avgPricePerGallon = userFuelPrice;
    }

    // Get prediction data if trip was linked to a load_analysis
    let predictedProfit = null;
    let actualRevenue = null;
    let rateOffered = null;

    if (eldTrip.load_analysis_id) {
      const analysis = await sql`
        SELECT predicted_profit, rate_offered
        FROM load_analyses
        WHERE id = ${eldTrip.load_analysis_id}
      `;
      if (analysis.length > 0) {
        predictedProfit = parseFloat(analysis[0].predicted_profit);
        rateOffered = parseFloat(analysis[0].rate_offered);
        actualRevenue = rateOffered; // Assuming they took the load at offered rate
      }
    }

    // Calculate actual profit
    const actualProfit = actualRevenue
      ? actualRevenue - actualFuelCost
      : null;

    // Calculate variance from prediction
    const fuelVariancePct = predictedProfit && actualProfit
      ? ((actualProfit - predictedProfit) / predictedProfit) * 100
      : null;
    const profitVariance = predictedProfit && actualProfit
      ? actualProfit - predictedProfit
      : null;

    // Create trip_completion record
    const completion = await sql`
      INSERT INTO trip_completions (
        load_analysis_id,
        user_id,
        eld_trip_id,
        actual_fuel_gallons,
        actual_fuel_cost,
        actual_fuel_price_per_gallon,
        actual_revenue,
        actual_time_hours,
        actual_profit,
        fuel_variance_pct,
        profit_variance,
        fuel_transactions,
        data_quality_score,
        data_source,
        conditions
      ) VALUES (
        ${eldTrip.load_analysis_id},
        ${eldTrip.user_id},
        ${eldTrip.id},
        ${actualFuelGallons || null},
        ${actualFuelCost || null},
        ${avgPricePerGallon || null},
        ${actualRevenue},
        ${eldTrip.total_hours || null},
        ${actualProfit},
        ${fuelVariancePct},
        ${profitVariance},
        ${JSON.stringify(fuelTransactions.map(tx => ({
          id: tx.id,
          time: tx.transaction_time,
          merchant: tx.merchant_name,
          gallons: tx.gallons,
          amount: tx.total_amount
        })))},
        ${this.calculateDataQualityScore(eldTrip, fuelTransactions)},
        'eld_auto',
        ${JSON.stringify({
          eldProvider: 'samsara',
          fuelCardMatches: fuelTransactions.length,
          autoCompleted: true,
          completedAt: new Date().toISOString()
        })}
      )
      RETURNING id
    `;

    const completionId = completion[0].id;

    // Link completion back to ELD trip
    await sql`
      UPDATE eld_trips
      SET trip_completion_id = ${completionId}
      WHERE id = ${eldTrip.id}
    `;

    // Trigger driver model retraining (async, don't wait)
    this.triggerModelRetraining(eldTrip.user_id, completionId).catch(e => {
      console.error('Model retraining trigger failed:', e);
    });

    // Send notification to user (async, don't wait)
    this.sendCompletionNotification(eldTrip, completionId, actualProfit, predictedProfit).catch(e => {
      console.error('Notification send failed:', e);
    });

    console.log(`Auto-completed trip ${eldTrip.id} -> completion ${completionId}`);

    return {
      success: true,
      completionId,
      actualProfit,
      predictedProfit,
      variance: profitVariance
    };
  }

  /**
   * Calculate data quality score based on available data
   */
  calculateDataQualityScore(eldTrip, fuelTransactions) {
    let score = 0.5; // Base score for having ELD data

    // +0.2 for having fuel card transactions
    if (fuelTransactions.length > 0) {
      score += 0.2;
    }

    // +0.1 for having complete odometer data
    if (eldTrip.start_odometer && eldTrip.end_odometer) {
      score += 0.1;
    }

    // +0.1 for having fuel percent data
    if (eldTrip.start_fuel_percent && eldTrip.end_fuel_percent) {
      score += 0.1;
    }

    // +0.1 for being linked to a prediction
    if (eldTrip.load_analysis_id) {
      score += 0.1;
    }

    return Math.min(score, 1.0);
  }

  /**
   * Get user's configured fuel price or default
   */
  async getUserFuelPrice(userId) {
    const user = await sql`
      SELECT fuel_price_per_gallon FROM users
      WHERE auth_user_id = ${userId}
    `;

    if (user.length > 0 && user[0].fuel_price_per_gallon) {
      return parseFloat(user[0].fuel_price_per_gallon);
    }

    // Default to $4.00/gallon
    return 4.00;
  }

  /**
   * Trigger driver model retraining
   */
  async triggerModelRetraining(userId, completionId) {
    // Get the completion data
    const completion = await sql`
      SELECT * FROM trip_completions
      WHERE id = ${completionId}
    `;

    if (completion.length === 0) return;

    // Update or create driver model
    const existingModel = await sql`
      SELECT * FROM driver_models
      WHERE user_id = ${userId}
    `;

    if (existingModel.length > 0) {
      // Increment trip count and update accuracy
      await sql`
        UPDATE driver_models
        SET
          trips_completed = trips_completed + 1,
          last_trained_at = NOW(),
          updated_at = NOW()
        WHERE user_id = ${userId}
      `;
    } else {
      // Create new model
      await sql`
        INSERT INTO driver_models (user_id, trips_completed, last_trained_at)
        VALUES (${userId}, 1, NOW())
      `;
    }

    console.log(`Triggered model retraining for user ${userId} after completion ${completionId}`);

    // In a full implementation, this would:
    // 1. Queue a background job for full model retraining
    // 2. Update efficiency_factor based on actual vs predicted fuel
    // 3. Recalculate coefficients using PersonalizationEngine
  }

  /**
   * Send notification to user about completed trip
   */
  async sendCompletionNotification(eldTrip, completionId, actualProfit, predictedProfit) {
    // Get user's notification preferences
    const user = await sql`
      SELECT expo_push_token, notification_prefs
      FROM users
      WHERE auth_user_id = ${eldTrip.user_id}
    `;

    if (user.length === 0 || !user[0].expo_push_token) {
      console.log('User has no push token, skipping notification');
      return;
    }

    const prefs = user[0].notification_prefs || { enabled: true };
    if (!prefs.enabled) {
      console.log('User has notifications disabled');
      return;
    }

    // Build notification message
    let title = 'Trip Completed';
    let body;

    if (actualProfit !== null) {
      const profitFormatted = actualProfit.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      });

      title = `Trip Completed: ${profitFormatted} profit`;

      if (predictedProfit !== null) {
        const diff = actualProfit - predictedProfit;
        const diffFormatted = Math.abs(diff).toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        });

        if (diff > 0) {
          body = `You beat the prediction by ${diffFormatted}!`;
        } else if (diff < 0) {
          body = `${diffFormatted} under prediction. Tap to see details.`;
        } else {
          body = 'Right on target! Tap to see details.';
        }
      } else {
        body = 'Tap to see trip details and breakdown.';
      }
    } else {
      body = `${eldTrip.total_miles?.toFixed(0) || '?'} miles completed. Tap to review.`;
    }

    // Send push notification via Expo
    try {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: user[0].expo_push_token,
          title,
          body,
          data: {
            type: 'trip_completion',
            completionId,
            tripId: eldTrip.id
          },
          sound: 'default'
        })
      });

      if (response.ok) {
        console.log(`Sent completion notification to user ${eldTrip.user_id}`);
      }
    } catch (error) {
      console.error('Push notification failed:', error);
    }
  }

  /**
   * Manually trigger auto-completion for a specific trip
   */
  async completeTrip(tripId, userId) {
    const trip = await sql`
      SELECT
        et.*,
        ev.truck_profile_id,
        ec.user_id,
        tp.nickname as truck_nickname
      FROM eld_trips et
      JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      LEFT JOIN truck_profiles tp ON ev.truck_profile_id = tp.id
      WHERE et.id = ${tripId}
      ${userId ? sql`AND ec.user_id = ${userId}` : sql``}
    `;

    if (trip.length === 0) {
      throw new Error('Trip not found');
    }

    // First, try to match any unmatched transactions
    await this.transactionMatcher.matchTransactionsForTrip(tripId);

    // Then complete the trip
    return await this.autoCompleteTrip(trip[0]);
  }
}

export { AutoCompletionService };
