# TrukIQ - Adaptive Trucking Intelligence Feed
## Architecture Document

| Field | Value |
|-------|-------|
| **Version** | 1.0 |
| **Date** | 2025-11-26 |
| **Author** | BMAD Architecture Workflow |
| **Status** | Approved |
| **Project Type** | Brownfield Enhancement |
| **Total New Infrastructure Cost** | $0/month |

---

## Executive Summary

This architecture extends the existing TrukIQ fleet management application with AI-powered load profitability prediction. The design prioritizes:

1. **Zero additional infrastructure cost** - Leverages existing Neon PostgreSQL, free-tier services
2. **Offline-first** - Edge inference for rural areas with no connectivity
3. **Privacy-preserving** - Network learning with k-anonymity protection
4. **Brownfield-safe** - New tables and services, no modifications to existing code

The architecture uses a three-layer prediction engine (Physics → Personalization → Network) running locally on devices, with background sync to a cloud learning system.

---

## Decision Summary

| # | Category | Decision | Version/Details | Cost |
|---|----------|----------|-----------------|------|
| 1 | Edge ML Runtime | Custom JS Physics + Linear Regression | Pure JS, no dependencies | $0 |
| 2 | Route/Elevation API | OpenRouteService + Corridor Cache | Free tier (2k req/day) | $0 |
| 3 | Offline Storage | Expo SQLite + MMKV | Expo SDK 53 built-in | $0 |
| 4 | Data Model | 6 new tables | Neon PostgreSQL (existing) | $0 |
| 5 | Network Learning | Single DB, logical separation | Neon PostgreSQL (existing) | $0 |
| 6 | Anonymization | Region bucketing, k=5 | Code implementation | $0 |
| 7 | Background Sync | Hybrid (immediate + opportunistic + background) | Expo APIs | $0 |
| 8 | Model Distribution | Version-based pull on sync | API endpoint | $0 |
| 9 | Push Notifications | Expo Push Notifications | Free | $0 |
| 10 | A/B Testing | Simple feature flags table | PostgreSQL | $0 |
| 11 | Analytics | Custom metrics + Posthog/Sentry free tiers | Free tiers | $0 |

---

## Project Structure

### New Directories and Files

```
apps/web/src/
├── app/
│   ├── api/
│   │   └── ai/                              # NEW: All AI endpoints
│   │       ├── predictions/
│   │       │   └── route.js                 # POST /api/ai/predictions
│   │       ├── predictions/[id]/
│   │       │   └── route.js                 # GET /api/ai/predictions/:id
│   │       ├── trips/
│   │       │   └── complete/
│   │       │       └── route.js             # POST /api/ai/trips/complete
│   │       ├── network/
│   │       │   ├── corridors/
│   │       │   │   └── route.js             # GET /api/ai/network/corridors
│   │       │   └── contribute/
│   │       │       └── route.js             # POST /api/ai/network/contribute
│   │       ├── models/
│   │       │   └── versions/
│   │       │       └── route.js             # GET /api/ai/models/versions
│   │       └── sync/
│   │           └── route.js                 # POST /api/ai/sync
│   │
│   ├── feed/                                # NEW: Intelligent Feed page
│   │   └── page.jsx
│   ├── profit/                              # NEW: Profit Tracker page
│   │   └── page.jsx
│   └── load-analysis/                       # NEW: Load Analysis page
│       └── page.jsx
│
├── components/
│   ├── Dashboard/
│   │   └── Cards/
│   │       ├── LoadAnalysisCard.jsx         # NEW
│   │       ├── ProfitSummaryCard.jsx        # NEW
│   │       └── NetworkInsightsCard.jsx      # NEW
│   │
│   └── AI/                                  # NEW: AI-specific components
│       ├── PredictionDisplay.jsx
│       ├── ConfidenceIndicator.jsx
│       ├── RecommendationBadge.jsx
│       ├── ExplanationList.jsx
│       ├── LoadInputForm.jsx
│       └── TripCompletionForm.jsx
│
├── services/                                # NEW: Business logic layer
│   ├── prediction/
│   │   ├── LocalInferenceEngine.js
│   │   ├── PhysicsEngine.js
│   │   ├── PersonalizationEngine.js
│   │   └── NetworkBlender.js
│   ├── sync/
│   │   ├── SyncService.js
│   │   └── OfflineQueue.js
│   ├── anonymization/
│   │   └── AnonymizationService.js
│   └── routes/
│       └── RouteService.js
│
├── hooks/
│   ├── usePrediction.js                     # NEW
│   ├── useNetworkInsights.js                # NEW
│   ├── useTripCompletion.js                 # NEW
│   └── useDriverModel.js                    # NEW
│
└── utils/
    └── ai/                                  # NEW: AI utilities
        ├── confidence.js
        ├── explanations.js
        └── validation.js

apps/mobile/src/
├── app/
│   ├── (tabs)/
│   │   ├── feed.jsx                         # NEW: Intelligent Feed tab
│   │   └── profit.jsx                       # NEW: Profit Tracker tab
│   └── load-analysis/
│       └── [id].jsx                         # NEW: Load detail screen
│
├── components/
│   └── AI/                                  # NEW: Mobile AI components
│       ├── PredictionCard.jsx
│       ├── SwipeableLoadCard.jsx
│       ├── ConfidenceMeter.jsx
│       └── ProfitChart.jsx
│
├── services/                                # NEW: Mobile services
│   ├── LocalInferenceEngine.js
│   ├── OfflineStorage.js
│   └── SyncManager.js
│
└── db/                                      # NEW: SQLite schema
    └── schema.sql
```

