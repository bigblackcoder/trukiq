# Database Migration Guide - Story 1.1

## Quick Start

The database migration creates all AI feature tables required for the TrukIQ Adaptive Trucking Intelligence Feed.

## Prerequisites

✅ `.env` file created with `DATABASE_URL` and `AUTH_SECRET`  
✅ Dev server running (`npm run dev`)

## Running the Migration

### Option 1: Via Browser (Recommended)

1. **Start the dev server** (if not already running):
   ```bash
   npm run dev
   ```

2. **Open the app in your browser**: http://localhost:3001

3. **Sign in** to create an authenticated session

4. **Open browser developer tools** (F12) and go to the Console tab

5. **Run the migration**:
   ```javascript
   fetch('/api/ai/migrations', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' }
   })
   .then(r => r.json())
   .then(data => console.log('Migration result:', data))
   .catch(err => console.error('Error:', err));
   ```

6. **Check the result** - You should see:
   ```json
   {
     "success": true,
     "message": "AI database migration completed successfully",
     "results": {
       "tables_created": [...],
       "indexes_created": [...],
       "columns_added": [...]
     }
   }
   ```

### Option 2: Via curl (with session cookie)

1. **Sign in to the app** in your browser

2. **Get your session cookie**:
   - Open Developer Tools (F12)
   - Go to Application/Storage → Cookies
   - Copy the value of your session cookie

3. **Run migration**:
   ```bash
   curl -X POST http://localhost:3001/api/ai/migrations \
     -H "Cookie: your-session-cookie-here" \
     -H "Content-Type: application/json"
   ```

### Option 3: Check Migration Status

**Easiest Method - Use the Migration Checker Page:**

1. **Sign in to the app** at http://localhost:3001
2. **Open the migration checker** in the same browser: http://localhost:3001/check-migration.html
3. **Click "Check Migration Status"** button
4. **Review the results** - it will show:
   - Which tables exist
   - Which tables are missing
   - Migration completion status

**Alternative - Browser Console:**

After signing in, open browser console (F12) and run:
```javascript
fetch('/api/ai/migrations')
  .then(r => r.json())
  .then(data => {
    console.log('Migration status:', data);
    if (data.migration_complete) {
      console.log('✅ Migration is complete!');
    } else {
      console.log('⚠️ Missing tables:', data.missing_tables);
    }
  });
```

**Or via curl:**
```bash
curl http://localhost:3001/api/ai/migrations \
  -H "Cookie: your-session-cookie-here"
```

## What Gets Created

The migration creates:

### Tables:
- `load_analyses` - AI predictions
- `trip_completions` - Trip completion data for learning
- `driver_models` - Driver personalization coefficients
- `network_corridor_stats` - Aggregated network intelligence
- `network_trip_pool` - Anonymized trip contributions
- `model_metrics` - Model accuracy tracking
- `feature_flags` - A/B testing flags

### User Table Extensions:
- `expo_push_token` - Push notification token
- `notification_prefs` - Notification preferences (JSONB)
- `network_contribution_enabled` - Network learning opt-in

### Indexes:
- Performance indexes on all key columns
- Foreign key indexes

### Materialized Views:
- `user_profit_summary` - Weekly profit aggregation

## Troubleshooting

### "Authentication required" error
- Make sure you're signed in to the app
- Check that your session cookie is valid
- Try signing out and signing back in

### Database connection errors
- Verify `DATABASE_URL` in `.env` is correct
- Check that your Neon database is accessible
- Ensure SSL mode matches your database configuration

### Migration already run
- The migration is idempotent - safe to run multiple times
- It will skip tables/columns that already exist
- Check status endpoint to see what's missing

## Verification

After migration, verify by:

1. **Check status endpoint** (see Option 3 above)
2. **Test an API endpoint** that uses the database:
   ```bash
   curl http://localhost:3001/api/trucks \
     -H "Cookie: your-session-cookie"
   ```
3. **Check database directly** (if you have access):
   ```sql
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
   );
   ```

## Next Steps

After successful migration:
1. Test all API endpoints
2. Verify all pages load correctly
3. Test AI prediction features
4. Check that data can be saved and retrieved

