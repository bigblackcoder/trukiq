-- ============================================================
-- TrukIQ Phase 2 - ELD & Fuel Card Integration Migration
-- ============================================================
-- Run this migration to add ELD and fuel card integration tables
-- Prerequisites: Phase 1 tables must exist (users, truck_profiles, etc.)
--
-- To run:
--   psql $DATABASE_URL -f scripts/phase2-eld-fuelcard-migration.sql
-- ============================================================

BEGIN;

-- ============================================================
-- 1. ELD CONNECTIONS TABLE
-- Stores OAuth tokens for ELD provider connections (Samsara, Motive)
-- ============================================================
CREATE TABLE IF NOT EXISTS eld_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL, -- 'samsara', 'motive'
  access_token TEXT NOT NULL, -- AES-256 encrypted
  refresh_token TEXT, -- AES-256 encrypted
  token_expires_at TIMESTAMPTZ,
  organization_id VARCHAR(100), -- provider's org ID
  organization_name VARCHAR(200), -- display name
  status VARCHAR(20) DEFAULT 'active', -- active, error, disconnected
  sync_status VARCHAR(20) DEFAULT 'pending', -- pending, syncing, active, error
  sync_error TEXT,
  last_sync_at TIMESTAMPTZ,
  sync_cursor TEXT, -- for incremental sync pagination
  connected_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_eld_connections_user_id ON eld_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_eld_connections_status ON eld_connections(status);

-- ============================================================
-- 2. ELD VEHICLES TABLE
-- Synced vehicle list from ELD provider, mapped to TrukIQ trucks
-- ============================================================
CREATE TABLE IF NOT EXISTS eld_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  eld_connection_id UUID NOT NULL REFERENCES eld_connections(id) ON DELETE CASCADE,
  provider_vehicle_id VARCHAR(100) NOT NULL, -- ID in ELD system
  truck_profile_id UUID REFERENCES truck_profiles(id), -- linked TrukIQ truck (nullable)
  vin VARCHAR(17),
  name VARCHAR(100),
  make VARCHAR(50),
  model VARCHAR(50),
  year INTEGER,
  license_plate VARCHAR(20),
  fuel_tank_capacity_gallons DECIMAL(6, 2), -- for fuel calculations
  is_mapped BOOLEAN DEFAULT false, -- true when linked to truck_profile
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(eld_connection_id, provider_vehicle_id)
);

CREATE INDEX IF NOT EXISTS idx_eld_vehicles_connection ON eld_vehicles(eld_connection_id);
CREATE INDEX IF NOT EXISTS idx_eld_vehicles_truck ON eld_vehicles(truck_profile_id);

