-- Weight Regulations Database Schema
-- Supports Federal Bridge Formula and state-specific regulations

-- Weight regulations table (federal and state-specific)
CREATE TABLE IF NOT EXISTS weight_regulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction VARCHAR(10) NOT NULL, -- 'federal' or state code (e.g., 'CA', 'TX')
  regulation_type VARCHAR(50) NOT NULL, -- 'steer_axle', 'drive_axle', 'trailer_axle', 'total_weight', 'bridge_formula'
  limit_value INTEGER, -- Fixed limit in lbs (null if formula-based)
  formula_type VARCHAR(50), -- 'bridge_formula', 'tandem_axle', etc.
  formula_params JSONB, -- Parameters for formula calculations
  axle_config JSONB, -- Axle spacing configuration for Bridge Formula
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expiration_date DATE, -- NULL if currently active
  notes TEXT,
  source VARCHAR(255), -- Source of regulation (e.g., 'FMCSA', 'State DOT')
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(jurisdiction, regulation_type, effective_date)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_weight_regulations_jurisdiction ON weight_regulations(jurisdiction);
CREATE INDEX IF NOT EXISTS idx_weight_regulations_type ON weight_regulations(regulation_type);
CREATE INDEX IF NOT EXISTS idx_weight_regulations_active ON weight_regulations(jurisdiction, regulation_type, effective_date, expiration_date);

-- Federal Bridge Formula configurations
-- Formula: W = 500 * (LN / (N-1) + 12N + 36)
-- Where: W = max weight, L = axle spacing (feet), N = number of axles
CREATE TABLE IF NOT EXISTS bridge_formula_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  axle_group_type VARCHAR(50) NOT NULL, -- 'tandem', 'tridem', 'quad', etc.
  min_axle_spacing DECIMAL(4,2) NOT NULL, -- Minimum spacing in feet
  max_axle_spacing DECIMAL(4,2) NOT NULL, -- Maximum spacing in feet
  number_of_axles INTEGER NOT NULL,
  jurisdiction VARCHAR(10) NOT NULL DEFAULT 'federal',
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Regulation update history (audit trail)
CREATE TABLE IF NOT EXISTS regulation_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  regulation_id UUID REFERENCES weight_regulations(id) ON DELETE CASCADE,
  old_value JSONB,
  new_value JSONB,
  updated_by VARCHAR(255), -- User or system that made the change
  update_source VARCHAR(100), -- 'manual', 'api_sync', 'scheduled_job'
  updated_at TIMESTAMP DEFAULT NOW(),
  notes TEXT
);

-- Insert default federal regulations
INSERT INTO weight_regulations (jurisdiction, regulation_type, limit_value, effective_date, source, notes)
VALUES
  ('federal', 'steer_axle', 12000, '1956-01-01', 'FHWA', 'Federal single axle limit'),
  ('federal', 'tandem_axle', 34000, '1956-01-01', 'FHWA', 'Federal tandem axle limit (8-9 ft spacing)'),
  ('federal', 'tridem_axle', 42000, '1956-01-01', 'FHWA', 'Federal tridem axle limit (8-9 ft spacing)'),
  ('federal', 'total_weight', 80000, '1956-01-01', 'FHWA', 'Federal gross vehicle weight limit'),
  ('federal', 'bridge_formula', NULL, '1956-01-01', 'FHWA', 'Federal Bridge Formula: W = 500(LN/(N-1) + 12N + 36)')
ON CONFLICT (jurisdiction, regulation_type, effective_date) DO NOTHING;

-- Insert Bridge Formula configurations
INSERT INTO bridge_formula_configs (axle_group_type, min_axle_spacing, max_axle_spacing, number_of_axles, jurisdiction, notes)
VALUES
  ('tandem', 8.0, 9.0, 2, 'federal', 'Standard tandem axle group (8-9 ft spacing)'),
  ('tridem', 8.0, 9.0, 3, 'federal', 'Standard tridem axle group (8-9 ft spacing)'),
  ('quad', 8.0, 9.0, 4, 'federal', 'Quad axle group (8-9 ft spacing)')
ON CONFLICT DO NOTHING;

-- Function to calculate Bridge Formula weight
CREATE OR REPLACE FUNCTION calculate_bridge_formula_weight(
  axle_spacing_feet DECIMAL,
  number_of_axles INTEGER
) RETURNS INTEGER AS $$
DECLARE
  max_weight INTEGER;
BEGIN
  -- Federal Bridge Formula: W = 500 * (LN / (N-1) + 12N + 36)
  -- Where: W = max weight (lbs), L = axle spacing (feet), N = number of axles
  IF number_of_axles < 2 THEN
    RETURN NULL;
  END IF;
  
  max_weight := ROUND(500 * (
    (axle_spacing_feet * number_of_axles) / (number_of_axles - 1) + 
    (12 * number_of_axles) + 
    36
  ));
  
  RETURN max_weight;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to get active regulation
CREATE OR REPLACE FUNCTION get_active_regulation(
  p_jurisdiction VARCHAR,
  p_regulation_type VARCHAR
) RETURNS TABLE (
  limit_value INTEGER,
  formula_type VARCHAR,
  formula_params JSONB,
  effective_date DATE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    wr.limit_value,
    wr.formula_type,
    wr.formula_params,
    wr.effective_date
  FROM weight_regulations wr
  WHERE wr.jurisdiction = p_jurisdiction
    AND wr.regulation_type = p_regulation_type
    AND wr.effective_date <= CURRENT_DATE
    AND (wr.expiration_date IS NULL OR wr.expiration_date >= CURRENT_DATE)
  ORDER BY wr.effective_date DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql STABLE;