---

## FR Category to Architecture Mapping

| FR Category | Architecture Components |
|-------------|------------------------|
| **User Account & Onboarding** | Existing Auth.js + new `driver_models` table |
| **Truck Profile Management** | Existing `truck_profiles` + efficiency fields |
| **Load Analysis & AI Prediction** | `services/prediction/*`, `/api/ai/predictions`, `load_analyses` table |
| **Network Intelligence** | `network_corridor_stats`, `network_trip_pool`, `/api/ai/network/*` |
| **Trip Completion & Learning** | `trip_completions` table, `/api/ai/trips/complete`, `SyncService` |
| **Profit Tracking & Insights** | `/profit` page, `ProfitSummaryCard`, aggregation queries |
| **Intelligent Feed** | `/feed` page, `SwipeableLoadCard`, Expo Push |
| **Data Quality & Validation** | `AnonymizationService`, validation utilities |
| **System Learning & Model** | `driver_models`, `model_metrics`, `/api/ai/models/*` |

---

## Technology Stack Details

### Existing Stack (Preserved)

| Component | Technology | Version |
|-----------|------------|---------|
| Web Framework | React Router v7 + Hono | Latest |
| Mobile Framework | Expo SDK | 53 |
| Database | Neon PostgreSQL | Serverless |
| Authentication | Auth.js | Latest |
| UI System | Chakra UI + Tailwind CSS | Latest |
| State Management | TanStack Query | v5 |
| Language | TypeScript/JavaScript | Mixed |

### New Components

| Component | Technology | Purpose |
|-----------|------------|---------|
| Edge ML | Custom JavaScript | Physics + linear regression |
| Route API | OpenRouteService | Elevation/route data |
| Offline Storage (Mobile) | Expo SQLite | Structured local data |
| Fast KV Storage | MMKV | Session state, preferences |
| Push Notifications | Expo Push | Load alerts |
| Background Sync | Expo TaskManager | Periodic sync |

---

## Core Architecture: Prediction Engine