-- ============================================================
-- 3. ELD TELEMETRY LOGS TABLE
-- High-frequency telemetry data from ELD devices
-- ============================================================
CREATE TABLE IF NOT EXISTS eld_telemetry_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  eld_vehicle_id UUID NOT NULL REFERENCES eld_vehicles(id) ON DELETE CASCADE,
  timestamp TIMESTAMPTZ NOT NULL,
  latitude DECIMAL(10, 7),
  longitude DECIMAL(10, 7),
  speed_mph DECIMAL(5, 1),
  odometer_miles DECIMAL(12, 1),
  fuel_percent DECIMAL(5, 2),
  engine_rpm INTEGER,
  engine_hours DECIMAL(12, 2),
  engine_state VARCHAR(20), -- 'on', 'off', 'idle'
  heading_degrees INTEGER, -- 0-360
  address TEXT, -- reverse geocoded address
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Partitioning would be ideal for this table in production
CREATE INDEX IF NOT EXISTS idx_eld_telemetry_vehicle_time ON eld_telemetry_logs(eld_vehicle_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_eld_telemetry_timestamp ON eld_telemetry_logs(timestamp DESC);

-- ============================================================
-- 4. ELD TRIPS TABLE
-- Auto-detected trips from ELD telemetry (engine on/off events)
-- ============================================================
CREATE TABLE IF NOT EXISTS eld_trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  eld_vehicle_id UUID NOT NULL REFERENCES eld_vehicles(id) ON DELETE CASCADE,
  load_analysis_id UUID, -- linked prediction (if exists)
  trip_completion_id UUID, -- auto-created completion (if exists)

  -- Trip timing
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,

  -- Start location
  start_lat DECIMAL(10, 7),
  start_lng DECIMAL(10, 7),
  start_address TEXT,
  start_odometer DECIMAL(12, 1),
  start_fuel_percent DECIMAL(5, 2),

  -- End location (filled when trip ends)
  end_lat DECIMAL(10, 7),
  end_lng DECIMAL(10, 7),
  end_address TEXT,
  end_odometer DECIMAL(12, 1),
  end_fuel_percent DECIMAL(5, 2),

  -- Calculated metrics
  total_miles DECIMAL(10, 1),
  total_hours DECIMAL(6, 2),
  calculated_fuel_gallons DECIMAL(10, 2),
  calculated_mpg DECIMAL(5, 2),

  -- Status
  status VARCHAR(20) DEFAULT 'in_progress', -- 'in_progress', 'completed', 'cancelled'
  auto_completed BOOLEAN DEFAULT false, -- true if auto-completion ran

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_eld_trips_vehicle ON eld_trips(eld_vehicle_id);
CREATE INDEX IF NOT EXISTS idx_eld_trips_status ON eld_trips(status);
CREATE INDEX IF NOT EXISTS idx_eld_trips_start_time ON eld_trips(start_time DESC);
CREATE INDEX IF NOT EXISTS idx_eld_trips_load_analysis ON eld_trips(load_analysis_id) WHERE load_analysis_id IS NOT NULL;

-- ============================================================
-- 5. FUEL CARD CONNECTIONS TABLE
-- Stores credentials for fuel card provider connections
-- ============================================================
CREATE TABLE IF NOT EXISTS fuel_card_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL, -- 'wex', 'efs', 'comdata', 'rts'
  account_id VARCHAR(100), -- account number (masked in responses)
  api_key_encrypted TEXT, -- AES-256 encrypted API key/credentials
  account_name VARCHAR(200), -- display name
  status VARCHAR(20) DEFAULT 'active', -- active, error, disconnected
  sync_status VARCHAR(20) DEFAULT 'pending',
  sync_error TEXT,
  last_sync_at TIMESTAMPTZ,
  last_transaction_time TIMESTAMPTZ, -- for incremental sync
  connected_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_fuel_card_connections_user ON fuel_card_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_fuel_card_connections_status ON fuel_card_connections(status);

-- ============================================================
-- 6. FUEL TRANSACTIONS TABLE
-- Imported fuel purchase transactions from fuel cards
-- ============================================================
CREATE TABLE IF NOT EXISTS fuel_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fuel_card_connection_id UUID NOT NULL REFERENCES fuel_card_connections(id) ON DELETE CASCADE,
  provider_transaction_id VARCHAR(100) NOT NULL, -- unique ID from provider
  eld_trip_id UUID REFERENCES eld_trips(id), -- matched trip (nullable)
  truck_profile_id UUID REFERENCES truck_profiles(id), -- assigned truck (nullable)

  -- Transaction details
  transaction_time TIMESTAMPTZ NOT NULL,
  merchant_name VARCHAR(200),
  merchant_city VARCHAR(100),
  merchant_state VARCHAR(50),
  merchant_lat DECIMAL(10, 7),
  merchant_lng DECIMAL(10, 7),

  -- Fuel details
  fuel_type VARCHAR(50) DEFAULT 'diesel', -- 'diesel', 'def', 'gasoline', etc.
  gallons DECIMAL(10, 3) NOT NULL,
  price_per_gallon DECIMAL(8, 4) NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,

  -- Additional data
  odometer_reading DECIMAL(12, 1),
  card_last_four VARCHAR(4),
  driver_id VARCHAR(100), -- from fuel card if available

  -- Matching status
  match_status VARCHAR(20) DEFAULT 'unmatched', -- 'unmatched', 'auto_matched', 'manual_matched', 'ignored'
  match_confidence DECIMAL(4, 3), -- 0.000 to 1.000
  matched_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(fuel_card_connection_id, provider_transaction_id)
);

CREATE INDEX IF NOT EXISTS idx_fuel_transactions_connection ON fuel_transactions(fuel_card_connection_id);
CREATE INDEX IF NOT EXISTS idx_fuel_transactions_time ON fuel_transactions(transaction_time DESC);
CREATE INDEX IF NOT EXISTS idx_fuel_transactions_trip ON fuel_transactions(eld_trip_id) WHERE eld_trip_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_fuel_transactions_match_status ON fuel_transactions(match_status);

-- ============================================================
-- 7. INTEGRATION SYNC LOGS TABLE
-- Debugging and monitoring for all integration syncs
-- ============================================================
CREATE TABLE IF NOT EXISTS integration_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_type VARCHAR(20) NOT NULL, -- 'eld', 'fuel_card', 'token_refresh'
  connection_id UUID, -- reference to eld_connections or fuel_card_connections
  sync_type VARCHAR(50) NOT NULL, -- 'full', 'incremental', 'webhook', 'batch_refresh'
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  records_synced INTEGER DEFAULT 0,
  status VARCHAR(20) DEFAULT 'running', -- 'running', 'success', 'partial', 'error'
  error_message TEXT,
  metadata JSONB, -- additional context
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sync_logs_connection ON integration_sync_logs(connection_id);
CREATE INDEX IF NOT EXISTS idx_sync_logs_type ON integration_sync_logs(connection_type, sync_type);
CREATE INDEX IF NOT EXISTS idx_sync_logs_started ON integration_sync_logs(started_at DESC);

