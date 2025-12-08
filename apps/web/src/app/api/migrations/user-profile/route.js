/**
 * User Profile Migration API
 * 
 * POST /api/migrations/user-profile - Add missing columns to users table
 * Fixes 500 errors on /api/subscription/plan and /api/user/profile
 */

import sql from "@/app/api/utils/sql";
import { readFileSync } from "fs";
import { join } from "path";

export async function POST(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    // Run migration to add missing columns
    const results = [];

    // Add subscription_plan column
    try {
      await sql`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'users' AND column_name = 'subscription_plan'
          ) THEN
            ALTER TABLE users 
            ADD COLUMN subscription_plan VARCHAR(50) DEFAULT 'free';
            
            CREATE INDEX IF NOT EXISTS idx_users_subscription_plan ON users(subscription_plan);
            
            UPDATE users 
            SET subscription_plan = 'free' 
            WHERE subscription_plan IS NULL;
            
            ALTER TABLE users 
            DROP CONSTRAINT IF EXISTS check_subscription_plan;
            
            ALTER TABLE users 
            ADD CONSTRAINT check_subscription_plan 
            CHECK (subscription_plan IN ('free', 'pro', 'fleet'));
          END IF;
        END $$;
      `;
      results.push({ column: "subscription_plan", success: true });
    } catch (error) {
      if (error.message.includes("already exists")) {
        results.push({ column: "subscription_plan", success: true, note: "already exists" });
      } else {
        results.push({ column: "subscription_plan", success: false, error: error.message });
      }
    }

    // Add operation_type column
    try {
      await sql`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'users' AND column_name = 'operation_type'
          ) THEN
            ALTER TABLE users 
            ADD COLUMN operation_type VARCHAR(50) DEFAULT 'owner_operator';
            
            CREATE INDEX IF NOT EXISTS idx_users_operation_type ON users(operation_type);
            
            UPDATE users 
            SET operation_type = 'owner_operator' 
            WHERE operation_type IS NULL;
          END IF;
        END $$;
      `;
      results.push({ column: "operation_type", success: true });
    } catch (error) {
      if (error.message.includes("already exists")) {
        results.push({ column: "operation_type", success: true, note: "already exists" });
      } else {
        results.push({ column: "operation_type", success: false, error: error.message });
      }
    }

    // Add fleet_size column
    try {
      await sql`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'users' AND column_name = 'fleet_size'
          ) THEN
            ALTER TABLE users ADD COLUMN fleet_size INTEGER DEFAULT 1;
          END IF;
        END $$;
      `;
      results.push({ column: "fleet_size", success: true });
    } catch (error) {
      if (error.message.includes("already exists")) {
        results.push({ column: "fleet_size", success: true, note: "already exists" });
      } else {
        results.push({ column: "fleet_size", success: false, error: error.message });
      }
    }

    // Add home_base_city column
    try {
      await sql`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'users' AND column_name = 'home_base_city'
          ) THEN
            ALTER TABLE users ADD COLUMN home_base_city TEXT;
          END IF;
        END $$;
      `;
      results.push({ column: "home_base_city", success: true });
    } catch (error) {
      if (error.message.includes("already exists")) {
        results.push({ column: "home_base_city", success: true, note: "already exists" });
      } else {
        results.push({ column: "home_base_city", success: false, error: error.message });
      }
    }

    // Add home_base_state column
    try {
      await sql`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'users' AND column_name = 'home_base_state'
          ) THEN
            ALTER TABLE users ADD COLUMN home_base_state TEXT;
          END IF;
        END $$;
      `;
      results.push({ column: "home_base_state", success: true });
    } catch (error) {
      if (error.message.includes("already exists")) {
        results.push({ column: "home_base_state", success: true, note: "already exists" });
      } else {
        results.push({ column: "home_base_state", success: false, error: error.message });
      }
    }

    const allSuccess = results.every((r) => r.success);

    return Response.json({
      success: allSuccess,
      message: "User profile columns migration completed",
      results,
    });
  } catch (error) {
    console.error("Error running user profile migration:", error);
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

