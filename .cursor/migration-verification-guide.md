# Database Migration Verification Guide

**Date:** 2025-01-27  
**App:** https://trukiq.fly.dev

---

## Migration Code

The code you ran should return a response. Here's what to look for:

### Expected Success Response

```json
{
  "success": true,
  "results": {
    "tables_created": ["load_analyses", "trip_completions", ...],
    "indexes_created": [...],
    "columns_added": [...],
    "errors": []
  }
}
```

### What to Check

After running the migration, verify:

1. **Check Console Output**
   - Look for `✅ Migration Result:` in console
   - Check if `data.success` is `true`
   - Count of tables created should be 7-8

2. **Verify Tables Exist**

Run this in browser console to check:

```javascript
// Check if migration was successful
fetch('/api/ai/migrations')
  .then(r => r.json())
  .then(data => {
    console.log('Migration Status:', data);
    if (data.migration_complete) {
      console.log('✅ Migration complete!');
      console.log('Existing tables:', data.existing_tables);
      console.log('Missing tables:', data.missing_tables);
    } else {
      console.log('⚠️  Migration incomplete');
      console.log('Missing tables:', data.missing_tables);
    }
  });
```

---

## Expected Tables

After successful migration, these tables should exist:

### Core AI Tables
- [ ] `load_analyses` - Load predictions and analyses
- [ ] `trip_completions` - Completed trip data
- [ ] `driver_models` - Driver personalization models
- [ ] `network_corridor_stats` - Network intelligence stats
- [ ] `network_trip_pool` - Network trip pool
- [ ] `model_metrics` - AI model performance metrics
- [ ] `feature_flags` - Feature flags

### User Tables
- [ ] `users` - User accounts (should already exist)
- [ ] `truck_profiles` - Truck information (should already exist)

### Auth Tables (should already exist)
- [ ] `auth_users`
- [ ] `auth_sessions`
- [ ] `auth_accounts`
- [ ] `auth_verification_token`

### Views
- [ ] `user_profit_summary` - Materialized view for profit summaries

---

## Troubleshooting

### If Migration Fails

**Error: "Authentication required"**
- Make sure you're signed in
- Check that cookies are enabled
- Try refreshing the page and running again

**Error: "Database connection failed"**
- Verify `DATABASE_URL` is set correctly in Fly.io secrets
- Check database is accessible from Fly.io
- Verify SSL mode is correct

**Error: "Table already exists"**
- This is OK! It means tables were already created
- Check migration status to confirm

**Partial Success**
- Some tables created but not all
- Check `errors` array in response
- Run migration again (it's idempotent)

### Re-run Migration

If needed, you can safely run the migration again:

```javascript
fetch('/api/ai/migrations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include'
})
.then(r => r.json())
.then(data => {
  console.log('Migration Result:', data);
  if (data.success) {
    console.log('✅ Success!');
    console.log('Tables:', data.results?.tables_created?.length || 0);
    console.log('Indexes:', data.results?.indexes_created?.length || 0);
    console.log('Columns:', data.results?.columns_added?.length || 0);
  } else {
    console.error('❌ Failed:', data.error || data);
  }
});
```

---

## Verify Migration Success

### Test 1: Check Migration Status

```javascript
fetch('/api/ai/migrations')
  .then(r => r.json())
  .then(data => {
    console.log('Status:', data.migration_complete ? '✅ Complete' : '❌ Incomplete');
    console.log('Existing:', data.existing_tables?.length || 0, 'tables');
    console.log('Missing:', data.missing_tables?.length || 0, 'tables');
  });
```

### Test 2: Test API Endpoints

```javascript
// Test trucks endpoint
fetch('/api/trucks')
  .then(r => r.json())
  .then(data => console.log('Trucks API:', data))
  .catch(err => console.error('Error:', err));

// Test feed endpoint
fetch('/api/ai/feed')
  .then(r => r.json())
  .then(data => console.log('Feed API:', data.success ? '✅ Working' : '❌ Error'))
  .catch(err => console.error('Error:', err));
```

### Test 3: Check User Profile

```javascript
fetch('/api/user/profile')
  .then(r => r.json())
  .then(data => {
    if (r.ok) {
      console.log('✅ Profile API working:', data);
    } else {
      console.error('❌ Profile API error:', data);
    }
  });
```

---

## Next Steps After Migration

1. ✅ Migration complete
2. ✅ Test sign up / sign in
3. ✅ Test dashboard loads
4. ✅ Test AI Feed loads
5. ✅ Test fleet management
6. ✅ Test weight calculator

---

## Need Help?

If migration fails or you see errors:

1. **Check Fly.io logs:**
   ```bash
   cd apps/web
   flyctl logs -a trukiq
   ```

2. **Check browser console** for detailed error messages

3. **Verify environment variables:**
   ```bash
   flyctl secrets list -a trukiq
   ```

4. **Check database connection** - verify DATABASE_URL is correct


