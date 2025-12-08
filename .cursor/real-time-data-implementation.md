# Real-Time Data Implementation

## ✅ Changes Made

### 1. Telemetry API Updated
**File:** `apps/web/src/app/api/telemetry/[truckId]/route.js`

**Before:**
- Always returned simulated/mock data
- Never checked for real integration data

**After:**
- ✅ Checks for real ELD integration data first
- ✅ Queries `eld_telemetry_logs` table for latest telemetry
- ✅ Falls back to simulated data only if no real data exists
- ✅ Adds `data_source` field to indicate data origin

**How it works:**
1. Checks if truck has a mapped ELD vehicle (`eld_vehicles` table)
2. Queries latest telemetry from `eld_telemetry_logs` for that vehicle
3. Transforms ELD data format to match expected dashboard format
4. Estimates missing fields (brake temp, grade, etc.) that aren't available from basic ELD
5. Adds computed grade intelligence and alerts
6. Falls back to simulated data if no ELD connection exists

**Data Mapping:**
- `speed_mph` → `speed`
- `fuel_percent` → `fuel_level`
- `latitude/longitude` → `location_lat/location_lng`
- `odometer_miles` → `odometer`
- `engine_state` → `engine_state`
- Missing fields (brake_temp, grade_percentage, etc.) are estimated

---

### 2. Fuel API Updated
**File:** `apps/web/src/app/api/fuel/route.js`

**Before:**
- Only checked `telemetry_logs` table (legacy)
- Returned error if no data found

**After:**
- ✅ Checks `eld_telemetry_logs` first (real integration data)
- ✅ Falls back to `telemetry_logs` (legacy data)
- ✅ Falls back to simulated data if neither exists
- ✅ Adds `data_source` field

**Priority Order:**
1. ELD integration data (`eld_telemetry_logs`)
2. Legacy telemetry data (`telemetry_logs`)
3. Simulated data (fallback)

---

## Data Flow

### Real-Time Data Path (When ELD Connected)

```
ELD Provider (Samsara/Motive)
    ↓
Sync Service (/api/integrations/eld/sync)
    ↓
eld_telemetry_logs table
    ↓
Telemetry API (/api/telemetry/[truckId])
    ↓
Dashboard (Real-time data)
```

### Fallback Path (No ELD Connection)

```
No ELD Connection
    ↓
Telemetry API generates simulated data
    ↓
Dashboard (Simulated data)
```

---

## Database Tables

### `eld_telemetry_logs`
Stores real telemetry from ELD integrations:
- `eld_vehicle_id` - Links to `eld_vehicles`
- `recorded_at` - Timestamp
- `latitude`, `longitude` - GPS location
- `speed_mph` - Current speed
- `odometer_miles` - Odometer reading
- `fuel_percent` - Fuel level percentage
- `engine_state` - Engine on/off
- `raw_data` - Full JSON from provider

### `eld_vehicles`
Maps ELD vehicles to truck profiles:
- `truck_profile_id` - Links to `truck_profiles`
- `is_mapped` - Whether vehicle is mapped to a truck
- `provider_vehicle_id` - ID from ELD provider

---

## Testing

### Test Real Data Flow:
1. Connect ELD integration (Samsara/Motive)
2. Map vehicle to truck profile
3. Wait for sync (or trigger manually)
4. Check dashboard - should show real data
5. Verify `data_source: "eld_integration"` in API response

### Test Fallback:
1. Disconnect ELD or use truck without mapping
2. Check dashboard - should show simulated data
3. Verify `data_source: "simulated"` in API response

---

## Benefits

1. **Seamless Transition**: Users see real data when connected, simulated when not
2. **No Breaking Changes**: Existing functionality still works
3. **Data Source Transparency**: `data_source` field shows where data comes from
4. **Graceful Degradation**: Always returns data, never errors

---

## Next Steps (Optional Enhancements)

1. **Calculate Missing Fields**: Use historical data to estimate brake temp, grade, etc.
2. **Fuel Efficiency Calculation**: Calculate from historical fuel usage
3. **Real-Time Updates**: WebSocket or polling for live updates
4. **Data Quality Indicators**: Show confidence scores for estimated fields
5. **Historical Data**: Use past telemetry to improve estimates

---

*Real-time data implementation complete - dashboard now prioritizes integration data over mock data*