### Three-Layer Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    LOCAL INFERENCE ENGINE                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  LAYER 1: PHYSICS ENGINE (Pure Math)                     │   │
│  │  ├── Rolling resistance: F = Crr × W × g                 │   │
│  │  ├── Grade resistance: F = W × sin(θ)                    │   │
│  │  ├── Aerodynamic drag: F = 0.5 × Cd × A × ρ × v²        │   │
│  │  └── Fuel consumption: gallons = power / efficiency      │   │
│  │                                                          │   │
│  │  Input: truck_specs, route_grades, distance              │   │
│  │  Output: baseline_mpg (physics-only prediction)          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  LAYER 2: PERSONALIZATION ENGINE (Linear Regression)     │   │
│  │  ├── efficiency_factor: learned from driver's history    │   │
│  │  ├── grade_sensitivity: how driver handles hills         │   │
│  │  └── route_familiarity: bonus for known corridors        │   │
│  │                                                          │   │
│  │  Input: baseline_mpg, driver_coefficients                │   │
│  │  Output: personalized_mpg                                │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  LAYER 3: NETWORK BLENDER (Weighted Average)             │   │
│  │  ├── corridor_avg_mpg: from anonymized network data      │   │
│  │  ├── confidence_weight: based on data density            │   │
│  │  └── seasonal_factor: time-of-year adjustments           │   │
│  │                                                          │   │
│  │  Input: personalized_mpg, network_cache                  │   │
│  │  Output: final_prediction with confidence                │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  Final Output:                                                   │
│  {                                                               │
│    predicted_mpg: 6.4,                                          │
│    predicted_fuel_gallons: 132.5,                               │
│    predicted_profit: 847.25,                                    │
│    confidence: 0.87,                                            │
│    recommendation: "TAKE",                                      │
│    explanation: [...]                                           │
│  }                                                               │
└─────────────────────────────────────────────────────────────────┘
```

### Physics Engine Implementation

```javascript
// services/prediction/PhysicsEngine.js

export class PhysicsEngine {
  // Physical constants
  static GRAVITY = 9.81;  // m/s²
  static AIR_DENSITY = 1.225;  // kg/m³
  static DIESEL_ENERGY = 35.8;  // MJ/liter

  // Truck class defaults (can be overridden by truck profile)
  static TRUCK_DEFAULTS = {
    class_8_sleeper: {
      Crr: 0.006,      // Rolling resistance coefficient
      Cd: 0.65,        // Drag coefficient
      frontalArea: 10, // m²
      drivetrainEff: 0.92
    }
  };

  calculate(route, truck) {
    const segments = route.grade_segments || [{ grade: 0, distance: route.miles }];
    let totalFuelGallons = 0;

    for (const segment of segments) {
      const segmentFuel = this.calculateSegment(
        segment.distance,
        segment.grade,
        truck.weight_lbs,
        truck.avg_speed_mph || 60,
        this.getTruckParams(truck)
      );
      totalFuelGallons += segmentFuel;
    }

    return {
      fuel_gallons: totalFuelGallons,
      mpg: route.miles / totalFuelGallons,
      breakdown_by_segment: segments.map(s => ({
        miles: s.distance,
        grade: s.grade,
        fuel: this.calculateSegment(s.distance, s.grade, truck.weight_lbs, 60, this.getTruckParams(truck))
      }))
    };
  }

  calculateSegment(miles, gradePct, weightLbs, speedMph, params) {
    const weightKg = weightLbs * 0.453592;
    const speedMs = speedMph * 0.44704;
    const distanceM = miles * 1609.34;
    const gradeRad = Math.atan(gradePct / 100);

    // Forces
    const rollingResistance = params.Crr * weightKg * PhysicsEngine.GRAVITY * Math.cos(gradeRad);
    const gradeResistance = weightKg * PhysicsEngine.GRAVITY * Math.sin(gradeRad);
    const aeroDrag = 0.5 * params.Cd * params.frontalArea * PhysicsEngine.AIR_DENSITY * speedMs * speedMs;

    const totalForce = rollingResistance + gradeResistance + aeroDrag;
    const workJoules = totalForce * distanceM;
    const fuelLiters = workJoules / (PhysicsEngine.DIESEL_ENERGY * 1e6 * params.drivetrainEff);

    return fuelLiters * 0.264172;  // Convert to gallons
  }
}
```

---

## Data Architecture

### New Database Tables

```sql
-- ========================================
-- LOAD ANALYSIS & PREDICTIONS
-- ========================================

