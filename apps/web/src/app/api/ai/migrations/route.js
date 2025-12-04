import sql from "@/app/api/utils/sql";

/**
 * AI Feature Database Migration
 * Story 1.1: Database Schema Setup
 *
 * Creates all tables required for the Adaptive Trucking Intelligence Feed:
 * - load_analyses: Store AI predictions
 * - trip_completions: Actual trip results for learning
 * - driver_models: Personalization coefficients
 * - network_corridor_stats: Aggregated network intelligence
 * - network_trip_pool: Anonymized trip contributions
 * - feature_flags: A/B testing
 * - model_metrics: Accuracy tracking
 *
 * Also extends users table with notification fields.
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
    // LOAD ANALYSIS & PREDICTIONS
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS load_analyses (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id TEXT NOT NULL,
          truck_id UUID NOT NULL,

          -- Input
          origin_lat DECIMAL(10, 7),
          origin_lng DECIMAL(10, 7),
          origin_address TEXT,
          destination_lat DECIMAL(10, 7),
          destination_lng DECIMAL(10, 7),
          destination_address TEXT,
          load_weight_lbs INTEGER,
          rate_offered DECIMAL(10, 2),

          -- Route (cached from API)
          route_miles DECIMAL(8, 2),
          route_elevation_gain_ft INTEGER,
          route_grade_segments JSONB,
          corridor_id TEXT,

          -- Prediction
          predicted_fuel_gallons DECIMAL(8, 2),
          predicted_fuel_cost DECIMAL(10, 2),
          predicted_time_hours DECIMAL(6, 2),
          predicted_profit DECIMAL(10, 2),
          confidence_score DECIMAL(3, 2),
          recommendation TEXT CHECK (recommendation IN ('TAKE', 'PASS', 'CONSIDER')),
          reasoning JSONB,
          model_version INTEGER,

          -- Outcome
          user_decision TEXT CHECK (user_decision IN ('ACCEPTED', 'REJECTED', 'IGNORED')),
          decision_at TIMESTAMPTZ,

          created_at TIMESTAMPTZ DEFAULT NOW()
        )
      `;
      results.tables_created.push('load_analyses');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`load_analyses: ${e.message}`);
      } else {
        results.tables_created.push('load_analyses (already exists)');
      }
    }

    // Create indexes for load_analyses
    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_load_analyses_user ON load_analyses(user_id, created_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_load_analyses_corridor ON load_analyses(corridor_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_load_analyses_truck ON load_analyses(truck_id)`;
      results.indexes_created.push('idx_load_analyses_user', 'idx_load_analyses_corridor', 'idx_load_analyses_truck');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`load_analyses indexes: ${e.message}`);
      }
    }

    // ========================================
    // TRIP COMPLETIONS (Learning Loop)
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS trip_completions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          load_analysis_id UUID REFERENCES load_analyses(id),
          user_id TEXT NOT NULL,

          -- Actuals
          actual_fuel_gallons DECIMAL(8, 2),
          actual_fuel_cost DECIMAL(10, 2),
          actual_revenue DECIMAL(10, 2),
          actual_time_hours DECIMAL(6, 2),
          actual_profit DECIMAL(10, 2),

          -- Variance
          fuel_variance_pct DECIMAL(5, 2),
          profit_variance DECIMAL(10, 2),

          -- Context
          driver_notes TEXT,
          conditions JSONB,

          -- Quality
          data_quality_score DECIMAL(3, 2),
          flagged_for_review BOOLEAN DEFAULT FALSE,
          contributed_to_network BOOLEAN DEFAULT FALSE,

          completed_at TIMESTAMPTZ DEFAULT NOW()
        )
      `;
      results.tables_created.push('trip_completions');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`trip_completions: ${e.message}`);
      } else {
        results.tables_created.push('trip_completions (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_trip_completions_user ON trip_completions(user_id, completed_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_trip_completions_analysis ON trip_completions(load_analysis_id)`;
      results.indexes_created.push('idx_trip_completions_user', 'idx_trip_completions_analysis');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`trip_completions indexes: ${e.message}`);
      }
    }

    // ========================================
    // DRIVER PERSONALIZATION MODEL
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS driver_models (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id TEXT UNIQUE NOT NULL,

          -- Learned coefficients
          efficiency_factor DECIMAL(4, 3) DEFAULT 1.000,
          flat_terrain_adjustment DECIMAL(4, 3) DEFAULT 0.000,
          grade_sensitivity DECIMAL(4, 3) DEFAULT 1.000,

          -- Full coefficient set for edge sync
          coefficients JSONB DEFAULT '{}',

          -- Stats
          trips_completed INTEGER DEFAULT 0,
          model_accuracy DECIMAL(3, 2),
          last_trained_at TIMESTAMPTZ,
          model_version INTEGER DEFAULT 1,

          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        )
      `;
      results.tables_created.push('driver_models');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`driver_models: ${e.message}`);
      } else {
        results.tables_created.push('driver_models (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_driver_models_user ON driver_models(user_id)`;
      results.indexes_created.push('idx_driver_models_user');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`driver_models indexes: ${e.message}`);
      }
    }

    // ========================================
    // NETWORK INTELLIGENCE (Anonymized)
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS network_corridor_stats (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          -- Corridor identification
          origin_region TEXT NOT NULL,
          destination_region TEXT NOT NULL,

          -- Aggregated stats
          trip_count INTEGER DEFAULT 0,
          avg_mpg DECIMAL(4, 2),
          std_dev_mpg DECIMAL(4, 2),
          avg_time_hours DECIMAL(6, 2),

          -- By truck class
          stats_by_class JSONB DEFAULT '{}',

          -- Seasonal patterns
          seasonal_factors JSONB DEFAULT '{}',

          -- Confidence
          data_density TEXT CHECK (data_density IN ('HIGH', 'MEDIUM', 'LOW', 'SPARSE')),

          last_updated TIMESTAMPTZ DEFAULT NOW(),

          UNIQUE (origin_region, destination_region)
        )
      `;
      results.tables_created.push('network_corridor_stats');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`network_corridor_stats: ${e.message}`);
      } else {
        results.tables_created.push('network_corridor_stats (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_network_corridors ON network_corridor_stats(origin_region, destination_region)`;
      results.indexes_created.push('idx_network_corridors');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`network_corridor_stats indexes: ${e.message}`);
      }
    }

    try {
      await sql`
        CREATE TABLE IF NOT EXISTS network_trip_pool (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          -- Anonymized (NO user_id, NO precise coordinates)
          origin_region TEXT NOT NULL,
          destination_region TEXT NOT NULL,
          truck_class TEXT,
          weight_bucket TEXT,
          time_bucket TEXT,

          -- Performance data
          actual_mpg DECIMAL(4, 2),
          actual_time_hours DECIMAL(6, 2),
          grade_impact_pct DECIMAL(5, 2),

          -- Quality
          data_quality_score DECIMAL(3, 2),

          contributed_at TIMESTAMPTZ DEFAULT NOW()
        )
      `;
      results.tables_created.push('network_trip_pool');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`network_trip_pool: ${e.message}`);
      } else {
        results.tables_created.push('network_trip_pool (already exists)');
      }
    }

    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_network_pool_corridor ON network_trip_pool(origin_region, destination_region)`;
      results.indexes_created.push('idx_network_pool_corridor');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`network_trip_pool indexes: ${e.message}`);
      }
    }

    // ========================================
    // MODEL METRICS & A/B TESTING
    // ========================================
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS model_metrics (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          date DATE NOT NULL,
          metric_name TEXT NOT NULL,
          value DECIMAL(10, 4),
          sample_size INTEGER,
          metadata JSONB,

          UNIQUE (date, metric_name)
        )
      `;
      results.tables_created.push('model_metrics');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`model_metrics: ${e.message}`);
      } else {
        results.tables_created.push('model_metrics (already exists)');
      }
    }

    try {
      await sql`
        CREATE TABLE IF NOT EXISTS feature_flags (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          flag_name TEXT UNIQUE NOT NULL,
          enabled_percentage INTEGER DEFAULT 0 CHECK (enabled_percentage BETWEEN 0 AND 100),
          user_allowlist TEXT[] DEFAULT '{}',
          metadata JSONB DEFAULT '{}',
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        )
      `;
      results.tables_created.push('feature_flags');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`feature_flags: ${e.message}`);
      } else {
        results.tables_created.push('feature_flags (already exists)');
      }
    }

    // ========================================
    // EXTEND USERS TABLE
    // ========================================
    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS expo_push_token TEXT`;
      results.columns_added.push('users.expo_push_token');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.expo_push_token: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS notification_prefs JSONB DEFAULT '{"enabled": true, "min_profit": 500, "quiet_hours": {"start": 22, "end": 6}}'`;
      results.columns_added.push('users.notification_prefs');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.notification_prefs: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS network_contribution_enabled BOOLEAN DEFAULT true`;
      results.columns_added.push('users.network_contribution_enabled');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.network_contribution_enabled: ${e.message}`);
      }
    }

    // Onboarding fields
    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT false`;
      results.columns_added.push('users.onboarding_completed');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.onboarding_completed: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS fleet_size INTEGER DEFAULT 1`;
      results.columns_added.push('users.fleet_size');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.fleet_size: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS operation_type VARCHAR(50) DEFAULT 'owner_operator'`;
      results.columns_added.push('users.operation_type');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.operation_type: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS home_base_city VARCHAR(100)`;
      results.columns_added.push('users.home_base_city');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.home_base_city: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS home_base_state VARCHAR(2)`;
      results.columns_added.push('users.home_base_state');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.home_base_state: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS max_deadhead_miles INTEGER DEFAULT 100`;
      results.columns_added.push('users.max_deadhead_miles');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.max_deadhead_miles: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS fuel_price_per_gallon DECIMAL(5,2) DEFAULT 3.50`;
      results.columns_added.push('users.fuel_price_per_gallon');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.fuel_price_per_gallon: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS cost_per_mile DECIMAL(5,2)`;
      results.columns_added.push('users.cost_per_mile');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`users.cost_per_mile: ${e.message}`);
      }
    }

    // Manual trip entry columns on load_analyses
    try {
      await sql`ALTER TABLE load_analyses ADD COLUMN IF NOT EXISTS is_manual_entry BOOLEAN DEFAULT false`;
      results.columns_added.push('load_analyses.is_manual_entry');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`load_analyses.is_manual_entry: ${e.message}`);
      }
    }

    try {
      await sql`ALTER TABLE load_analyses ADD COLUMN IF NOT EXISTS manual_entry_date TIMESTAMPTZ`;
      results.columns_added.push('load_analyses.manual_entry_date');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`load_analyses.manual_entry_date: ${e.message}`);
      }
    }

    // User settings table for cost breakdown
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS user_settings (
          id SERIAL PRIMARY KEY,
          user_id INTEGER UNIQUE NOT NULL,
          cost_breakdown JSONB DEFAULT '{}',
          preferred_corridors TEXT[] DEFAULT '{}',
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        )
      `;
      results.tables_created.push('user_settings');
    } catch (e) {
      if (!e.message.includes('already exists')) {
        results.errors.push(`user_settings: ${e.message}`);
      } else {
        results.tables_created.push('user_settings (already exists)');
      }
    }

    // ========================================
    // SEED DEFAULT FEATURE FLAGS
    // ========================================
    try {
      // Check if flags already exist to avoid errors
      const existingFlags = await sql`
        SELECT flag_name FROM feature_flags 
        WHERE flag_name IN ('ai_predictions_enabled', 'network_learning_enabled', 'new_fuel_model_v2')
      `;
      const existingFlagNames = existingFlags.map(f => f.flag_name);
      
      const flagsToInsert = [
        { name: 'ai_predictions_enabled', percentage: 100, desc: 'Enable AI prediction feature' },
        { name: 'network_learning_enabled', percentage: 100, desc: 'Enable network learning contribution' },
        { name: 'new_fuel_model_v2', percentage: 0, desc: 'New fuel prediction model v2' }
      ].filter(flag => !existingFlagNames.includes(flag.name));
      
      if (flagsToInsert.length > 0) {
        for (const flag of flagsToInsert) {
          try {
            await sql`
              INSERT INTO feature_flags (flag_name, enabled_percentage, metadata)
              VALUES (${flag.name}, ${flag.percentage}, ${JSON.stringify({ description: flag.desc })})
            `;
          } catch (e) {
            // Ignore duplicate key errors
            if (!e.message.includes('duplicate') && !e.message.includes('unique')) {
              throw e;
            }
          }
        }
        results.tables_created.push(`feature_flags (seeded ${flagsToInsert.length} defaults)`);
      } else {
        results.tables_created.push('feature_flags (defaults already exist)');
      }
    } catch (e) {
      // Only log error if it's not a duplicate/conflict error
      if (!e.message.includes('duplicate') && !e.message.includes('unique') && !e.message.includes('conflict')) {
        results.errors.push(`feature_flags seed: ${e.message}`);
      } else {
        results.tables_created.push('feature_flags (seeded defaults - some may already exist)');
      }
    }

    // ========================================
    // CREATE MATERIALIZED VIEW FOR PROFIT DASHBOARD
    // ========================================
    // Note: PostgreSQL doesn't support "IF NOT EXISTS" for materialized views
    // So we check if it exists first, then create it
    try {
      const viewExists = await sql`
        SELECT EXISTS (
          SELECT 1 FROM pg_matviews 
          WHERE schemaname = 'public' 
          AND matviewname = 'user_profit_summary'
        )
      `;
      
      if (!viewExists[0]?.exists) {
        await sql`
          CREATE MATERIALIZED VIEW user_profit_summary AS
          SELECT
            user_id,
            DATE_TRUNC('week', completed_at) as week,
            COUNT(*) as trip_count,
            SUM(actual_profit) as total_profit,
            AVG(fuel_variance_pct) as avg_accuracy
          FROM trip_completions
          GROUP BY user_id, DATE_TRUNC('week', completed_at)
        `;
        results.tables_created.push('user_profit_summary (materialized view)');
      } else {
        results.tables_created.push('user_profit_summary (already exists)');
      }
    } catch (e) {
      // If trip_completions table is empty or doesn't exist yet, that's okay
      if (e.message.includes('relation "trip_completions" does not exist') || 
          e.message.includes('does not exist')) {
        // Table might not exist yet, skip view creation
        results.errors.push(`user_profit_summary view: Skipped - trip_completions table not ready yet`);
      } else {
        results.errors.push(`user_profit_summary view: ${e.message}`);
      }
    }

    // Consider migration successful if all required tables are created
    // Errors in materialized views or feature flags seeding are non-critical
    const requiredTables = [
      'load_analyses',
      'trip_completions', 
      'driver_models',
      'network_corridor_stats',
      'network_trip_pool',
      'model_metrics',
      'feature_flags'
    ];
    const criticalTablesCreated = requiredTables.every(table => 
      results.tables_created.some(t => t.includes(table))
    );
    
    // Success if all critical tables exist, even if there are minor errors
    const success = criticalTablesCreated && results.columns_added.length >= 3;

    return Response.json({
      success,
      message: success
        ? "AI database migration completed successfully"
        : "AI database migration completed with some errors",
      results,
      migration_version: "1.0.0",
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("AI Migration error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to run AI database migration",
        details: error.message
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint to check migration status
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

    // Check which tables exist
    const tables = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name IN (
        'load_analyses',
        'trip_completions',
        'driver_models',
        'network_corridor_stats',
        'network_trip_pool',
        'model_metrics',
        'feature_flags'
      )
    `;

    const existingTables = tables.map(t => t.table_name);
    const requiredTables = [
      'load_analyses',
      'trip_completions',
      'driver_models',
      'network_corridor_stats',
      'network_trip_pool',
      'model_metrics',
      'feature_flags'
    ];

    const missingTables = requiredTables.filter(t => !existingTables.includes(t));

    // Check user columns
    let userColumns = [];
    try {
      const columns = await sql`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = 'users'
        AND column_name IN ('expo_push_token', 'notification_prefs', 'network_contribution_enabled')
      `;
      userColumns = columns.map(c => c.column_name);
    } catch (e) {
      // Users table might not exist yet
    }

    const migrationComplete = missingTables.length === 0 && userColumns.length === 3;

    return Response.json({
      migration_complete: migrationComplete,
      existing_tables: existingTables,
      missing_tables: missingTables,
      user_columns_added: userColumns,
      required_user_columns: ['expo_push_token', 'notification_prefs', 'network_contribution_enabled'],
      migration_version: migrationComplete ? "1.0.0" : null
    });

  } catch (error) {
    console.error("Migration status check error:", error);
    return Response.json(
      { error: "Failed to check migration status", details: error.message },
      { status: 500 }
    );
  }
}
