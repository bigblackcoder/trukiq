-- TrukIQ Initial Database Schema
-- This migration creates all necessary tables for the TrukIQ fleet management system

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE user_role AS ENUM ('owner', 'admin', 'dispatcher', 'driver');
CREATE TYPE truck_status AS ENUM ('active', 'inactive', 'maintenance');
CREATE TYPE load_status AS ENUM ('pending', 'assigned', 'in_transit', 'delivered', 'cancelled');
CREATE TYPE fuel_type AS ENUM ('diesel', 'gas', 'electric', 'hybrid');
CREATE TYPE trip_status AS ENUM ('active', 'completed', 'cancelled');
CREATE TYPE theme_preference AS ENUM ('light', 'dark', 'system');
CREATE TYPE distance_unit AS ENUM ('miles', 'km');

-- Profiles table (extends Supabase auth.users)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    company_name TEXT,
    phone TEXT,
    role user_role DEFAULT 'owner',
    avatar_url TEXT,
    onboarding_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Teams table
CREATE TABLE teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Team members junction table
CREATE TABLE team_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    role user_role DEFAULT 'driver',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(team_id, user_id)
);

-- Trucks table
CREATE TABLE trucks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    make TEXT,
    model TEXT,
    year INTEGER,
    vin TEXT,
    license_plate TEXT,
    status truck_status DEFAULT 'active',
    current_driver_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    fuel_type fuel_type DEFAULT 'diesel',
    tank_capacity DECIMAL(10, 2),
    mpg_rating DECIMAL(5, 2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Loads table
CREATE TABLE loads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    truck_id UUID REFERENCES trucks(id) ON DELETE SET NULL,
    driver_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    status load_status DEFAULT 'pending',
    pickup_location TEXT NOT NULL,
    pickup_lat DECIMAL(10, 6),
    pickup_lng DECIMAL(10, 6),
    pickup_date TIMESTAMPTZ,
    delivery_location TEXT NOT NULL,
    delivery_lat DECIMAL(10, 6),
    delivery_lng DECIMAL(10, 6),
    delivery_date TIMESTAMPTZ,
    weight DECIMAL(10, 2),
    rate DECIMAL(10, 2),
    distance_miles DECIMAL(10, 2),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Fuel logs table
CREATE TABLE fuel_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    truck_id UUID NOT NULL REFERENCES trucks(id) ON DELETE CASCADE,
    driver_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    gallons DECIMAL(10, 3) NOT NULL,
    price_per_gallon DECIMAL(10, 3) NOT NULL,
    total_cost DECIMAL(10, 2) NOT NULL,
    odometer INTEGER,
    location TEXT,
    fuel_type TEXT,
    logged_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trips table
CREATE TABLE trips (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    truck_id UUID NOT NULL REFERENCES trucks(id) ON DELETE CASCADE,
    driver_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    load_id UUID REFERENCES loads(id) ON DELETE SET NULL,
    start_location TEXT NOT NULL,
    start_lat DECIMAL(10, 6),
    start_lng DECIMAL(10, 6),
    end_location TEXT,
    end_lat DECIMAL(10, 6),
    end_lng DECIMAL(10, 6),
    start_odometer INTEGER,
    end_odometer INTEGER,
    distance_miles DECIMAL(10, 2),
    status trip_status DEFAULT 'active',
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User settings table
CREATE TABLE user_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
    theme theme_preference DEFAULT 'system',
    notifications_enabled BOOLEAN DEFAULT TRUE,
    email_notifications BOOLEAN DEFAULT TRUE,
    default_fuel_type TEXT,
    distance_unit distance_unit DEFAULT 'miles',
    currency TEXT DEFAULT 'USD',
    timezone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Team invitations table
CREATE TABLE team_invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role user_role DEFAULT 'driver',
    invited_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_team_members_team_id ON team_members(team_id);
CREATE INDEX idx_team_members_user_id ON team_members(user_id);
CREATE INDEX idx_trucks_team_id ON trucks(team_id);
CREATE INDEX idx_trucks_status ON trucks(status);
CREATE INDEX idx_loads_team_id ON loads(team_id);
CREATE INDEX idx_loads_status ON loads(status);
CREATE INDEX idx_loads_truck_id ON loads(truck_id);
CREATE INDEX idx_fuel_logs_truck_id ON fuel_logs(truck_id);
CREATE INDEX idx_fuel_logs_team_id ON fuel_logs(team_id);
CREATE INDEX idx_fuel_logs_logged_at ON fuel_logs(logged_at);
CREATE INDEX idx_trips_team_id ON trips(team_id);
CREATE INDEX idx_trips_truck_id ON trips(truck_id);
CREATE INDEX idx_trips_status ON trips(status);
CREATE INDEX idx_team_invitations_email ON team_invitations(email);
CREATE INDEX idx_team_invitations_token ON team_invitations(token);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE trucks ENABLE ROW LEVEL SECURITY;
ALTER TABLE loads ENABLE ROW LEVEL SECURITY;
ALTER TABLE fuel_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_invitations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
    ON profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- RLS Policies for teams
CREATE POLICY "Team members can view their teams"
    ON teams FOR SELECT
    USING (
        owner_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = teams.id
            AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Owners can update their teams"
    ON teams FOR UPDATE
    USING (owner_id = auth.uid());

CREATE POLICY "Users can create teams"
    ON teams FOR INSERT
    WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can delete their teams"
    ON teams FOR DELETE
    USING (owner_id = auth.uid());

-- RLS Policies for team_members
CREATE POLICY "Team members can view team membership"
    ON team_members FOR SELECT
    USING (
        user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = team_members.team_id
            AND teams.owner_id = auth.uid()
        )
    );

CREATE POLICY "Team owners/admins can manage members"
    ON team_members FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = team_members.team_id
            AND teams.owner_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM team_members tm
            WHERE tm.team_id = team_members.team_id
            AND tm.user_id = auth.uid()
            AND tm.role IN ('owner', 'admin')
        )
    );

