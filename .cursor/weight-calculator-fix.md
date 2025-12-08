# Weight Distribution Calculator Fix

## Issue Found

The weight distribution calculation had a **mathematical error** in how it distributed the empty tractor weight.

### Before (Incorrect):
```javascript
const steerAxle = 12000 + cargoWeight * 0.1;  // Fixed 12,000 lbs base
const driveAxles = 12000 + cargoWeight * 0.25; // Fixed 12,000 lbs base
const trailerAxles = emptyTrailerWeight + cargoWeight * 0.65;
```

**Problem:**
- Empty tractor: 17,000 lbs
- Empty trailer: 13,000 lbs
- Total empty: 30,000 lbs
- But calculation used: 12,000 + 12,000 + 13,000 = **37,000 lbs** ❌

This was incorrect because it used fixed values that didn't account for the actual empty tractor weight distribution.

### After (Correct):
```javascript
// Empty tractor weight distribution (typical: 40% steer, 60% drive)
const emptySteerWeight = emptyTractorWeight * 0.4;  // ~6,800 lbs for 17,000 lb tractor
const emptyDriveWeight = emptyTractorWeight * 0.6;  // ~10,200 lbs for 17,000 lb tractor

const steerAxle = emptySteerWeight + cargoWeight * 0.1;
const driveAxles = emptyDriveWeight + cargoWeight * 0.25;
const trailerAxles = emptyTrailerWeight + cargoWeight * 0.65;
```

**Now:**
- Empty tractor: 17,000 lbs → 6,800 lbs (steer) + 10,200 lbs (drive) ✅
- Empty trailer: 13,000 lbs ✅
- Total empty: 30,000 lbs ✅
- Math adds up correctly!

## How It Works Now

### Weight Distribution Formula:

1. **Empty Weight Distribution:**
   - Steer axle: 40% of empty tractor weight
   - Drive axles: 60% of empty tractor weight
   - Trailer axles: 100% of empty trailer weight

2. **Cargo Distribution:**
   - Steer axle: 10% of cargo weight
   - Drive axles: 25% of cargo weight
   - Trailer axles: 65% of cargo weight

3. **Total Axle Weights:**
   - Steer = (Empty Tractor × 0.4) + (Cargo × 0.1)
   - Drive = (Empty Tractor × 0.6) + (Cargo × 0.25)
   - Trailer = Empty Trailer + (Cargo × 0.65)

### Example Calculation:

**Input:**
- Empty tractor: 17,000 lbs
- Empty trailer: 13,000 lbs
- Cargo: 40,000 lbs

**Calculation:**
- Steer: (17,000 × 0.4) + (40,000 × 0.1) = 6,800 + 4,000 = **10,800 lbs**
- Drive: (17,000 × 0.6) + (40,000 × 0.25) = 10,200 + 10,000 = **20,200 lbs**
- Trailer: 13,000 + (40,000 × 0.65) = 13,000 + 26,000 = **39,000 lbs**
- Total: 10,800 + 20,200 + 39,000 = **70,000 lbs** ✅

**Legal Limits:**
- Steer limit: 12,000 lbs (10,800 < 12,000) ✅ Legal
- Drive limit: 34,000 lbs (20,200 < 34,000) ✅ Legal
- Trailer limit: 34,000 lbs (39,000 > 34,000) ❌ **Overweight by 5,000 lbs**

## What's Still Accurate

✅ **Legal limit checks** - Correctly checks Federal Bridge Formula limits
✅ **Overweight warnings** - Correctly identifies which axles are overweight
✅ **Available capacity** - Correctly calculates remaining capacity
✅ **Load positioning recommendations** - Correctly suggests how to redistribute load
✅ **Profitability calculations** - Uses correct total weight
✅ **Fuel cost calculations** - Uses correct total weight

## Testing

To verify the fix works:

1. **Test with 0 cargo:**
   - Empty tractor: 17,000 lbs
   - Should show: Steer ~6,800, Drive ~10,200, Trailer 13,000
   - Total: 30,000 lbs ✅

2. **Test with 40,000 lbs cargo:**
   - Should show: Steer ~10,800, Drive ~20,200, Trailer ~39,000
   - Total: 70,000 lbs ✅
   - Trailer should show overweight warning ✅

3. **Test with 50,000 lbs cargo:**
   - Should show: Steer ~11,800, Drive ~22,700, Trailer ~45,500
   - Total: 80,000 lbs ✅
   - Multiple axles should show overweight warnings ✅

---

*Weight distribution calculator now uses correct formulas and shows accurate results*