CREATE TABLE load_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(id),
  truck_id UUID NOT NULL REFERENCES truck_profiles(id),

  -- Input
  origin_lat DECIMAL(10, 7),
  origin_lng DECIMAL(10, 7),
  origin_address TEXT,
  destination_lat DECIMAL(10, 7),
  destination_lng DECIMAL(10, 7),
  destination_address TEXT,
  load_weight_lbs INTEGER,
  rate_offered DECIMAL(10, 2),

  -- Route (cached from API)
  route_miles DECIMAL(8, 2),
  route_elevation_gain_ft INTEGER,
  route_grade_segments JSONB,
  corridor_id TEXT,

  -- Prediction
  predicted_fuel_gallons DECIMAL(8, 2),
  predicted_fuel_cost DECIMAL(10, 2),
  predicted_time_hours DECIMAL(6, 2),
  predicted_profit DECIMAL(10, 2),
  confidence_score DECIMAL(3, 2),
  recommendation TEXT CHECK (recommendation IN ('TAKE', 'PASS', 'CONSIDER')),
  reasoning JSONB,
  model_version INTEGER,

  -- Outcome
  user_decision TEXT CHECK (user_decision IN ('ACCEPTED', 'REJECTED', 'IGNORED')),
  decision_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Indexes
  INDEX idx_load_analyses_user (user_id, created_at DESC),
  INDEX idx_load_analyses_corridor (corridor_id)
);

-- ========================================
-- TRIP COMPLETIONS (Learning Loop)
-- ========================================

CREATE TABLE trip_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  load_analysis_id UUID REFERENCES load_analyses(id),
  user_id TEXT NOT NULL REFERENCES users(id),

  -- Actuals
  actual_fuel_gallons DECIMAL(8, 2),
  actual_fuel_cost DECIMAL(10, 2),
  actual_revenue DECIMAL(10, 2),
  actual_time_hours DECIMAL(6, 2),
  actual_profit DECIMAL(10, 2),

  -- Variance
  fuel_variance_pct DECIMAL(5, 2),
  profit_variance DECIMAL(10, 2),

  -- Context
  driver_notes TEXT,
  conditions JSONB,

  -- Quality
  data_quality_score DECIMAL(3, 2),
  flagged_for_review BOOLEAN DEFAULT FALSE,
  contributed_to_network BOOLEAN DEFAULT FALSE,

  completed_at TIMESTAMPTZ DEFAULT NOW(),

  INDEX idx_trip_completions_user (user_id, completed_at DESC)
);

-- ========================================
-- DRIVER PERSONALIZATION MODEL
-- ========================================

CREATE TABLE driver_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT UNIQUE NOT NULL REFERENCES users(id),

  -- Learned coefficients
  efficiency_factor DECIMAL(4, 3) DEFAULT 1.000,
  flat_terrain_adjustment DECIMAL(4, 3) DEFAULT 0.000,
  grade_sensitivity DECIMAL(4, 3) DEFAULT 1.000,

  -- Full coefficient set for edge sync
  coefficients JSONB DEFAULT '{}',

  -- Stats
  trips_completed INTEGER DEFAULT 0,
  model_accuracy DECIMAL(3, 2),
  last_trained_at TIMESTAMPTZ,
  model_version INTEGER DEFAULT 1,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- NETWORK INTELLIGENCE (Anonymized)
-- ========================================

CREATE TABLE network_corridor_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Corridor identification
  origin_region TEXT NOT NULL,
  destination_region TEXT NOT NULL,

  -- Aggregated stats
  trip_count INTEGER DEFAULT 0,
  avg_mpg DECIMAL(4, 2),
  std_dev_mpg DECIMAL(4, 2),
  avg_time_hours DECIMAL(6, 2),

  -- By truck class
  stats_by_class JSONB DEFAULT '{}',

  -- Seasonal patterns
  seasonal_factors JSONB DEFAULT '{}',

  -- Confidence
  data_density TEXT CHECK (data_density IN ('HIGH', 'MEDIUM', 'LOW', 'SPARSE')),

  last_updated TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE (origin_region, destination_region),
  INDEX idx_network_corridors (origin_region, destination_region)
);

