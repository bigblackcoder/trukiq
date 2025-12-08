-- Add subscription_plan column to users table
-- Run this migration to enable subscription system

-- Add subscription_plan column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS subscription_plan VARCHAR(50) DEFAULT 'free';

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_users_subscription_plan ON users(subscription_plan);

-- Update existing users to have 'free' plan explicitly
UPDATE users 
SET subscription_plan = 'free' 
WHERE subscription_plan IS NULL;

-- Add constraint to ensure valid plan values
ALTER TABLE users 
ADD CONSTRAINT check_subscription_plan 
CHECK (subscription_plan IN ('free', 'pro', 'fleet'));