-- ============================================================
-- 8. UPDATE TRIP_COMPLETIONS TABLE
-- Add columns for auto-completion and ELD data tracking
-- ============================================================
DO $$
BEGIN
  -- Add eld_trip_id column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trip_completions' AND column_name = 'eld_trip_id'
  ) THEN
    ALTER TABLE trip_completions ADD COLUMN eld_trip_id UUID REFERENCES eld_trips(id);
  END IF;

  -- Add data_source column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trip_completions' AND column_name = 'data_source'
  ) THEN
    ALTER TABLE trip_completions ADD COLUMN data_source VARCHAR(20) DEFAULT 'manual';
    -- 'manual', 'eld_auto', 'eld_partial'
  END IF;

  -- Add data_quality_score column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trip_completions' AND column_name = 'data_quality_score'
  ) THEN
    ALTER TABLE trip_completions ADD COLUMN data_quality_score DECIMAL(4, 3);
    -- 0.000 to 1.000 - higher = more reliable data
  END IF;

  -- Add fuel_transactions JSONB column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trip_completions' AND column_name = 'fuel_transactions'
  ) THEN
    ALTER TABLE trip_completions ADD COLUMN fuel_transactions JSONB;
    -- Array of matched fuel transaction IDs and details
  END IF;

  -- Add fuel_variance_pct column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trip_completions' AND column_name = 'fuel_variance_pct'
  ) THEN
    ALTER TABLE trip_completions ADD COLUMN fuel_variance_pct DECIMAL(6, 2);
    -- % difference between ELD fuel and fuel card fuel
  END IF;

  -- Add completed_at column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trip_completions' AND column_name = 'completed_at'
  ) THEN
    ALTER TABLE trip_completions ADD COLUMN completed_at TIMESTAMPTZ DEFAULT NOW();
  END IF;
END $$;

-- Create index on eld_trip_id if trip_completions table exists and column was added
CREATE INDEX IF NOT EXISTS idx_trip_completions_eld_trip ON trip_completions(eld_trip_id) WHERE eld_trip_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_trip_completions_data_source ON trip_completions(data_source);

-- ============================================================
-- 9. UPDATE USERS TABLE
-- Add notification preferences for integrations
-- ============================================================
DO $$
BEGIN
  -- Add notification_prefs column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'notification_prefs'
  ) THEN
    ALTER TABLE users ADD COLUMN notification_prefs JSONB DEFAULT '{"enabled": true}';
  END IF;

  -- Add expo_push_token column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'expo_push_token'
  ) THEN
    ALTER TABLE users ADD COLUMN expo_push_token TEXT;
  END IF;
END $$;

-- ============================================================
-- 10. HELPER FUNCTIONS
-- ============================================================

-- Function to calculate distance between two lat/lng points (in miles)
CREATE OR REPLACE FUNCTION haversine_distance(
  lat1 DECIMAL, lng1 DECIMAL,
  lat2 DECIMAL, lng2 DECIMAL
) RETURNS DECIMAL AS $$
DECLARE
  R CONSTANT DECIMAL := 3959; -- Earth radius in miles
  dlat DECIMAL;
  dlng DECIMAL;
  a DECIMAL;
  c DECIMAL;
BEGIN
  IF lat1 IS NULL OR lng1 IS NULL OR lat2 IS NULL OR lng2 IS NULL THEN
    RETURN NULL;
  END IF;

  dlat := RADIANS(lat2 - lat1);
  dlng := RADIANS(lng2 - lng1);

  a := SIN(dlat/2) * SIN(dlat/2) +
       COS(RADIANS(lat1)) * COS(RADIANS(lat2)) *
       SIN(dlng/2) * SIN(dlng/2);
  c := 2 * ATAN2(SQRT(a), SQRT(1-a));

  RETURN R * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================
-- 11. UPDATE load_analyses TABLE (if it exists)
-- Add ELD-related columns for enhanced predictions
-- ============================================================
DO $$
BEGIN
  -- Check if load_analyses table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'load_analyses') THEN
    -- Add eld_enhanced column if it doesn't exist
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'load_analyses' AND column_name = 'eld_enhanced'
    ) THEN
      ALTER TABLE load_analyses ADD COLUMN eld_enhanced BOOLEAN DEFAULT false;
    END IF;

    -- Add actual_mpg_used column if it doesn't exist
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'load_analyses' AND column_name = 'actual_mpg_used'
    ) THEN
      ALTER TABLE load_analyses ADD COLUMN actual_mpg_used DECIMAL(5, 2);
    END IF;
  END IF;
END $$;

-- ============================================================
-- MIGRATION COMPLETE
-- ============================================================
COMMIT;

-- Output success message
DO $$
BEGIN
  RAISE NOTICE '✅ Phase 2 ELD & Fuel Card migration completed successfully!';
  RAISE NOTICE 'Tables created:';
  RAISE NOTICE '  - eld_connections';
  RAISE NOTICE '  - eld_vehicles';
  RAISE NOTICE '  - eld_telemetry_logs';
  RAISE NOTICE '  - eld_trips';
  RAISE NOTICE '  - fuel_card_connections';
  RAISE NOTICE '  - fuel_transactions';
  RAISE NOTICE '  - integration_sync_logs';
  RAISE NOTICE 'Tables updated:';
  RAISE NOTICE '  - trip_completions (added ELD columns)';
  RAISE NOTICE '  - users (added notification columns)';
  RAISE NOTICE '  - load_analyses (added ELD enhancement columns)';
END $$;