CREATE TABLE network_trip_pool (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Anonymized (NO user_id, NO precise coordinates)
  origin_region TEXT NOT NULL,
  destination_region TEXT NOT NULL,
  truck_class TEXT,
  weight_bucket TEXT,
  time_bucket TEXT,

  -- Performance data
  actual_mpg DECIMAL(4, 2),
  actual_time_hours DECIMAL(6, 2),
  grade_impact_pct DECIMAL(5, 2),

  -- Quality
  data_quality_score DECIMAL(3, 2),

  contributed_at TIMESTAMPTZ DEFAULT NOW(),

  INDEX idx_network_pool_corridor (origin_region, destination_region)
);

-- ========================================
-- MODEL METRICS & A/B TESTING
-- ========================================

CREATE TABLE model_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  metric_name TEXT NOT NULL,
  value DECIMAL(10, 4),
  sample_size INTEGER,
  metadata JSONB,

  UNIQUE (date, metric_name)
);

CREATE TABLE feature_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flag_name TEXT UNIQUE NOT NULL,
  enabled_percentage INTEGER DEFAULT 0 CHECK (enabled_percentage BETWEEN 0 AND 100),
  user_allowlist TEXT[] DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- PUSH NOTIFICATION TOKENS
-- ========================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS expo_push_token TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS notification_prefs JSONB DEFAULT '{"enabled": true, "min_profit": 500, "quiet_hours": {"start": 22, "end": 6}}';
```

### Entity Relationship Diagram

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     users       │       │  truck_profiles │       │  driver_models  │
│  (EXISTING)     │───────│   (EXISTING)    │       │     (NEW)       │
│                 │       │                 │       │                 │
│ + expo_push_token│      │ + efficiency    │       │ efficiency_factor│
│ + notification_  │      │   _baseline     │       │ coefficients    │
│   prefs         │       │   (NEW FIELD)   │       │ model_version   │
└────────┬────────┘       └────────┬────────┘       └────────┬────────┘
         │                         │                         │
         │    ┌────────────────────┴─────────────────────────┘
         │    │
         ▼    ▼
┌─────────────────────────┐
│     load_analyses       │
│        (NEW)            │
│                         │
│ predicted_profit        │
│ confidence_score        │
│ recommendation          │
│ user_decision           │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐         ┌─────────────────────────┐
│    trip_completions     │         │   network_trip_pool     │
│        (NEW)            │────────▶│      (NEW, anonymized)  │
│                         │ anonymize│                         │
│ actual_fuel_gallons     │         │ origin_region           │
│ actual_profit           │         │ actual_mpg              │
│ fuel_variance_pct       │         │ truck_class             │
└─────────────────────────┘         └───────────┬─────────────┘
                                                │
                                                │ aggregate
                                                ▼
                                    ┌─────────────────────────┐
                                    │ network_corridor_stats  │
                                    │        (NEW)            │
                                    │                         │
                                    │ avg_mpg                 │
                                    │ trip_count              │
                                    │ data_density            │
                                    └─────────────────────────┘
```

---

## API Contracts

### POST /api/ai/predictions

Create a new load analysis prediction.

**Request:**
```json
{
  "truck_id": "uuid",
  "origin": {
    "lat": 41.8781,
    "lng": -87.6298,
    "address": "Chicago, IL"
  },
  "destination": {
    "lat": 32.7767,
    "lng": -96.7970,
    "address": "Dallas, TX"
  },
  "load_weight_lbs": 42000,
  "rate_offered": 3200.00
}
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "prediction": {
      "fuel_gallons": 132.5,
      "fuel_cost": 462.75,
      "time_hours": 14.5,
      "profit": 847.25,
      "confidence": 0.87,
      "recommendation": "TAKE"
    },
    "breakdown": {
      "physics_mpg": 6.2,
      "personalized_mpg": 6.4,
      "network_mpg": 6.3,
      "blend_weights": { "personal": 0.6, "network": 0.4 }
    },
    "route": {
      "miles": 847,
      "elevation_gain_ft": 2340,
      "grade_segments": [
        { "start_mile": 0, "end_mile": 200, "avg_grade": 0.5 },
        { "start_mile": 200, "end_mile": 400, "avg_grade": 2.1 }
      ]
    },
    "explanation": [
      "Route is 847 miles with moderate elevation changes",
      "Your truck typically gets 3% better than average on I-35",
      "847 drivers confirm this corridor averages 6.3 mpg"
    ],
    "network_insight": {
      "corridor_trips": 847,
      "data_density": "HIGH"
    }
  },
  "meta": {
    "model_version": 47,
    "latency_ms": 2340
  }
}
```

