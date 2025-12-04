import sql from "@/app/api/utils/sql";

/**
 * Phase 2: ELD & Fuel Card Integration - Database Migration
 * Story 7.1 & 8.1: Database Schema Setup
 *
 * Creates all tables required for ELD and Fuel Card integrations:
 * - eld_connections: OAuth connections to ELD providers (Samsara, Motive)
 * - eld_vehicles: Vehicles synced from ELD providers
 * - eld_telemetry_logs: GPS, fuel, engine data from ELD
 * - eld_trips: Auto-detected trips from telemetry
 * - fuel_card_connections: Connections to fuel card providers (WEX, Comdata)
 * - fuel_transactions: Fuel purchases from linked cards
 * - integration_sync_logs: Debugging sync operations
 *
 * Also extends trip_completions with ELD/fuel card fields.
 */

export async function POST(request) {
  try {
    // Import auth dynamically to avoid compilation issues
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const results = {
      tables_created: [],
      indexes_created: [],
      columns_added: [],
      errors: []
    };

    // ========================================
    // ELD CONNECTIONS (OAuth tokens)
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS eld_connections (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id TEXT NOT NULL,

          -- Provider info
          provider VARCHAR(50) NOT NULL,
          provider_org_id VARCHAR(100),
          provider_org_name VARCHAR(200),

          -- OAuth tokens (encrypted at application level)
          access_token TEXT NOT NULL,
          refresh_token TEXT,
          token_expires_at TIMESTAMPTZ,
          token_scope TEXT,

          -- Connection status
          status VARCHAR(20) DEFAULT 'active',
          last_sync_at TIMESTAMPTZ,
          sync_error TEXT,

          -- Metadata
          connected_at TIMESTAMPTZ DEFAULT NOW(),
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW(),

          UNIQUE(user_id, provider),
          CONSTRAINT valid_status CHECK (status IN ('active', 'error', 'disconnected', 'expired'))
        )
      `;
      results.tables_created.push('eld_connections');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`eld_connections: ${e.message}`);
      } else {
        results.tables_created.push('eld_connections (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_eld_connections_user ON eld_connections(user_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_eld_connections_status ON eld_connections(status)`;
      results.indexes_created.push('idx_eld_connections_user', 'idx_eld_connections_status');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`eld_connections indexes: ${e.message}`);
      }
    }

    // ========================================
    // ELD VEHICLES (synced from provider)
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS eld_vehicles (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          eld_connection_id UUID REFERENCES eld_connections(id) ON DELETE CASCADE,

          -- Provider vehicle data
          provider_vehicle_id VARCHAR(100) NOT NULL,
          vin VARCHAR(17),
          name VARCHAR(100),
          make VARCHAR(50),
          model VARCHAR(50),
          year INTEGER,
          license_plate VARCHAR(20),

          -- Link to TrukIQ truck profile
          truck_profile_id UUID,

          -- Sync status
          is_mapped BOOLEAN DEFAULT FALSE,
          last_synced_at TIMESTAMPTZ,

          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW(),

          UNIQUE(eld_connection_id, provider_vehicle_id)
        )
      `;
      results.tables_created.push('eld_vehicles');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`eld_vehicles: ${e.message}`);
      } else {
        results.tables_created.push('eld_vehicles (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_eld_vehicles_connection ON eld_vehicles(eld_connection_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_eld_vehicles_truck ON eld_vehicles(truck_profile_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_eld_vehicles_vin ON eld_vehicles(vin)`;
      results.indexes_created.push('idx_eld_vehicles_connection', 'idx_eld_vehicles_truck', 'idx_eld_vehicles_vin');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`eld_vehicles indexes: ${e.message}`);
      }
    }

    // ========================================
    // ELD TELEMETRY LOGS (high-frequency data)
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS eld_telemetry_logs (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          eld_vehicle_id UUID REFERENCES eld_vehicles(id) ON DELETE CASCADE,

          -- Timestamp
          recorded_at TIMESTAMPTZ NOT NULL,

          -- Location
          latitude DECIMAL(10, 7),
          longitude DECIMAL(10, 7),

          -- Speed & distance
          speed_mph DECIMAL(5, 1),
          odometer_miles DECIMAL(10, 1),

          -- Fuel
          fuel_percent DECIMAL(5, 2),
          fuel_consumed_gallons DECIMAL(8, 3),

          -- Engine
          engine_rpm INTEGER,
          engine_hours DECIMAL(10, 2),
          engine_state VARCHAR(20),

          -- Raw data from provider (for debugging)
          raw_data JSONB,

          created_at TIMESTAMPTZ DEFAULT NOW(),

          CONSTRAINT valid_engine_state CHECK (engine_state IN ('on', 'off', 'idle', 'unknown'))
        )
      `;
      results.tables_created.push('eld_telemetry_logs');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`eld_telemetry_logs: ${e.message}`);
      } else {
        results.tables_created.push('eld_telemetry_logs (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_eld_telemetry_vehicle_time ON eld_telemetry_logs(eld_vehicle_id, recorded_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_eld_telemetry_time ON eld_telemetry_logs(recorded_at DESC)`;
      results.indexes_created.push('idx_eld_telemetry_vehicle_time', 'idx_eld_telemetry_time');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`eld_telemetry_logs indexes: ${e.message}`);
      }
    }

    // ========================================
    // ELD TRIPS (auto-detected from telemetry)
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS eld_trips (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          eld_vehicle_id UUID REFERENCES eld_vehicles(id) ON DELETE CASCADE,

          -- Link to TrukIQ records
          load_analysis_id UUID,
          trip_completion_id UUID,

          -- Trip timing
          start_time TIMESTAMPTZ NOT NULL,
          end_time TIMESTAMPTZ,

          -- Start location
          start_lat DECIMAL(10, 7),
          start_lng DECIMAL(10, 7),
          start_address TEXT,
          start_odometer DECIMAL(10, 1),
          start_fuel_percent DECIMAL(5, 2),

          -- End location (filled when trip ends)
          end_lat DECIMAL(10, 7),
          end_lng DECIMAL(10, 7),
          end_address TEXT,
          end_odometer DECIMAL(10, 1),
          end_fuel_percent DECIMAL(5, 2),

          -- Calculated metrics
          total_miles DECIMAL(10, 1),
          total_hours DECIMAL(6, 2),
          calculated_fuel_gallons DECIMAL(10, 2),
          calculated_mpg DECIMAL(5, 2),

          -- Status
          status VARCHAR(20) DEFAULT 'in_progress',
          auto_completed BOOLEAN DEFAULT FALSE,

          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW(),

          CONSTRAINT valid_trip_status CHECK (status IN ('in_progress', 'completed', 'cancelled', 'error'))
        )
      `;
      results.tables_created.push('eld_trips');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`eld_trips: ${e.message}`);
      } else {
        results.tables_created.push('eld_trips (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_eld_trips_vehicle ON eld_trips(eld_vehicle_id, start_time DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_eld_trips_status ON eld_trips(status)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_eld_trips_load ON eld_trips(load_analysis_id)`;
      results.indexes_created.push('idx_eld_trips_vehicle', 'idx_eld_trips_status', 'idx_eld_trips_load');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`eld_trips indexes: ${e.message}`);
      }
    }

    // ========================================
    // FUEL CARD CONNECTIONS
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS fuel_card_connections (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id TEXT NOT NULL,

          -- Provider info
          provider VARCHAR(50) NOT NULL,
          account_id VARCHAR(100),
          account_name VARCHAR(200),

          -- Authentication (encrypted at application level)
          api_key_encrypted TEXT,
          api_secret_encrypted TEXT,

          -- Connection status
          status VARCHAR(20) DEFAULT 'active',
          last_sync_at TIMESTAMPTZ,
          sync_error TEXT,

          -- Metadata
          cards_linked INTEGER DEFAULT 0,
          connected_at TIMESTAMPTZ DEFAULT NOW(),
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW(),

          UNIQUE(user_id, provider),
          CONSTRAINT valid_fc_status CHECK (status IN ('active', 'error', 'disconnected', 'pending'))
        )
      `;
      results.tables_created.push('fuel_card_connections');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`fuel_card_connections: ${e.message}`);
      } else {
        results.tables_created.push('fuel_card_connections (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_fuel_card_connections_user ON fuel_card_connections(user_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_fuel_card_connections_status ON fuel_card_connections(status)`;
      results.indexes_created.push('idx_fuel_card_connections_user', 'idx_fuel_card_connections_status');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`fuel_card_connections indexes: ${e.message}`);
      }
    }

    // ========================================
    // FUEL TRANSACTIONS
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS fuel_transactions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          fuel_card_connection_id UUID REFERENCES fuel_card_connections(id) ON DELETE CASCADE,

          -- Provider transaction ID (for deduplication)
          provider_transaction_id VARCHAR(100) NOT NULL,

          -- Link to trip (matched automatically or manually)
          eld_trip_id UUID REFERENCES eld_trips(id),
          truck_profile_id UUID,

          -- Transaction details
          transaction_time TIMESTAMPTZ NOT NULL,
          posted_time TIMESTAMPTZ,

          -- Location
          merchant_name VARCHAR(200),
          merchant_address TEXT,
          merchant_city VARCHAR(100),
          merchant_state VARCHAR(2),
          merchant_zip VARCHAR(10),
          location_lat DECIMAL(10, 7),
          location_lng DECIMAL(10, 7),

          -- Fuel details
          fuel_type VARCHAR(50) DEFAULT 'diesel',
          gallons DECIMAL(10, 3) NOT NULL,
          price_per_gallon DECIMAL(6, 3) NOT NULL,
          total_amount DECIMAL(10, 2) NOT NULL,

          -- Vehicle info from card
          odometer_reading DECIMAL(10, 1),
          card_last_four VARCHAR(4),
          driver_id VARCHAR(50),

          -- Matching status
          match_status VARCHAR(20) DEFAULT 'unmatched',
          matched_at TIMESTAMPTZ,
          match_confidence DECIMAL(3, 2),

          -- Raw data
          raw_data JSONB,

          created_at TIMESTAMPTZ DEFAULT NOW(),

          UNIQUE(fuel_card_connection_id, provider_transaction_id),
          CONSTRAINT valid_match_status CHECK (match_status IN ('unmatched', 'auto_matched', 'manual_matched', 'ignored'))
        )
      `;
      results.tables_created.push('fuel_transactions');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`fuel_transactions: ${e.message}`);
      } else {
        results.tables_created.push('fuel_transactions (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_fuel_tx_connection ON fuel_transactions(fuel_card_connection_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_fuel_tx_time ON fuel_transactions(transaction_time DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_fuel_tx_trip ON fuel_transactions(eld_trip_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_fuel_tx_match ON fuel_transactions(match_status)`;
      results.indexes_created.push('idx_fuel_tx_connection', 'idx_fuel_tx_time', 'idx_fuel_tx_trip', 'idx_fuel_tx_match');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`fuel_transactions indexes: ${e.message}`);
      }
    }

    // ========================================
    // INTEGRATION SYNC LOGS (for debugging)
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS integration_sync_logs (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          -- Connection reference
          connection_type VARCHAR(20) NOT NULL,
          connection_id UUID NOT NULL,

          -- Sync details
          sync_type VARCHAR(50) NOT NULL,
          started_at TIMESTAMPTZ DEFAULT NOW(),
          completed_at TIMESTAMPTZ,

          -- Results
          records_fetched INTEGER DEFAULT 0,
          records_created INTEGER DEFAULT 0,
          records_updated INTEGER DEFAULT 0,
          records_skipped INTEGER DEFAULT 0,

          -- Status
          status VARCHAR(20) DEFAULT 'running',
          error_message TEXT,
          error_details JSONB,

          -- Metadata
          metadata JSONB,

          created_at TIMESTAMPTZ DEFAULT NOW(),

          CONSTRAINT valid_sync_conn_type CHECK (connection_type IN ('eld', 'fuel_card')),
          CONSTRAINT valid_sync_status CHECK (status IN ('running', 'success', 'error', 'cancelled'))
        )
      `;
      results.tables_created.push('integration_sync_logs');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`integration_sync_logs: ${e.message}`);
      } else {
        results.tables_created.push('integration_sync_logs (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_sync_logs_connection ON integration_sync_logs(connection_type, connection_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_sync_logs_time ON integration_sync_logs(started_at DESC)`;
      results.indexes_created.push('idx_sync_logs_connection', 'idx_sync_logs_time');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`integration_sync_logs indexes: ${e.message}`);
      }
    }

    // ========================================
    // EXTEND TRIP_COMPLETIONS FOR ELD/FUEL DATA
    // ========================================
    try {
      await sql`ALTER TABLE trip_completions ADD COLUMN IF NOT EXISTS eld_trip_id UUID`;
      results.columns_added.push('trip_completions.eld_trip_id');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`trip_completions.eld_trip_id: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE trip_completions ADD COLUMN IF NOT EXISTS data_source VARCHAR(20) DEFAULT 'manual'`;
      results.columns_added.push('trip_completions.data_source');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`trip_completions.data_source: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE trip_completions ADD COLUMN IF NOT EXISTS fuel_transactions JSONB`;
      results.columns_added.push('trip_completions.fuel_transactions');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`trip_completions.fuel_transactions: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE trip_completions ADD COLUMN IF NOT EXISTS actual_fuel_price_per_gallon DECIMAL(6,3)`;
      results.columns_added.push('trip_completions.actual_fuel_price_per_gallon');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`trip_completions.actual_fuel_price_per_gallon: ${e.message}`);
      }
    }

    // ========================================
    // EXTEND USERS FOR INTEGRATION PREFS
    // ========================================
    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS eld_provider_preference VARCHAR(50)`;
      results.columns_added.push('users.eld_provider_preference');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.eld_provider_preference: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS fuel_card_provider_preference VARCHAR(50)`;
      results.columns_added.push('users.fuel_card_provider_preference');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.fuel_card_provider_preference: ${e.message}`);
      }
    }

    // ========================================
    // SEED INTEGRATION FEATURE FLAGS
    // ========================================
    try {
      const flagsToSeed = [
        { name: 'eld_samsara_enabled', percentage: 100, desc: 'Enable Samsara ELD integration' },
        { name: 'eld_motive_enabled', percentage: 100, desc: 'Enable Motive ELD integration' },
        { name: 'fuel_card_wex_enabled', percentage: 100, desc: 'Enable WEX/EFS fuel card integration' },
        { name: 'fuel_card_comdata_enabled', percentage: 50, desc: 'Enable Comdata fuel card integration (beta)' },
        { name: 'auto_trip_completion_enabled', percentage: 100, desc: 'Enable automatic trip completion from ELD' }
      ];

      for (const flag of flagsToSeed) {
        try {
          await sql`
            INSERT INTO feature_flags (flag_name, enabled_percentage, metadata)
            VALUES (${flag.name}, ${flag.percentage}, ${JSON.stringify({ description: flag.desc, phase: 2 })})
            ON CONFLICT (flag_name) DO NOTHING
          `;
        } catch (e) {
          // Ignore conflicts
        }
      }
      results.tables_created.push(`feature_flags (seeded ${flagsToSeed.length} Phase 2 flags)`);
    } catch (e) {
      if (!e.message.includes('duplicate') && !e.message.includes('unique')) {
        results.errors.push(`feature_flags seed: ${e.message}`);
      }
    }

    // ========================================
    // VALIDATE MIGRATION SUCCESS
    // ========================================
    const requiredTables = [
      'eld_connections',
      'eld_vehicles',
      'eld_telemetry_logs',
      'eld_trips',
      'fuel_card_connections',
      'fuel_transactions',
      'integration_sync_logs'
    ];

    const criticalTablesCreated = requiredTables.every(table =>
      results.tables_created.some(t => t.includes(table))
    );

    const success = criticalTablesCreated;

    return Response.json({
      success,
      message: success
        ? "Phase 2 ELD & Fuel Card migration completed successfully"
        : "Phase 2 migration completed with some errors",
      results,
      migration_version: "2.0.0",
      phase: 2,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("Phase 2 Migration error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to run Phase 2 database migration",
        details: error.message
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint to check Phase 2 migration status
 */
export async function GET(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    // Check which Phase 2 tables exist
    const tables = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name IN (
        'eld_connections',
        'eld_vehicles',
        'eld_telemetry_logs',
        'eld_trips',
        'fuel_card_connections',
        'fuel_transactions',
        'integration_sync_logs'
      )
    `;

    const existingTables = tables.map(t => t.table_name);
    const requiredTables = [
      'eld_connections',
      'eld_vehicles',
      'eld_telemetry_logs',
      'eld_trips',
      'fuel_card_connections',
      'fuel_transactions',
      'integration_sync_logs'
    ];

    const missingTables = requiredTables.filter(t => !existingTables.includes(t));

    // Check trip_completions columns
    let tripCompletionColumns = [];
    try {
      const columns = await sql`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = 'trip_completions'
        AND column_name IN ('eld_trip_id', 'data_source', 'fuel_transactions', 'actual_fuel_price_per_gallon')
      `;
      tripCompletionColumns = columns.map(c => c.column_name);
    } catch (e) {
      // Table might not exist yet
    }

    // Check connection counts
    let connectionStats = { eld: 0, fuel_card: 0 };
    try {
      const eldCount = await sql`SELECT COUNT(*) as count FROM eld_connections WHERE status = 'active'`;
      const fuelCount = await sql`SELECT COUNT(*) as count FROM fuel_card_connections WHERE status = 'active'`;
      connectionStats = {
        eld: parseInt(eldCount[0]?.count || 0),
        fuel_card: parseInt(fuelCount[0]?.count || 0)
      };
    } catch (e) {
      // Tables might not exist yet
    }

    const migrationComplete = missingTables.length === 0;

    return Response.json({
      migration_complete: migrationComplete,
      existing_tables: existingTables,
      missing_tables: missingTables,
      trip_completion_columns: tripCompletionColumns,
      active_connections: connectionStats,
      migration_version: migrationComplete ? "2.0.0" : null,
      phase: 2
    });

  } catch (error) {
    console.error("Phase 2 migration status check error:", error);
    return Response.json(
      { error: "Failed to check Phase 2 migration status", details: error.message },
      { status: 500 }
    );
  }
}
