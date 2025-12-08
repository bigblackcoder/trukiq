# Regulatory Service Implementation

## ✅ Implementation Complete

### What Was Built

1. **Database Schema** (`apps/web/scripts/create-regulations-tables.sql`)
   - `weight_regulations` table - Stores federal and state regulations
   - `bridge_formula_configs` table - Axle spacing configurations
   - `regulation_updates` table - Audit trail for changes
   - PostgreSQL functions for Bridge Formula calculations
   - Default federal regulations seeded

2. **RegulatoryService** (`apps/web/src/services/regulations/RegulatoryService.js`)
   - Federal Bridge Formula calculator
   - State-specific limit lookup
   - Compliance checking
   - Regulation management (update, sync)

3. **Updated Weight Calculator** (`apps/web/src/app/api/weight-calculator/route.js`)
   - Now uses RegulatoryService instead of hardcoded limits
   - Supports Federal Bridge Formula calculations
   - Supports jurisdiction parameter (federal/state)
   - Enhanced compliance checking with violations and warnings

4. **Initialization API** (`apps/web/src/app/api/regulations/init/route.js`)
   - Endpoint to initialize regulations database
   - Runs SQL migration
   - Seeds default federal regulations

---

## Federal Bridge Formula

The service now properly implements the **Federal Bridge Formula**:

```
W = 500 × (LN / (N-1) + 12N + 36)
```

Where:
- **W** = Maximum weight (lbs)
- **L** = Axle spacing (feet)
- **N** = Number of axles

### Example:
- 2 axles, 8.5 ft spacing: W = 500 × (17/1 + 24 + 36) = **38,500 lbs**
- 3 axles, 8.5 ft spacing: W = 500 × (25.5/2 + 36 + 36) = **42,375 lbs**

---

## Database Structure

### weight_regulations Table
```sql
- jurisdiction: 'federal' or state code ('CA', 'TX', etc.)
- regulation_type: 'steer_axle', 'tandem_axle', 'total_weight', etc.
- limit_value: Fixed limit in lbs (or NULL if formula-based)
- formula_type: 'bridge_formula' if using formula
- effective_date: When regulation takes effect
- expiration_date: When regulation expires (NULL = active)
- source: 'FMCSA', 'State DOT', etc.
```

### Default Federal Regulations
- Steer axle: 12,000 lbs
- Tandem axle: 34,000 lbs (8-9 ft spacing)
- Tridem axle: 42,000 lbs (8-9 ft spacing)
- Total weight: 80,000 lbs
- Bridge Formula: Calculated dynamically

---

## Usage

### In Weight Calculator API

```javascript
// Get limits for federal jurisdiction
const limits = await regulatoryService.getWeightLimits("federal", {
  driveSpacing: 8.5,  // feet
  driveAxles: 2,
  trailerSpacing: 8.5,
  trailerAxles: 2,
});

// Check compliance
const compliance = regulatoryService.checkCompliance(
  { steer: 11000, drive: 32000, trailer: 35000, total: 78000 },
  limits
);
```

### API Endpoints

**POST /api/regulations/init**
- Initializes regulations database
- Creates tables and seeds default data
- Requires authentication

**Weight Calculator now supports:**
- `jurisdiction` parameter (default: "federal")
- Dynamic Bridge Formula calculations
- Enhanced compliance checking

---

## Features

### ✅ Implemented
- Federal Bridge Formula calculator
- Database-backed regulations
- Compliance checking with violations/warnings
- Federal default regulations
- Audit trail for regulation changes
- Support for state-specific regulations (structure ready)

### 🔄 Future Enhancements
- State-specific regulation data
- External API integration (DOT/FMCSA)
- Scheduled regulation sync
- Admin UI for managing regulations
- Historical regulation lookup
- Multi-jurisdiction route planning

---

## Testing

### Initialize Database
```bash
# Option 1: Run SQL script directly
psql -d your_database -f apps/web/scripts/create-regulations-tables.sql

# Option 2: Use API endpoint
POST /api/regulations/init
```

### Test Weight Calculator
```bash
POST /api/weight-calculator
{
  "cargo_weight": 40000,
  "truck_id": "...",
  "jurisdiction": "federal"  // Optional, defaults to "federal"
}
```

### Test Bridge Formula
```javascript
const service = new RegulatoryService();
const weight = service.calculateBridgeFormula(8.5, 2); // 38,500 lbs
```

---

## Benefits

1. **Accuracy**: Uses actual Federal Bridge Formula, not simplified limits
2. **Maintainability**: Regulations stored in database, not hardcoded
3. **Extensibility**: Easy to add state-specific regulations
4. **Compliance**: Proper compliance checking with detailed violations
5. **Future-Proof**: Ready for external API integration
6. **Audit Trail**: Tracks all regulation changes

---

## Next Steps

1. **Run Migration**: Execute `create-regulations-tables.sql` or call `/api/regulations/init`
2. **Add State Regulations**: Populate state-specific limits as needed
3. **Test Calculator**: Verify Bridge Formula calculations work correctly
4. **Future**: Integrate with DOT/FMCSA APIs when available

---

*Regulatory service implementation complete - weight calculator now uses database-backed regulations with Federal Bridge Formula support*