### POST /api/ai/trips/complete

Record actual trip results for learning.

**Request:**
```json
{
  "load_analysis_id": "uuid",
  "actual_fuel_gallons": 128.0,
  "actual_fuel_cost": 448.00,
  "actual_revenue": 3180.00,
  "actual_time_hours": 13.5,
  "driver_notes": "Light traffic, good weather",
  "conditions": {
    "weather": "clear",
    "traffic": "light"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "actual_profit": 1312.00,
    "predicted_profit": 847.25,
    "variance": {
      "profit_delta": 464.75,
      "fuel_variance_pct": -3.4
    },
    "learning_update": {
      "model_updated": true,
      "new_efficiency_factor": 1.034,
      "accuracy_trend": "improving"
    },
    "network_contribution": {
      "contributed": true,
      "anonymized": true
    }
  }
}
```

### GET /api/ai/network/corridors

Get network intelligence for a corridor.

**Request:**
```
GET /api/ai/network/corridors?origin_region=chicago_metro&destination_region=dallas_metro
```

**Response:**
```json
{
  "success": true,
  "data": {
    "corridor": {
      "origin_region": "chicago_metro",
      "destination_region": "dallas_metro"
    },
    "stats": {
      "trip_count": 847,
      "avg_mpg": 6.3,
      "std_dev_mpg": 0.4,
      "avg_time_hours": 14.2
    },
    "by_truck_class": {
      "class_8_sleeper": { "avg_mpg": 6.4, "count": 612 },
      "class_8_day_cab": { "avg_mpg": 6.1, "count": 235 }
    },
    "seasonal_factors": {
      "Q1": 0.95,
      "Q2": 1.02,
      "Q3": 1.01,
      "Q4": 0.97
    },
    "data_density": "HIGH",
    "last_updated": "2025-11-26T10:00:00Z"
  }
}
```

### GET /api/ai/models/versions

Check for model updates.

**Response:**
```json
{
  "success": true,
  "data": {
    "network_model_version": 47,
    "physics_constants_version": 3,
    "corridor_cache_version": 128,
    "last_updated": "2025-11-26T10:00:00Z"
  }
}
```

---

## Security Architecture

### Authentication

All AI endpoints require authenticated sessions using existing Auth.js:

```javascript
// Every AI route starts with:
const session = await auth();
if (!session?.user?.id) {
  return Response.json({
    success: false,
    error: { code: 'UNAUTHORIZED', message: 'Authentication required' }
  }, { status: 401 });
}
```

### Data Protection

| Data Type | Protection |
|-----------|------------|
| User trip data | User-scoped queries only |
| Financial data | Encrypted at rest (Neon default) |
| Network pool | Anonymized, no PII |
| Model coefficients | User-specific, synced securely |

### Rate Limiting

| Endpoint | Limit |
|----------|-------|
| `/api/ai/predictions` | 100/hour per user |
| `/api/ai/trips/complete` | 50/hour per user |
| `/api/ai/network/*` | 200/hour per user |

### Privacy Controls

```javascript
// User can opt out of network contribution
if (user.notification_prefs.network_contribution === false) {
  // Skip anonymization and contribution
  return;
}

// k-anonymity check before contribution
const similarTrips = await countSimilarTrips(anonymizedTrip);
if (similarTrips < 5) {
  // Don't contribute - would be identifiable
  return;
}
```

---

## Performance Considerations

### NFR Compliance

