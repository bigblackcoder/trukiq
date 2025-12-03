# TrukIQ Web App - Local Setup Guide

## Prerequisites

- Node.js >= 20.0.0
- npm or bun
- Neon PostgreSQL database (or any PostgreSQL database)

## Quick Start

### 1. Install Dependencies

```bash
cd apps/web
npm install --legacy-peer-deps
```

**Note**: Use `--legacy-peer-deps` due to peer dependency conflicts in the project.

### 2. Environment Variables

Create a `.env` file in `apps/web/` with the following variables:

```bash
# Database Connection (Required)
# Get your connection string from Neon dashboard: https://console.neon.tech
DATABASE_URL=postgresql://user:password@host:5432/database?sslmode=require

# Authentication (Required)
# Generate a random secret: openssl rand -base64 32
AUTH_SECRET=your-auth-secret-here-generate-with-openssl-rand-base64-32

# Authentication URL (Optional - defaults to localhost)
# For local development, you can leave this commented out
# AUTH_URL=http://localhost:3001

# Google Maps API Key (Required for map display)
# Get your API key from: https://console.cloud.google.com/google/maps-apis
# Enable "Maps JavaScript API" and "Places API" for your project
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-api-key-here
```

#### How to Get DATABASE_URL from Neon:

1. **Log in to Neon Dashboard**: https://console.neon.tech
2. **Select your project** (or create a new one if you don't have one)
3. **Go to your project dashboard**
4. **Click on "Connection Details"** or look for the connection string section
5. **Copy the connection string** - it will look like:
   ```
   postgresql://username:password@ep-xxxx-xxxx.us-east-2.aws.neon.tech/dbname?sslmode=require
   ```
6. **Alternative**: You can also find it in:
   - Project Settings → Connection String
   - Or in the "Connect" tab of your project

**Note**: Neon provides different connection strings:
- **Pooled connection** (recommended for serverless): `postgresql://...?sslmode=require&pgbouncer=true`
- **Direct connection**: `postgresql://...?sslmode=require`
- Use the **pooled connection** for better performance with serverless functions

#### How to Generate AUTH_SECRET:

**AUTH_SECRET is NOT from Neon** - you need to generate it yourself:

```bash
# On Mac/Linux:
openssl rand -base64 32

# On Windows (PowerShell):
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))

# Or use an online generator (less secure):
# https://generate-secret.vercel.app/32
```

**Important**: 
- AUTH_SECRET should be a long, random string (at least 32 characters)
- Keep it secret - never commit it to version control
- Use the same secret for all environments, or different ones per environment

### 3. Database Setup

#### Step 1: Create Auth Tables (REQUIRED FIRST)

**IMPORTANT**: You must create auth tables BEFORE you can log in!

```bash
npm run setup:auth
```

This creates:
- `auth_users` - User accounts for authentication
- `auth_accounts` - Linked accounts (credentials, OAuth, etc.)
- `auth_sessions` - Active user sessions
- `auth_verification_token` - Email verification tokens
- Core tables: `users`, `truck_profiles`, `telemetry_logs`, `weight_calculations`

**After running this, you can now sign up and log in!**

#### Step 2: Run Database Migration (Story 1.1)

The migration endpoint creates all required AI tables. You need to be authenticated to run it.

**Option A: Via API (after starting server and authenticating)**
```bash
# Start the dev server
npm run dev

# In another terminal, authenticate first, then:
curl -X POST http://localhost:3001/api/ai/migrations \
  -H "Cookie: your-session-cookie" \
  -H "Content-Type: application/json"
```

**Option B: Check Migration Status**
```bash
curl http://localhost:3001/api/ai/migrations \
  -H "Cookie: your-session-cookie"
```

#### Step 2: Verify Tables Created

The migration creates these tables:
- `load_analyses` - AI predictions
- `trip_completions` - Trip completion data
- `driver_models` - Driver personalization
- `network_corridor_stats` - Network intelligence
- `network_trip_pool` - Anonymized trip data
- `model_metrics` - Model accuracy tracking
- `feature_flags` - A/B testing flags

And extends the `users` table with:
- `expo_push_token`
- `notification_prefs`
- `network_contribution_enabled`

**Note**: Core tables (`users`, `truck_profiles`, `teams`, `team_members`) are created automatically by the API endpoints when needed.

### 4. Start Development Server

```bash
npm run dev
```

The server will start on port 3001 (or next available port 3002, 3003, etc.)

### 5. Verify Setup

1. Open http://localhost:3001 in your browser
2. Check that pages load without errors
3. Test API endpoints (most require authentication)

## Troubleshooting

### "Bad request" Error When Logging In
- **Cause**: Auth tables don't exist yet
- **Fix**: Run `npm run setup:auth` first
- **Then**: Try logging in again

### Port Already in Use
If port 3001 is in use, the server will automatically try 3002, 3003, etc.

### Database Connection Errors
- Verify `DATABASE_URL` is correct
- Check that your database is accessible
- Ensure SSL mode matches your database configuration

### Authentication Errors
- Verify `AUTH_SECRET` is set
- Check that `AUTH_URL` matches your server URL (if set)

### Migration Errors
- Ensure you're authenticated before running migration
- Check database permissions
- Review server logs for specific error messages

## API Endpoints

### Public Endpoints
- `GET /api/manifest` - App manifest
- `GET /api/weather?lat=X&lng=Y` - Weather data

### Protected Endpoints (Require Authentication)
- `GET /api/trucks` - List trucks
- `POST /api/trucks` - Create truck
- `GET /api/telemetry/[truckId]` - Get telemetry
- `GET /api/ai/predictions` - List predictions
- `POST /api/ai/predictions` - Create prediction
- `POST /api/ai/migrations` - Run database migration
- `GET /api/ai/migrations` - Check migration status
- And 30+ more endpoints...

## Security Notes

- Never commit `.env` file to version control
- Use strong, randomly generated `AUTH_SECRET`
- Keep `DATABASE_URL` secure (contains credentials)

## Next Steps

After setup:
1. Run database migration (Story 1.1)
2. Test all API endpoints
3. Verify all pages load correctly
4. Review and fix any discovered issues