-- RLS Policies for trucks
CREATE POLICY "Team members can view trucks"
    ON trucks FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = trucks.team_id
            AND team_members.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = trucks.team_id
            AND teams.owner_id = auth.uid()
        )
    );

CREATE POLICY "Team owners/admins can manage trucks"
    ON trucks FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = trucks.team_id
            AND teams.owner_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = trucks.team_id
            AND team_members.user_id = auth.uid()
            AND team_members.role IN ('owner', 'admin')
        )
    );

-- RLS Policies for loads
CREATE POLICY "Team members can view loads"
    ON loads FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = loads.team_id
            AND team_members.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = loads.team_id
            AND teams.owner_id = auth.uid()
        )
    );

CREATE POLICY "Team owners/admins/dispatchers can manage loads"
    ON loads FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = loads.team_id
            AND teams.owner_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = loads.team_id
            AND team_members.user_id = auth.uid()
            AND team_members.role IN ('owner', 'admin', 'dispatcher')
        )
    );

-- RLS Policies for fuel_logs
CREATE POLICY "Team members can view fuel logs"
    ON fuel_logs FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = fuel_logs.team_id
            AND team_members.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = fuel_logs.team_id
            AND teams.owner_id = auth.uid()
        )
    );

CREATE POLICY "Team members can create fuel logs"
    ON fuel_logs FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = fuel_logs.team_id
            AND team_members.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = fuel_logs.team_id
            AND teams.owner_id = auth.uid()
        )
    );

CREATE POLICY "Team owners/admins can manage fuel logs"
    ON fuel_logs FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = fuel_logs.team_id
            AND teams.owner_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = fuel_logs.team_id
            AND team_members.user_id = auth.uid()
            AND team_members.role IN ('owner', 'admin')
        )
    );

-- RLS Policies for trips
CREATE POLICY "Team members can view trips"
    ON trips FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = trips.team_id
            AND team_members.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = trips.team_id
            AND teams.owner_id = auth.uid()
        )
    );

CREATE POLICY "Team members can manage their trips"
    ON trips FOR ALL
    USING (
        driver_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = trips.team_id
            AND teams.owner_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = trips.team_id
            AND team_members.user_id = auth.uid()
            AND team_members.role IN ('owner', 'admin', 'dispatcher')
        )
    );

-- RLS Policies for user_settings
CREATE POLICY "Users can view their own settings"
    ON user_settings FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Users can manage their own settings"
    ON user_settings FOR ALL
    USING (user_id = auth.uid());

-- RLS Policies for team_invitations
CREATE POLICY "Team owners/admins can view invitations"
    ON team_invitations FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = team_invitations.team_id
            AND teams.owner_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = team_invitations.team_id
            AND team_members.user_id = auth.uid()
            AND team_members.role IN ('owner', 'admin')
        ) OR
        email = (SELECT email FROM profiles WHERE id = auth.uid())
    );

CREATE POLICY "Team owners/admins can create invitations"
    ON team_invitations FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM teams
            WHERE teams.id = team_invitations.team_id
            AND teams.owner_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM team_members
            WHERE team_members.team_id = team_invitations.team_id
            AND team_members.user_id = auth.uid()
            AND team_members.role IN ('owner', 'admin')
        )
    );

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name')
    );

    -- Create default user settings
    INSERT INTO public.user_settings (user_id)
    VALUES (NEW.id);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_teams_updated_at
    BEFORE UPDATE ON teams
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_trucks_updated_at
    BEFORE UPDATE ON trucks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_loads_updated_at
    BEFORE UPDATE ON loads
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_user_settings_updated_at
    BEFORE UPDATE ON user_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();