| NFR | Target | Architecture Support |
|-----|--------|---------------------|
| Edge inference | <100ms | Pure JS, no external calls |
| API response | <3 seconds | Cached routes, optimized queries |
| Feed load | <2 seconds | Pagination, lazy loading |
| Background sync | No UI impact | Expo TaskManager, debouncing |
| Offline mode | Full prediction | SQLite local storage |

### Caching Strategy

| Data | Cache Location | TTL |
|------|---------------|-----|
| Corridor stats | SQLite (mobile), memory (web) | 1 hour |
| Route calculations | PostgreSQL | 7 days |
| Driver model | MMKV (mobile) | Until sync |
| Network cache | SQLite (mobile) | 24 hours |

### Query Optimization

```sql
-- Indexed queries for common patterns
CREATE INDEX idx_load_analyses_user ON load_analyses(user_id, created_at DESC);
CREATE INDEX idx_network_corridors ON network_corridor_stats(origin_region, destination_region);

-- Materialized view for profit dashboard
CREATE MATERIALIZED VIEW user_profit_summary AS
SELECT
  user_id,
  DATE_TRUNC('week', completed_at) as week,
  COUNT(*) as trip_count,
  SUM(actual_profit) as total_profit,
  AVG(fuel_variance_pct) as avg_accuracy
FROM trip_completions
GROUP BY user_id, DATE_TRUNC('week', completed_at);
```

---

## Deployment Architecture

### Existing Infrastructure (No Changes)

```
┌─────────────────────────────────────────────────────────────┐
│                     EXISTING SETUP                           │
├─────────────────────────────────────────────────────────────┤
│  Vercel / Railway / etc.                                    │
│  ├── Web App (React Router + Hono)                         │
│  ├── API Routes (/api/*)                                   │
│  └── Static Assets                                          │
│                                                              │
│  Neon PostgreSQL                                            │
│  └── Serverless, auto-scaling                               │
│                                                              │
│  Expo (Mobile)                                              │
│  ├── iOS App Store                                          │
│  └── Google Play Store                                      │
└─────────────────────────────────────────────────────────────┘
```

### New Components Fit Into Existing

```
┌─────────────────────────────────────────────────────────────┐
│                     WITH AI FEATURES                         │
├─────────────────────────────────────────────────────────────┤
│  Same Vercel / Railway                                      │
│  ├── Existing routes                                        │
│  └── NEW: /api/ai/* routes (same deployment)               │
│                                                              │
│  Same Neon PostgreSQL                                       │
│  ├── Existing tables                                        │
│  └── NEW: 6 AI tables (same database)                      │
│                                                              │
│  Same Expo Apps                                             │
│  ├── Existing tabs                                          │
│  ├── NEW: Feed tab                                          │
│  ├── NEW: Profit tab                                        │
│  └── NEW: SQLite local DB                                   │
│                                                              │
│  NEW External Services (Free Tiers):                        │
│  ├── OpenRouteService API                                   │
│  ├── Expo Push Notifications                                │
│  └── Sentry/Posthog (optional monitoring)                   │
└─────────────────────────────────────────────────────────────┘
```

---

## Development Environment

### Prerequisites

```bash
# Existing (no changes)
Node.js >= 20.0.0
npm or bun
Expo CLI (mobile)

# New requirements
OpenRouteService API key (free)
```

### Environment Variables

```bash
# Add to existing .env
# AI Feature Configuration
OPENROUTE_API_KEY=your_free_api_key
AI_MODEL_VERSION=1
NETWORK_LEARNING_ENABLED=true

# Optional monitoring
SENTRY_DSN=your_sentry_dsn
POSTHOG_KEY=your_posthog_key
```

### Setup Commands

```bash
# No new setup - uses existing infrastructure

# Run existing dev server
cd apps/web && npm run dev

# Run existing mobile
cd apps/mobile && npx expo start

# Run new database migrations
npm run db:migrate  # Runs new AI table creation
```

---

## Implementation Patterns

### All Agents MUST Follow These Patterns

#### API Endpoint Naming
```
Pattern: /api/ai/{resource}/{action?}
Example: /api/ai/predictions, /api/ai/trips/complete
```

