/**
 * Fuel Card Sync Service
 * Story 8.5: Fuel Transaction Sync Service
 *
 * Handles periodic synchronization of fuel transactions from fuel card providers:
 * - WEX/EFS
 * - Comdata
 * - RTS Financial
 *
 * Fetches transactions, deduplicates, and stores in fuel_transactions table.
 */

import sql from "@/app/api/utils/sql";
import { decryptToken } from "./crypto-utils.server";

class FuelCardSyncService {
  constructor() {
    this.rateLimitDelay = 500; // 2 req/sec to be safe
  }

  /**
   * Sync all active fuel card connections
   */
  async syncAllConnections() {
    const connections = await sql`
      SELECT * FROM fuel_card_connections
      WHERE status = 'active'
    `;

    console.log(`Starting fuel card sync for ${connections.length} connections`);

    const results = {
      total: connections.length,
      success: 0,
      failed: 0,
      transactionsImported: 0,
      errors: []
    };

    for (const connection of connections) {
      try {
        const syncResult = await this.syncConnection(connection);
        results.success++;
        results.transactionsImported += syncResult.transactionsCreated;
      } catch (error) {
        console.error(`Sync failed for fuel card connection ${connection.id}:`, error);
        results.failed++;
        results.errors.push({
          connectionId: connection.id,
          error: error.message
        });

        // Update connection with error
        await sql`
          UPDATE fuel_card_connections
          SET
            sync_error = ${error.message},
            updated_at = NOW()
          WHERE id = ${connection.id}
        `;
      }

      await this.delay(this.rateLimitDelay);
    }

    console.log(`Fuel card sync complete: ${results.success}/${results.total} successful, ${results.transactionsImported} transactions imported`);
    return results;
  }

  /**
   * Sync a single fuel card connection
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
        'fuel_card',
        ${connection.id},
        'incremental',
        'running',
        ${JSON.stringify({ provider: connection.provider })}
      )
      RETURNING id
    `;
    const syncLogId = syncLog[0].id;

    try {
      // Get last sync time to fetch only new transactions
      const lastSyncTime = connection.last_sync_at
        ? new Date(connection.last_sync_at)
        : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default: last 30 days

      // Fetch transactions based on provider
      let transactions;
      switch (connection.provider) {
        case 'wex':
          transactions = await this.fetchWEXTransactions(connection, lastSyncTime);
          break;
        case 'comdata':
          transactions = await this.fetchComdataTransactions(connection, lastSyncTime);
          break;
        case 'rts':
          transactions = await this.fetchRTSTransactions(connection, lastSyncTime);
          break;
        default:
          throw new Error(`Unknown provider: ${connection.provider}`);
      }

      // Store transactions
      let transactionsCreated = 0;
      let transactionsSkipped = 0;

      for (const tx of transactions) {
        try {
          const result = await this.storeTransaction(connection.id, tx);
          if (result.created) {
            transactionsCreated++;
          } else {
            transactionsSkipped++;
          }
        } catch (txError) {
          console.error(`Failed to store transaction ${tx.transactionId}:`, txError);
        }
      }

      // Update connection sync status
      await sql`
        UPDATE fuel_card_connections
        SET
          last_sync_at = NOW(),
          sync_error = NULL,
          updated_at = NOW()
        WHERE id = ${connection.id}
      `;

      // Complete sync log
      const duration = Date.now() - startTime;
      await this.completeSyncLog(syncLogId, 'success', transactions.length, transactionsCreated, 0, { duration, skipped: transactionsSkipped });

      console.log(`Synced ${transactionsCreated} new transactions for fuel card connection ${connection.id}`);

      return { transactionsFetched: transactions.length, transactionsCreated, transactionsSkipped };

    } catch (error) {
      await this.completeSyncLog(syncLogId, 'error', 0, 0, 0, { error: error.message });
      throw error;
    }
  }

  /**
   * Fetch transactions from WEX/EFS API
   * In production, this would call the actual WEX API
   */
  async fetchWEXTransactions(connection, sinceDate) {
    const apiKey = decryptToken(connection.api_key_encrypted);
    if (!apiKey) {
      throw new Error('Failed to decrypt API key');
    }

    // TODO: Implement actual WEX API call
    // For now, return empty array - in production:
    // const response = await fetch('https://api.wexinc.com/v1/transactions', {
    //   headers: { 'Authorization': `Bearer ${apiKey}` },
    //   ...
    // });

    console.log(`WEX API: Would fetch transactions since ${sinceDate.toISOString()}`);

    // Simulated empty response - real implementation would parse API response
    return [];
  }

  /**
   * Fetch transactions from Comdata API
   */
  async fetchComdataTransactions(connection, sinceDate) {
    const apiKey = decryptToken(connection.api_key_encrypted);
    if (!apiKey) {
      throw new Error('Failed to decrypt API key');
    }

    // TODO: Implement actual Comdata API call
    console.log(`Comdata API: Would fetch transactions since ${sinceDate.toISOString()}`);

    return [];
  }

  /**
   * Fetch transactions from RTS Financial API
   */
  async fetchRTSTransactions(connection, sinceDate) {
    const apiKey = decryptToken(connection.api_key_encrypted);
    if (!apiKey) {
      throw new Error('Failed to decrypt API key');
    }

    // TODO: Implement actual RTS API call
    console.log(`RTS API: Would fetch transactions since ${sinceDate.toISOString()}`);

    return [];
  }

