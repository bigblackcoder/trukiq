# Backend Testing Guide

**Date:** 2024-12-19  
**Phase:** Option B - Backend Verification

---

## 1. Database Migration Testing

### Check Migration Status

```bash
# Check if migration is needed
curl http://localhost:3001/api/ai/migrations
```

**Expected Response:**
- `401 Unauthorized` - Need to authenticate first
- `200 OK` with migration status - Shows which tables exist

### Run Migration

**Option 1: Using Browser (Recommended)**
1. Sign in to the app at `http://localhost:3001`
2. Open browser developer tools (F12)
3. Go to Console tab
4. Run:
```javascript
fetch('/api/ai/migrations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include'
}).then(r => r.json()).then(console.log)
```

**Option 2: Using Script (Requires Auth Cookie)**
```bash
# First, get your session cookie from browser
# Then run:
curl -X POST http://localhost:3001/api/ai/migrations \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie-here" \
  -d '{}'
```

**Option 3: Using npm script**
```bash
npm run migration:check  # Check status
npm run migration:run    # Run migration (requires auth)
```

### Verify Tables Created

After migration, verify these tables exist:
- `load_analyses`
- `trip_completions`
- `driver_models`
- `network_corridor_stats`
- `network_trip_pool`
- `model_metrics`
- `feature_flags`

And these columns added to `users`:
- `expo_push_token`
- `notification_prefs`
- `network_contribution_enabled`

---

## 2. API Endpoint Testing

### Authentication

Most endpoints require authentication. To test:

1. **Sign in to the app** in your browser
2. **Get your session cookie** from browser DevTools
3. **Use the cookie** in your API requests

### Core Endpoints

#### Trucks
```bash
# List trucks
curl http://localhost:3001/api/trucks \
  -H "Cookie: your-session-cookie"

# Expected: Array of trucks or empty array
```

#### Telemetry
```bash
# Get telemetry for a truck
curl http://localhost:3001/api/telemetry/1 \
  -H "Cookie: your-session-cookie"

# Expected: Telemetry data or empty object
```

#### Teams
```bash
# List teams
curl http://localhost:3001/api/teams \
  -H "Cookie: your-session-cookie"

# Expected: Array of teams
```

#### Fuel
```bash
# Get fuel data
curl http://localhost:3001/api/fuel \
  -H "Cookie: your-session-cookie"

# Expected: Fuel data or empty array
```

#### Weather
```bash
# Get weather (requires lat/lng params)
curl "http://localhost:3001/api/weather?lat=40.7128&lng=-74.0060" \
  -H "Cookie: your-session-cookie"

# Expected: Weather data
```

#### Weight Calculator
```bash
# Calculate weight
curl -X POST http://localhost:3001/api/weight-calculator \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{"weight": 10000, "axles": 3}'

# Expected: Calculation result
```

### AI Endpoints

#### Predictions
```bash
# List predictions
curl http://localhost:3001/api/ai/predictions \
  -H "Cookie: your-session-cookie"

# Get specific prediction
curl http://localhost:3001/api/ai/predictions/1 \
  -H "Cookie: your-session-cookie"
```

#### Feed
```bash
# Get AI feed
curl http://localhost:3001/api/ai/feed \
  -H "Cookie: your-session-cookie"
```

#### Insights
```bash
# Get insights summary
curl http://localhost:3001/api/ai/insights/summary \
  -H "Cookie: your-session-cookie"

# Get goals
curl http://localhost:3001/api/ai/insights/goals \
  -H "Cookie: your-session-cookie"

# Export insights
curl http://localhost:3001/api/ai/insights/export \
  -H "Cookie: your-session-cookie"
```

#### Network
```bash
# Get network corridors
curl http://localhost:3001/api/ai/network/corridors \
  -H "Cookie: your-session-cookie"

# Contribute to network
curl -X POST http://localhost:3001/api/ai/network/contribute \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{"data": "..."}'
```