#### Database Naming
```
Pattern: snake_case for tables and columns
Example: load_analyses, predicted_fuel_gallons
```

#### File Naming
```
Components: PascalCase.jsx (LoadAnalysisCard.jsx)
Services: PascalCase.js (LocalInferenceEngine.js)
Hooks: useCamelCase.js (usePrediction.js)
Utils: camelCase.js (confidence.js)
```

#### Component Structure
```jsx
function AIComponent({ data }) {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState />;

  return (
    <div className="bg-white rounded-[12px] p-6 shadow-sm border">
      {/* Content following existing TrukIQ card patterns */}
    </div>
  );
}
```

#### Hook Pattern
```javascript
function useAIData(params) {
  return useQuery({
    queryKey: ['ai-feature', params],
    queryFn: async () => {
      const res = await fetch(`/api/ai/...`);
      const json = await res.json();
      if (!json.success) throw new AIError(json.error);
      return json.data;
    }
  });
}
```

#### API Route Pattern
```javascript
export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();

  try {
    const result = await businessLogic();
    return Response.json({ success: true, data: result });
  } catch (error) {
    return handleError(error);
  }
}
```

---

## Architecture Decision Records (ADRs)

### ADR-001: Custom JS Physics Engine vs TensorFlow.js

**Decision:** Use custom JavaScript physics calculations instead of TensorFlow.js

**Rationale:**
- Physics formulas are well-known and deterministic
- No bundle size increase (~1MB savings)
- Faster cold start
- Easier to debug and explain predictions
- Can add TensorFlow.js later if needed for complex patterns

**Consequences:**
- Limited to linear adjustments for personalization
- Must implement physics correctly ourselves
- Future ML capabilities may require migration

---

### ADR-002: Single Database vs Separate Network Database

**Decision:** Use single Neon PostgreSQL with logical schema separation

**Rationale:**
- Zero additional cost
- Simpler operations
- Existing connection pooling
- PostgreSQL handles both OLTP and analytics

**Consequences:**
- Must be careful with query performance
- Network tables could grow large
- May need to separate later if scale requires

---

### ADR-003: Region-Based Anonymization

**Decision:** Anonymize locations to ~50 major trucking regions

**Rationale:**
- Preserves route-level insights
- Prevents individual trip identification
- Aligns with k-anonymity (k=5) requirement
- Simple to implement and explain

**Consequences:**
- Less precision for rural/uncommon routes
- Need to maintain region mapping
- Some analytical granularity lost

---

### ADR-004: Expo SQLite for Mobile Offline

**Decision:** Use Expo SQLite instead of AsyncStorage or WatermelonDB

**Rationale:**
- Full SQL query capability needed
- Built into Expo SDK 53
- Structured data for trips, models, cache
- Good performance for our data sizes

**Consequences:**
- More setup than AsyncStorage
- Schema migrations needed
- Not as sync-friendly as WatermelonDB

---

## Appendix: Region Mapping

Major trucking corridors and regions:

```javascript
const REGIONS = {
  // Major metros
  'chicago_metro': { lat: [41.5, 42.1], lng: [-88.5, -87.5] },
  'dallas_metro': { lat: [32.5, 33.1], lng: [-97.5, -96.5] },
  'la_basin': { lat: [33.7, 34.3], lng: [-118.5, -117.5] },
  'atlanta_metro': { lat: [33.5, 34.0], lng: [-84.7, -84.0] },
  'houston_metro': { lat: [29.5, 30.1], lng: [-95.8, -95.0] },
  // ... 45+ more regions

  // Corridor waypoints
  'i35_oklahoma': { lat: [34.0, 37.0], lng: [-98.0, -97.0] },
  'i40_amarillo': { lat: [34.5, 35.5], lng: [-102.5, -101.0] },
  // ... major interstate segments
};
```

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-11-26 | BMAD Architecture Workflow | Initial architecture document |

---

*Generated by BMAD Decision Architecture Workflow*
*For: TrukIQ Adaptive Trucking Intelligence Feed*