  /**
   * Store a transaction in the database
   * Returns { created: true/false } indicating if new or duplicate
   */
  async storeTransaction(connectionId, tx) {
    // Normalize transaction data
    const normalizedTx = this.normalizeTransaction(tx);

    // Insert with ON CONFLICT to handle duplicates
    const result = await sql`
      INSERT INTO fuel_transactions (
        fuel_card_connection_id,
        provider_transaction_id,
        transaction_time,
        posted_time,
        merchant_name,
        merchant_address,
        merchant_city,
        merchant_state,
        merchant_zip,
        location_lat,
        location_lng,
        fuel_type,
        gallons,
        price_per_gallon,
        total_amount,
        odometer_reading,
        card_last_four,
        driver_id,
        match_status,
        raw_data
      ) VALUES (
        ${connectionId},
        ${normalizedTx.transactionId},
        ${normalizedTx.transactionTime},
        ${normalizedTx.postedTime},
        ${normalizedTx.merchantName},
        ${normalizedTx.merchantAddress},
        ${normalizedTx.merchantCity},
        ${normalizedTx.merchantState},
        ${normalizedTx.merchantZip},
        ${normalizedTx.locationLat},
        ${normalizedTx.locationLng},
        ${normalizedTx.fuelType},
        ${normalizedTx.gallons},
        ${normalizedTx.pricePerGallon},
        ${normalizedTx.totalAmount},
        ${normalizedTx.odometerReading},
        ${normalizedTx.cardLastFour},
        ${normalizedTx.driverId},
        'unmatched',
        ${JSON.stringify(tx)}
      )
      ON CONFLICT (fuel_card_connection_id, provider_transaction_id) DO NOTHING
      RETURNING id
    `;

    return { created: result.length > 0, id: result[0]?.id };
  }

  /**
   * Normalize transaction data from different providers to common format
   */
  normalizeTransaction(tx) {
    // Handle different provider formats
    return {
      transactionId: tx.transactionId || tx.id || tx.transaction_id,
      transactionTime: tx.transactionTime || tx.transaction_time || tx.date,
      postedTime: tx.postedTime || tx.posted_time || tx.post_date,
      merchantName: tx.merchantName || tx.merchant_name || tx.station_name || tx.location,
      merchantAddress: tx.merchantAddress || tx.merchant_address || tx.address,
      merchantCity: tx.merchantCity || tx.merchant_city || tx.city,
      merchantState: tx.merchantState || tx.merchant_state || tx.state,
      merchantZip: tx.merchantZip || tx.merchant_zip || tx.zip,
      locationLat: tx.locationLat || tx.latitude || tx.lat,
      locationLng: tx.locationLng || tx.longitude || tx.lng,
      fuelType: tx.fuelType || tx.fuel_type || tx.product || 'diesel',
      gallons: parseFloat(tx.gallons || tx.quantity || tx.units || 0),
      pricePerGallon: parseFloat(tx.pricePerGallon || tx.price_per_gallon || tx.unit_price || 0),
      totalAmount: parseFloat(tx.totalAmount || tx.total_amount || tx.amount || tx.total || 0),
      odometerReading: tx.odometerReading || tx.odometer || tx.odometer_reading,
      cardLastFour: tx.cardLastFour || tx.card_last_four || tx.card_number?.slice(-4),
      driverId: tx.driverId || tx.driver_id || tx.driver
    };
  }

  /**
   * Sync historical transactions (backfill)
   */
  async syncHistoricalTransactions(connectionId, startDate, endDate) {
    const connection = await sql`
      SELECT * FROM fuel_card_connections
      WHERE id = ${connectionId}::uuid
    `;

    if (connection.length === 0) {
      throw new Error('Connection not found');
    }

    // Create sync log
    const syncLog = await sql`
      INSERT INTO integration_sync_logs (
        connection_type,
        connection_id,
        sync_type,
        status,
        metadata
      ) VALUES (
        'fuel_card',
        ${connectionId}::uuid,
        'historical',
        'running',
        ${JSON.stringify({ startDate: startDate.toISOString(), endDate: endDate.toISOString() })}
      )
      RETURNING id
    `;

    try {
      // Fetch historical transactions
      let transactions;
      switch (connection[0].provider) {
        case 'wex':
          transactions = await this.fetchWEXTransactions(connection[0], startDate, endDate);
          break;
        case 'comdata':
          transactions = await this.fetchComdataTransactions(connection[0], startDate, endDate);
          break;
        case 'rts':
          transactions = await this.fetchRTSTransactions(connection[0], startDate, endDate);
          break;
        default:
          throw new Error(`Unknown provider: ${connection[0].provider}`);
      }

      let transactionsCreated = 0;
      for (const tx of transactions) {
        const result = await this.storeTransaction(connectionId, tx);
        if (result.created) transactionsCreated++;
      }

      await this.completeSyncLog(syncLog[0].id, 'success', transactions.length, transactionsCreated, 0);

      return { transactionsFetched: transactions.length, transactionsCreated };

    } catch (error) {
      await this.completeSyncLog(syncLog[0].id, 'error', 0, 0, 0, { error: error.message });
      throw error;
    }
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

export { FuelCardSyncService };
