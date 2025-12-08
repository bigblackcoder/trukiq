-- Add missing columns to users table for profile and subscription features
-- Run this migration to fix 500 errors on /api/subscription/plan and /api/user/profile

-- Add subscription_plan column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'subscription_plan'
  ) THEN
    ALTER TABLE users 
    ADD COLUMN subscription_plan VARCHAR(50) DEFAULT 'free';
    
    CREATE INDEX IF NOT EXISTS idx_users_subscription_plan ON users(subscription_plan);
    
    -- Update existing users to have 'free' plan explicitly
    UPDATE users 
    SET subscription_plan = 'free' 
    WHERE subscription_plan IS NULL;
    
    -- Add constraint to ensure valid plan values (drop first if exists)
    ALTER TABLE users 
    DROP CONSTRAINT IF EXISTS check_subscription_plan;
    
    ALTER TABLE users 
    ADD CONSTRAINT check_subscription_plan 
    CHECK (subscription_plan IN ('free', 'pro', 'fleet'));
  END IF;
END $$;

-- Add operation_type column if it doesn't exist (for user roles)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'operation_type'
  ) THEN
    ALTER TABLE users 
    ADD COLUMN operation_type VARCHAR(50) DEFAULT 'owner_operator';
    
    CREATE INDEX IF NOT EXISTS idx_users_operation_type ON users(operation_type);
    
    -- Update existing users to have default role
    UPDATE users 
    SET operation_type = 'owner_operator' 
    WHERE operation_type IS NULL;
  END IF;
END $$;

-- Add other profile columns if they don't exist
DO $$
BEGIN
  -- fleet_size
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'fleet_size'
  ) THEN
    ALTER TABLE users ADD COLUMN fleet_size INTEGER DEFAULT 1;
  END IF;
  
  -- home_base_city
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'home_base_city'
  ) THEN
    ALTER TABLE users ADD COLUMN home_base_city TEXT;
  END IF;
  
  -- home_base_state
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'home_base_state'
  ) THEN
    ALTER TABLE users ADD COLUMN home_base_state TEXT;
  END IF;
END $$;