#### Notifications
```bash
# Get notifications
curl http://localhost:3001/api/ai/notifications \
  -H "Cookie: your-session-cookie"

# Register for notifications
curl -X POST http://localhost:3001/api/ai/notifications/register \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{"token": "..."}'

# Get preferences
curl http://localhost:3001/api/ai/notifications/preferences \
  -H "Cookie: your-session-cookie"
```

#### Settings
```bash
# Get AI settings
curl http://localhost:3001/api/ai/settings \
  -H "Cookie: your-session-cookie"

# Update AI settings
curl -X POST http://localhost:3001/api/ai/settings \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{"key": "value"}'

# Get network settings
curl http://localhost:3001/api/ai/settings/network \
  -H "Cookie: your-session-cookie"

# Update network settings
curl -X POST http://localhost:3001/api/ai/settings/network \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{"enabled": true}'
```

#### Trips
```bash
# Complete trip
curl -X POST http://localhost:3001/api/ai/trips/complete \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{"trip_id": 1, "data": "..."}'
```

### Other Endpoints

#### Onboarding
```bash
curl http://localhost:3001/api/onboarding \
  -H "Cookie: your-session-cookie"
```

#### Demo Data
```bash
curl http://localhost:3001/api/demo-data \
  -H "Cookie: your-session-cookie"
```

#### Manifest
```bash
curl http://localhost:3001/api/manifest
# No auth required
```

#### Stripe Checkout
```bash
curl -X POST http://localhost:3001/api/stripe/checkout \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{"priceId": "price_xxx"}'
```

---

## 3. Testing Checklist

### Migration
- [ ] Check migration status
- [ ] Run migration (if needed)
- [ ] Verify all tables created
- [ ] Verify user columns added

### Core Endpoints
- [ ] GET /api/trucks
- [ ] GET /api/telemetry/[truckId]
- [ ] GET /api/teams
- [ ] GET /api/fuel
- [ ] GET /api/weather
- [ ] POST /api/weight-calculator

### AI Endpoints
- [ ] GET /api/ai/predictions
- [ ] GET /api/ai/predictions/[id]
- [ ] POST /api/ai/trips/complete
- [ ] GET /api/ai/feed
- [ ] GET /api/ai/insights/summary
- [ ] GET /api/ai/insights/goals
- [ ] GET /api/ai/insights/export
- [ ] GET /api/ai/network/corridors
- [ ] POST /api/ai/network/contribute
- [ ] GET /api/ai/notifications
- [ ] POST /api/ai/notifications/register
- [ ] GET /api/ai/notifications/preferences
- [ ] GET /api/ai/settings
- [ ] POST /api/ai/settings
- [ ] GET /api/ai/settings/network
- [ ] POST /api/ai/settings/network

### Other Endpoints
- [ ] GET /api/onboarding
- [ ] GET /api/demo-data
- [ ] GET /api/manifest
- [ ] POST /api/stripe/checkout

---

## 4. Expected Responses

### Success Responses
- `200 OK` - Request successful
- `201 Created` - Resource created
- `204 No Content` - Success, no content

### Error Responses
- `400 Bad Request` - Invalid request
- `401 Unauthorized` - Authentication required
- `403 Forbidden` - Not authorized
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## 5. Common Issues

### Authentication Required
**Issue:** `401 Unauthorized`  
**Solution:** Sign in to the app first, then use session cookie

### Migration Already Complete
**Issue:** Migration returns "already complete"  
**Solution:** This is fine - tables already exist

### Server Not Running
**Issue:** `ECONNREFUSED`  
**Solution:** Start dev server with `npm run dev`

### Missing Environment Variables
**Issue:** Database connection errors  
**Solution:** Ensure `DATABASE_URL` is set in `.env`

---

## Next Steps

After testing:
1. Document any issues found
2. Fix bugs discovered
3. Re-test fixed endpoints
4. Update test report

