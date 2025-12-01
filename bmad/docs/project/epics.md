# TrukIQ - Adaptive Trucking Intelligence Feed
## Epic & Story Breakdown

| Field | Value |
|-------|-------|
| **Version** | 1.0 |
| **Date** | 2025-11-26 |
| **Author** | BMAD Epic Workflow |
| **Status** | Ready for Implementation |
| **Total Epics** | 6 |
| **Total Stories** | 57 |
| **FR Coverage** | 44/45 (98%) |

---

## Overview

This document provides the complete epic and story breakdown for the TrukIQ Adaptive Trucking Intelligence Feed, decomposing the requirements from the [PRD](./prd.md) into implementable stories with full technical context from the [Architecture](./architecture.md).

### Epic Summary

| Epic | Title | Stories | User Value |
|------|-------|---------|------------|
| 1 | Foundation & AI Infrastructure | 10 | Technical foundation enabling all AI features |
| 2 | Load Analysis Core | 12 | Users can analyze loads and get AI predictions |
| 3 | Trip Completion & Learning Loop | 8 | Users close the loop, system learns from actuals |
| 4 | Network Intelligence | 8 | Predictions improve from anonymized network data |
| 5 | Intelligent Feed Experience | 9 | Mobile-first swipeable load recommendations |
| 6 | Profit Tracking Dashboard | 10 | Users see profitability trends and AI impact |

### Epic Dependency Graph

```
Epic 1: Foundation
    │
    ▼
Epic 2: Load Analysis Core
    │
    ├──────────────────┐
    ▼                  ▼
Epic 3: Trip       Epic 5: Intelligent
Completion         Feed Experience
    │
    ├──────────────────┐
    ▼                  ▼
Epic 4: Network    Epic 6: Profit
Intelligence       Tracking
```

---

## Functional Requirements Inventory

### FR Coverage Map

| Category | FRs | Coverage |
|----------|-----|----------|
| 1. User Account & Onboarding | FR-1.1 to FR-1.5 | 4/5 (1 deferred) |
| 2. Truck Profile Management | FR-2.1 to FR-2.5 | 5/5 (4 existing) |
| 3. Load Analysis & AI Prediction | FR-3.1 to FR-3.10 | 10/10 |
| 4. Network Intelligence | FR-4.1 to FR-4.6 | 6/6 |
| 5. Trip Completion & Learning | FR-5.1 to FR-5.7 | 7/7 |
| 6. Profit Tracking & Insights | FR-6.1 to FR-6.8 | 8/8 |
| 7. Intelligent Feed | FR-7.1 to FR-7.7 | 7/7 |
| 8. Data Quality & Validation | FR-8.1 to FR-8.5 | 5/5 |
| 9. System Learning & Model | FR-9.1 to FR-9.6 | 6/6 |

**Deferred:** FR-1.4 (Import existing telemetry) - Future phase

---

## Epic 1: Foundation & AI Infrastructure

**Epic Goal:** Establish the technical foundation (database, services, mobile storage) that enables all AI-powered features in subsequent epics.

**FRs Covered:** FR-1.5, FR-2.5, FR-3.2, FR-9.1 to FR-9.6

**Technical Context:** Database migrations, prediction engine services, mobile offline storage, model versioning

---

### Story 1.1: Database Schema Migration

**As a** developer,
**I want** the AI feature database tables created,
**So that** all subsequent features have proper data storage.

**Acceptance Criteria:**

**Given** the existing Neon PostgreSQL database
**When** I run the database migration
**Then** the following tables are created:
- `load_analyses` with all columns per Architecture spec
- `trip_completions` with all columns per Architecture spec
- `driver_models` with all columns per Architecture spec
- `network_corridor_stats` with all columns per Architecture spec
- `network_trip_pool` with all columns per Architecture spec
- `feature_flags` with all columns per Architecture spec
- `model_metrics` with all columns per Architecture spec

**And** all indexes are created for performance
**And** the `users` table is extended with `expo_push_token` and `notification_prefs`

**Prerequisites:** None

**Technical Notes:**
- Use existing `sql` utility from `@/app/api/utils/sql`
- Migration should be idempotent
- Reference: Architecture "Data Architecture" section

---

### Story 1.2: Physics Engine Service

**As a** developer,
**I want** a Physics Engine that calculates fuel consumption from first principles,
**So that** we have a deterministic baseline for all predictions.

**Acceptance Criteria:**

**Given** a route with grade segments and a truck profile
**When** I call `PhysicsEngine.calculate(route, truck)`
**Then** it returns `{ fuel_gallons, mpg, breakdown_by_segment }`

**And** the calculation includes:
- Rolling resistance: F = Crr × W × g × cos(θ)
- Grade resistance: F = W × g × sin(θ)
- Aerodynamic drag: F = 0.5 × Cd × A × ρ × v²

**And** truck class defaults are provided for class_8_sleeper and class_8_day_cab
**And** edge cases are handled (zero grades, missing segments, invalid specs)

**Prerequisites:** None

**Technical Notes:**
- Create at `apps/web/src/services/prediction/PhysicsEngine.js`
- Pure JavaScript, no external dependencies
- Include unit tests validating against known trucking benchmarks

---

### Story 1.3: Personalization Engine Service

**As a** developer,
**I want** a Personalization Engine that adjusts predictions based on driver history,
**So that** predictions improve as we learn each driver's patterns.

**Acceptance Criteria:**

**Given** a physics baseline MPG and driver coefficients
**When** I call `PersonalizationEngine.adjust(physicsResult, driverModel)`
**Then** it returns adjusted MPG incorporating efficiency_factor, grade_sensitivity, flat_terrain_adjustment

**And** new drivers get default coefficients
**And** the service exposes a `retrain(tripCompletions)` method

**Prerequisites:** Story 1.2

**Technical Notes:**
- Create at `apps/web/src/services/prediction/PersonalizationEngine.js`
- Linear regression can be simple least-squares

---

### Story 1.4: Network Blender Service

**As a** developer,
**I want** a Network Blender that combines personal predictions with network intelligence,
**So that** users benefit from collective wisdom while maintaining personalized accuracy.

**Acceptance Criteria:**

**Given** a personalized MPG prediction and network corridor stats
**When** I call `NetworkBlender.blend(personalResult, corridorStats)`
**Then** it returns `{ finalMPG, confidence, blendWeights, networkInsight }`

**And** blend weights are determined by data density (HIGH/MEDIUM/LOW/SPARSE)
**And** confidence score is calculated with bounded range

**Prerequisites:** Story 1.3

**Technical Notes:**
- Create at `apps/web/src/services/prediction/NetworkBlender.js`

---

### Story 1.5: Local Inference Engine (Orchestrator)

**As a** developer,
**I want** a Local Inference Engine that orchestrates the three-layer prediction,
**So that** there's a single entry point for generating predictions.

**Acceptance Criteria:**

**Given** route data, truck profile, driver model, and network cache
**When** I call `LocalInferenceEngine.predict(route, truck, driverModel, networkCache)`
**Then** it calls PhysicsEngine → PersonalizationEngine → NetworkBlender
**And** returns complete prediction with breakdown, explanation, and recommendation

**And** recommendation logic: profit > $500 AND confidence > 0.7 → "TAKE", profit < $0 → "PASS", else → "CONSIDER"

**Prerequisites:** Stories 1.2, 1.3, 1.4

**Technical Notes:**
- Create at `apps/web/src/services/prediction/LocalInferenceEngine.js`
- Include comprehensive error handling with fallback

---

### Story 1.6: Route Service Integration

**As a** developer,
**I want** a Route Service that fetches elevation and grade data for routes,
**So that** predictions can account for terrain impact on fuel consumption.

**Acceptance Criteria:**

**Given** origin and destination coordinates
**When** I call `RouteService.getRoute(origin, destination, truckProfile)`
**Then** it returns `{ miles, elevation_gain_ft, grade_segments, corridor_id, estimated_time_hours }`

**And** it calls OpenRouteService API for truck-specific routing
**And** handles API failures gracefully with cached corridor data fallback

**Prerequisites:** Story 1.1

**Technical Notes:**
- Create at `apps/web/src/services/routes/RouteService.js`
- Use OPENROUTE_API_KEY from environment

---

### Story 1.7: Mobile Offline Storage Setup

**As a** mobile user,
**I want** local storage for predictions and sync queue,
**So that** I can analyze loads even without internet connectivity.

**Acceptance Criteria:**

**Given** the Expo mobile app
**When** the app initializes
**Then** Expo SQLite database is created with tables for driver_coefficients, network_cache, pending_sync, trip_history, model_version

**And** MMKV storage is initialized for session state and preferences
**And** OfflineStorage service exposes getDriverModel(), getNetworkCache(), queueForSync(), getPendingSync()

**Prerequisites:** None (mobile-specific)

**Technical Notes:**
- Create at `apps/mobile/src/services/OfflineStorage.js`
- Use `expo-sqlite` and `react-native-mmkv`

---

### Story 1.8: Model Version Check API

**As a** mobile app,
**I want** to check for model updates on startup,
**So that** I always have the latest prediction coefficients.

**Acceptance Criteria:**

**Given** an authenticated user session
**When** GET `/api/ai/models/versions` is called
**Then** it returns network_model_version, physics_constants_version, corridor_cache_version, last_updated

**And** mobile app compares to local versions and triggers download if newer

**Prerequisites:** Story 1.1

**Technical Notes:**
- Create at `apps/web/src/app/api/ai/models/versions/route.js`

---

### Story 1.9: Feature Flags Service

**As a** developer,
**I want** a feature flag system for safe AI feature rollout,
**So that** we can A/B test and gradually enable new capabilities.

**Acceptance Criteria:**

**Given** the `feature_flags` table exists
**When** I call `isInExperiment(userId, flagName)`
**Then** it returns true if user in allowlist OR hash within enabled_percentage

**And** default flags are seeded for ai_predictions_enabled, network_learning_enabled, new_fuel_model_v2

**Prerequisites:** Story 1.1

**Technical Notes:**
- Create at `apps/web/src/services/FeatureFlagService.js`

---

### Story 1.10: Driver Model Initialization

**As a** new user completing onboarding,
**I want** my driver model initialized with sensible defaults,
**So that** I get reasonable predictions even before completing any trips.

**Acceptance Criteria:**

**Given** a user completes onboarding with truck profile
**When** the onboarding is submitted
**Then** a `driver_models` record is created with default coefficients

**And** fuel-efficient truck configs get slight efficiency_factor bonus
**And** existing models are preserved on re-onboarding

**Prerequisites:** Stories 1.1, existing onboarding flow

**Technical Notes:**
- Extend existing onboarding API

---

## Epic 2: Load Analysis Core

**Epic Goal:** Users can input load details and receive AI-powered profitability predictions with confidence scores, recommendations, and explanations.

**FRs Covered:** FR-3.1 to FR-3.10, FR-8.1, FR-8.3, FR-8.4

**Technical Context:** Prediction API, route calculation, validation service, UI components

---

### Story 2.1: Load Input Form Component

**As a** truck driver,
**I want** a form to enter load details,
**So that** I can get a profitability prediction.

**Acceptance Criteria:**

**Given** I am on the Load Analysis page
**When** the page loads
**Then** I see form with Origin, Destination, Load weight, Rate offered, Truck selector

**And** form validates required fields and reasonable ranges
**And** real-time validation shows errors inline

**Prerequisites:** Epic 1 complete

**Technical Notes:**
- Create at `apps/web/src/components/AI/LoadInputForm.jsx`

---

### Story 2.2: Create Prediction API Endpoint

**As a** frontend application,
**I want** a POST endpoint to create predictions,
**So that** I can request AI analysis for loads.

**Acceptance Criteria:**

**Given** an authenticated user with valid session
**When** POST `/api/ai/predictions` is called with truck_id, origin, destination, load_weight_lbs, rate_offered
**Then** system validates, fetches route, loads models, generates prediction, stores in DB, returns response

**And** response includes prediction, breakdown, route, explanation, meta
**And** response time under 3 seconds

**Prerequisites:** Stories 1.1, 1.5, 1.6

**Technical Notes:**
- Create at `apps/web/src/app/api/ai/predictions/route.js`

---

### Story 2.3: Get Prediction by ID API

**As a** frontend application,
**I want** to fetch a previously created prediction,
**So that** I can display it after navigation or refresh.

**Acceptance Criteria:**

**Given** an authenticated user
**When** GET `/api/ai/predictions/{id}` is called
**Then** return the prediction if exists and belongs to user

**Prerequisites:** Story 2.2

**Technical Notes:**
- Create at `apps/web/src/app/api/ai/predictions/[id]/route.js`

---

### Story 2.4: Prediction Display Component

**As a** truck driver,
**I want** to see my prediction results clearly displayed,
**So that** I can make an informed decision.

**Acceptance Criteria:**

**Given** a prediction has been generated
**When** I view the results
**Then** I see profit headline, recommendation badge, confidence indicator, breakdown, explanations, route info

**Prerequisites:** Stories 2.2, 2.3

**Technical Notes:**
- Create at `apps/web/src/components/AI/PredictionDisplay.jsx`

---

### Story 2.5: Confidence Indicator Component

**As a** truck driver,
**I want** to understand how confident the AI is,
**So that** I know whether to trust the prediction.

**Acceptance Criteria:**

**Given** a confidence score (0.0 to 1.0)
**When** I view the ConfidenceIndicator
**Then** I see visual meter, percentage, color coding (green/yellow/orange/red), tooltip explanation

**Prerequisites:** None

**Technical Notes:**
- Create at `apps/web/src/components/AI/ConfidenceIndicator.jsx`

---

### Story 2.6: Load Analysis Page (Web)

**As a** truck driver,
**I want** a dedicated page for analyzing loads,
**So that** I can input details and see predictions.

**Acceptance Criteria:**

**Given** I am logged in
**When** I navigate to `/load-analysis`
**Then** I see LoadInputForm, results area, URL updates with prediction ID

**Prerequisites:** Stories 2.1, 2.2, 2.4

**Technical Notes:**
- Create at `apps/web/src/app/load-analysis/page.jsx`

---

### Story 2.7: usePrediction Hook

**As a** developer,
**I want** a React hook for prediction data,
**So that** components can easily fetch and manage prediction state.

**Acceptance Criteria:**

**Given** I call `usePrediction(predictionId)` or `useCreatePrediction()`
**Then** it returns data, isLoading, error, and mutation functions using TanStack Query

**Prerequisites:** Story 2.2

**Technical Notes:**
- Create at `apps/web/src/hooks/usePrediction.js`

---

### Story 2.8: What-If Scenario Adjustment

**As a** truck driver,
**I want** to adjust parameters and see how it affects profit,
**So that** I can negotiate better rates or decide on different loads.

**Acceptance Criteria:**

**Given** I have a prediction displayed
**When** I click "What If?" and adjust rate, weight, or fuel price
**Then** prediction recalculates in real-time showing delta from original

**Prerequisites:** Stories 2.4, 2.6

**Technical Notes:**
- Client-side recalculation using stored route data

---

### Story 2.9: Accept/Reject Load Actions

**As a** truck driver,
**I want** to quickly accept or reject a load recommendation,
**So that** my decision is recorded for learning.

**Acceptance Criteria:**

**Given** I have a prediction displayed
**When** I click "Accept Load" or "Pass"
**Then** user_decision and decision_at are updated, success toast shown, button state changes

**Prerequisites:** Stories 2.2, 2.6

**Technical Notes:**
- Create PATCH endpoint at `apps/web/src/app/api/ai/predictions/[id]/decision/route.js`

---

### Story 2.10: Input Validation Service

**As a** system,
**I want** to validate user inputs against physics constraints,
**So that** bad data doesn't corrupt predictions or learning.

**Acceptance Criteria:**

**Given** load input data
**When** I call `ValidationService.validateLoadInput(input)`
**Then** it checks weight (1k-80k), rate ($0.50-$10/mi), distance (10-3000mi), coordinates

**And** returns `{ valid, errors, warnings }`

**Prerequisites:** None

**Technical Notes:**
- Create at `apps/web/src/utils/ai/validation.js`

---

### Story 2.11: Cost Driver Highlights

**As a** truck driver,
**I want** to see what's driving my costs,
**So that** I understand why a load is profitable or not.

**Acceptance Criteria:**

**Given** a prediction with route analysis
**When** I view the cost breakdown
**Then** I see highlighted drivers: grade impact, long haul time, fuel prices, deadhead

**Prerequisites:** Story 2.4

**Technical Notes:**
- Extend PredictionDisplay component

---

### Story 2.12: Prediction Speed Optimization

**As a** truck driver,
**I want** predictions to complete quickly,
**So that** I don't wait around while considering loads.

**Acceptance Criteria:**

**Given** I submit a load analysis
**When** the system processes it
**Then** response time under 3 seconds with parallel operations and caching

**Prerequisites:** Story 2.2

**Technical Notes:**
- Use Promise.all, implement corridor cache

---

## Epic 3: Trip Completion & Learning Loop

**Epic Goal:** Users can record actual trip results, see how predictions compared to reality, and watch the AI learn and improve from their data over time.

**FRs Covered:** FR-5.1 to FR-5.7, FR-8.2

**Technical Context:** Completion API, variance calculation, model retraining, anomaly detection

---

### Story 3.1: Trip Completion Form Component

**As a** truck driver,
**I want** a form to enter my actual trip results,
**So that** the system can learn from real outcomes.

**Acceptance Criteria:**

**Given** I have an accepted load
**When** I navigate to complete the trip
**Then** I see pre-filled form with inputs for actual fuel, cost, revenue, time, notes, context tags

**Prerequisites:** Story 2.9

**Technical Notes:**
- Create at `apps/web/src/components/AI/TripCompletionForm.jsx`

---

### Story 3.2: Trip Completion API Endpoint

**As a** frontend application,
**I want** a POST endpoint to submit trip completions,
**So that** actual results are recorded and learning is triggered.

**Acceptance Criteria:**

**Given** an authenticated user
**When** POST `/api/ai/trips/complete` is called
**Then** system validates, calculates profit/variances, assigns quality score, creates record, triggers retraining

**And** returns actual_profit, predicted_profit, variance, learning_update

**Prerequisites:** Stories 2.2, 3.1

**Technical Notes:**
- Create at `apps/web/src/app/api/ai/trips/complete/route.js`

---

### Story 3.3: Variance Display Component

**As a** truck driver,
**I want** to see how my prediction compared to reality,
**So that** I understand how accurate the AI is for my trips.

**Acceptance Criteria:**

**Given** a completed trip
**When** I view the results
**Then** I see side-by-side predicted vs actual with color-coded variance and accuracy badge

**Prerequisites:** Story 3.2

**Technical Notes:**
- Create at `apps/web/src/components/AI/VarianceDisplay.jsx`

---

### Story 3.4: Driver Model Retraining Service

**As a** system,
**I want** to update driver coefficients after each completed trip,
**So that** predictions become more personalized over time.

**Acceptance Criteria:**

**Given** a new trip completion
**When** retraining runs
**Then** it calculates new efficiency_factor from last 20 trips, updates driver_models, increments version

**And** only retrains if 3+ trips and significant time/variance since last

**Prerequisites:** Stories 1.3, 3.2

**Technical Notes:**
- Extend PersonalizationEngine.retrain()

---

### Story 3.5: AI Learning Indicator

**As a** truck driver,
**I want** to see when the AI is learning from my data,
**So that** I feel confident the system is improving.

**Acceptance Criteria:**

**Given** I submit trip completion
**When** model is updating
**Then** I see animated "AI is learning..." indicator, then confirmation with new efficiency factor

**Prerequisites:** Story 3.4

**Technical Notes:**
- Add to TripCompletionForm response handling

---

### Story 3.6: Anomaly Detection & Data Quality

**As a** system,
**I want** to detect anomalous trip data,
**So that** bad data doesn't corrupt the learning model.

**Acceptance Criteria:**

**Given** trip completion submitted
**When** quality check runs
**Then** assigns data_quality_score (0-1), flags anomalies (impossible MPG, illegal speeds, rate variance)

**And** score < 0.5 sets flagged_for_review, excludes from training

**Prerequisites:** Story 3.2

**Technical Notes:**
- Implement in ValidationService or DataQualityService

---

### Story 3.7: Pending Completions List

**As a** truck driver,
**I want** to see loads I've accepted but not completed,
**So that** I remember to enter actual results.

**Acceptance Criteria:**

**Given** I have accepted loads without completions
**When** I view dashboard
**Then** I see "Pending Completions" with load summary, days since, "Complete Trip" button

**And** can dismiss/cancel if didn't take load

**Prerequisites:** Stories 2.9, 3.2

**Technical Notes:**
- Query load_analyses WHERE user_decision = 'ACCEPTED' AND no completion

---

### Story 3.8: Trip History View

**As a** truck driver,
**I want** to see my completed trip history,
**So that** I can review past performance and AI accuracy.

**Acceptance Criteria:**

**Given** I have completed trips
**When** I navigate to history
**Then** I see list with date, route, profit, accuracy, with filtering and pagination

**Prerequisites:** Story 3.2

**Technical Notes:**
- Create page or integrate into existing

---

## Epic 4: Network Intelligence

**Epic Goal:** Users benefit from anonymized collective intelligence across all TrukIQ drivers—seeing how many drivers ran similar routes and leveraging their aggregated experience for better predictions.

**FRs Covered:** FR-4.1 to FR-4.6

**Technical Context:** Anonymization service, k-anonymity, corridor aggregation, network blending

---

### Story 4.1: Anonymization Service

**As a** system,
**I want** to anonymize trip data before network contribution,
**So that** user privacy is protected while enabling collective learning.

**Acceptance Criteria:**

**Given** a completed trip
**When** I call `AnonymizationService.anonymize(tripCompletion, truck)`
**Then** it returns record with region (not coords), truck_class (not specific), weight_bucket, time_bucket, actual performance data

**And** removes user_id, truck_id, exact coordinates, timestamps, notes, rates

**Prerequisites:** Story 3.2

**Technical Notes:**
- Create at `apps/web/src/services/anonymization/AnonymizationService.js`

---

### Story 4.2: K-Anonymity Check

**As a** system,
**I want** to verify k-anonymity before contributing data,
**So that** individual trips cannot be re-identified.

**Acceptance Criteria:**

**Given** an anonymized trip ready for contribution
**When** I call `canContribute(anonymizedTrip)`
**Then** it returns true only if similar_count >= 5 in network pool

**And** trips not meeting threshold are held in pending queue

**Prerequisites:** Story 4.1

**Technical Notes:**
- k=5 is industry standard for location data

---

### Story 4.3: Network Contribution API

**As a** system,
**I want** an endpoint to contribute anonymized data to the network pool,
**So that** collective intelligence grows over time.

**Acceptance Criteria:**

**Given** a trip passes k-anonymity check
**When** contribution is triggered
**Then** it validates quality, inserts into network_trip_pool, marks trip as contributed, triggers aggregation

**And** respects user opt-out preference

**Prerequisites:** Stories 4.1, 4.2, 3.2

**Technical Notes:**
- Create at `apps/web/src/app/api/ai/network/contribute/route.js`

---

### Story 4.4: Corridor Stats Aggregation

**As a** system,
**I want** to aggregate network data into corridor statistics,
**So that** predictions can quickly access summarized intelligence.

**Acceptance Criteria:**

**Given** new data in network_trip_pool
**When** aggregation runs
**Then** it updates network_corridor_stats with trip_count, avg_mpg, std_dev, stats_by_class, seasonal_factors, data_density

**Prerequisites:** Story 4.3

**Technical Notes:**
- Can run as trigger or scheduled job

---

### Story 4.5: Get Corridor Stats API

**As a** frontend application,
**I want** to fetch network intelligence for a corridor,
**So that** I can display it to users.

**Acceptance Criteria:**

**Given** an authenticated user
**When** GET `/api/ai/network/corridors?origin_region=X&destination_region=Y`
**Then** return corridor stats, by_truck_class, seasonal_factors, data_density

**Prerequisites:** Story 4.4

**Technical Notes:**
- Create at `apps/web/src/app/api/ai/network/corridors/route.js`

---

### Story 4.6: Network Insights Display Component

**As a** truck driver,
**I want** to see network intelligence for my route,
**So that** I understand how my prediction compares to other drivers.

**Acceptance Criteria:**

**Given** a prediction with network data
**When** I view prediction
**Then** I see "X drivers have run this route", average MPG, comparison, data density indicator

**Prerequisites:** Stories 4.5, 2.4

**Technical Notes:**
- Create at `apps/web/src/components/AI/NetworkInsightsCard.jsx`

---

### Story 4.7: Network Blending in Predictions

**As a** system,
**I want** predictions to automatically blend network intelligence,
**So that** users benefit from collective data without extra steps.

**Acceptance Criteria:**

**Given** LocalInferenceEngine generating prediction
**When** network cache has corridor stats
**Then** NetworkBlender is called with transparent blend_weights in response

**Prerequisites:** Stories 1.4, 4.5

**Technical Notes:**
- Enhances existing LocalInferenceEngine

---

### Story 4.8: Network Contribution Opt-Out

**As a** truck driver,
**I want** to control whether my data contributes to the network,
**So that** I have privacy choices.

**Acceptance Criteria:**

**Given** I am in settings
**When** I toggle "Contribute to Network Intelligence"
**Then** future trips respect preference, I still receive insights read-only

**Prerequisites:** Story 4.3

**Technical Notes:**
- Add to existing settings page

---

## Epic 5: Intelligent Feed Experience

**Epic Goal:** Users get a mobile-first feed of load recommendations they can quickly swipe through, with push notifications for high-value opportunities.

**FRs Covered:** FR-7.1 to FR-7.7

**Technical Context:** Feed API, swipeable cards, Expo Push notifications, preferences

---

### Story 5.1: Feed Page (Web)

**As a** truck driver,
**I want** a dedicated feed page showing load recommendations,
**So that** I can quickly browse opportunities.

**Acceptance Criteria:**

**Given** I am logged in
**When** I navigate to `/feed`
**Then** I see recommendation cards sorted by relevance with filter/sort options

**Prerequisites:** Epic 2

**Technical Notes:**
- Create at `apps/web/src/app/feed/page.jsx`

---

### Story 5.2: Feed API Endpoint

**As a** frontend application,
**I want** an API to fetch personalized feed items,
**So that** the feed shows relevant recommendations.

**Acceptance Criteria:**

**Given** an authenticated user
**When** GET `/api/ai/feed` is called
**Then** return paginated items prioritized by location, confidence, profit, recency

**Prerequisites:** Story 2.2

**Technical Notes:**
- Create at `apps/web/src/app/api/ai/feed/route.js`

---

### Story 5.3: Feed Card Component

**As a** truck driver,
**I want** compact, scannable feed cards,
**So that** I can quickly evaluate loads.

**Acceptance Criteria:**

**Given** a feed item
**When** rendered
**Then** I see route, distance, profit, recommendation, confidence in compact layout

**Prerequisites:** Story 5.1

**Technical Notes:**
- Create at `apps/web/src/components/AI/FeedCard.jsx`

---

### Story 5.4: Swipeable Feed (Mobile)

**As a** mobile user,
**I want** to swipe cards to quickly accept or dismiss,
**So that** I can efficiently process recommendations.

**Acceptance Criteria:**

**Given** I am viewing feed on mobile
**When** I swipe RIGHT → Accept, LEFT → Pass, UP → Expand details
**And** haptic feedback, undo option for 3 seconds

**Prerequisites:** Stories 5.1, 5.3

**Technical Notes:**
- Create at `apps/mobile/src/components/AI/SwipeableLoadCard.jsx`

---

### Story 5.5: Mobile Feed Tab

**As a** mobile user,
**I want** a Feed tab in the app navigation,
**So that** I can quickly access recommendations.

**Acceptance Criteria:**

**Given** I open the app
**When** I tap "Feed" tab
**Then** I see intelligent feed with badge count, pull-to-refresh, infinite scroll

**Prerequisites:** Stories 5.2, 5.4

**Technical Notes:**
- Create at `apps/mobile/src/app/(tabs)/feed.jsx`

---

### Story 5.6: Push Notification Setup

**As a** mobile user,
**I want** to receive push notifications for profitable loads,
**So that** I don't miss good opportunities.

**Acceptance Criteria:**

**Given** first app open
**When** prompted for permissions
**Then** explanation shown, token saved on grant, graceful handling on deny

**Prerequisites:** Story 1.1

**Technical Notes:**
- Use `expo-notifications`

---

### Story 5.7: Send Push Notification Service

**As a** system,
**I want** to send push notifications for profitable loads,
**So that** users are alerted to opportunities.

**Acceptance Criteria:**

**Given** new prediction with profit > threshold, confidence > 0.7, recommendation = "TAKE"
**When** checking notification conditions
**Then** send push respecting enabled preference and quiet hours

**Prerequisites:** Stories 5.6, 2.2

**Technical Notes:**
- Use `expo-server-sdk` on backend

---

### Story 5.8: Notification Preferences

**As a** truck driver,
**I want** to control my notification settings,
**So that** I only get alerts I want.

**Acceptance Criteria:**

**Given** I am in settings
**When** I view notification preferences
**Then** I can configure enabled, min_profit threshold, quiet hours, sound

**Prerequisites:** Story 5.6

**Technical Notes:**
- Add to existing settings page

---

### Story 5.9: Feed Loading States

**As a** truck driver,
**I want** smooth loading experiences,
**So that** the app feels responsive.

**Acceptance Criteria:**

**Given** feed is loading
**When** I view feed page
**Then** I see skeleton cards with shimmer, error state with retry, empty state

**Prerequisites:** Story 5.3

**Technical Notes:**
- Create skeleton variant of FeedCard

---

## Epic 6: Profit Tracking Dashboard

**Epic Goal:** Users can see their weekly/monthly profit trends, compare AI-suggested loads vs. their own choices, and quantify the value TrukIQ delivers to their business.

**FRs Covered:** FR-6.1 to FR-6.8

**Technical Context:** Profit aggregation APIs, trend charts, AI impact calculations, export

---

### Story 6.1: Profit Dashboard Page (Web)

**As a** truck driver,
**I want** a dedicated profit tracking dashboard,
**So that** I can see my earnings and AI impact at a glance.

**Acceptance Criteria:**

**Given** I am logged in
**When** I navigate to `/profit`
**Then** I see summary cards, trend chart, recent trips, filters

**Prerequisites:** Epic 3

**Technical Notes:**
- Create at `apps/web/src/app/profit/page.jsx`

---

### Story 6.2: Profit Summary API

**As a** frontend application,
**I want** an API for profit summary data,
**So that** I can display aggregated profit metrics.

**Acceptance Criteria:**

**Given** an authenticated user
**When** GET `/api/ai/profit/summary` is called
**Then** return this_week, this_month, ai_impact, baseline_comparison data

**Prerequisites:** Stories 3.2, 2.9

**Technical Notes:**
- Create at `apps/web/src/app/api/ai/profit/summary/route.js`

---

### Story 6.3: Profit Trend Chart

**As a** truck driver,
**I want** to see my profit trend over time,
**So that** I can track my business performance.

**Acceptance Criteria:**

**Given** I have completed trips
**When** I view profit chart
**Then** I see line/bar chart with toggle for daily/weekly/monthly view

**Prerequisites:** Story 6.2

**Technical Notes:**
- Use existing Recharts integration

---

### Story 6.4: Profit Trend API

**As a** frontend application,
**I want** time-series profit data,
**So that** I can render trend charts.

**Acceptance Criteria:**

**Given** an authenticated user
**When** GET `/api/ai/profit/trend?granularity=week&periods=12`
**Then** return array of periods with profit, revenue, fuel_cost, trip_count

**Prerequisites:** Story 3.2

**Technical Notes:**
- Create at `apps/web/src/app/api/ai/profit/trend/route.js`

---

### Story 6.5: AI vs My Decisions Comparison

**As a** truck driver,
**I want** to see how AI-suggested loads compare to my own choices,
**So that** I understand when to trust the AI.

**Acceptance Criteria:**

**Given** I have loads with decisions
**When** I view comparison
**Then** I see loads WITH AI vs AGAINST AI with count, avg profit, total profit

**Prerequisites:** Stories 2.9, 3.2

**Technical Notes:**
- Join load_analyses with trip_completions

---

### Story 6.6: Money Saved / Money Left Calculations

**As a** truck driver,
**I want** to see money I saved by following AI and money I missed,
**So that** I understand the AI's value.

**Acceptance Criteria:**

**Given** completed and rejected loads
**When** calculating AI impact
**Then** Money Saved = sum of predicted_loss for avoided bad loads, Money Left = sum of predicted_profit for rejected good loads

**Prerequisites:** Stories 2.9, 6.2

**Technical Notes:**
- Query where recommendation != user_decision

---

### Story 6.7: Route Profitability History

**As a** truck driver,
**I want** to see which routes are most profitable for me,
**So that** I can prioritize certain corridors.

**Acceptance Criteria:**

**Given** multiple completed trips
**When** I view route profitability
**Then** I see table with route, trips, avg profit, total, trend, sortable

**Prerequisites:** Story 3.2

**Technical Notes:**
- Group by corridor_id

---

### Story 6.8: Export Profit Reports

**As a** truck driver,
**I want** to export my profit data,
**So that** I can use it for taxes or business planning.

**Acceptance Criteria:**

**Given** I am on profit dashboard
**When** I click Export
**Then** I can choose PDF (formatted report) or CSV (raw data) with date range selection

**Prerequisites:** Stories 6.1, 6.2

**Technical Notes:**
- Use react-pdf or server-side generation

---

### Story 6.9: Time to First Win Tracker

**As a** new user,
**I want** to see my "Time to First Win" milestone,
**So that** I know when I've experienced AI value.

**Acceptance Criteria:**

**Given** I am a new user
**When** I view dashboard
**Then** I see progress widget before first win, celebration after, then cumulative value

**Prerequisites:** Stories 3.2, 6.2

**Technical Notes:**
- Track milestone in user metadata

---

### Story 6.10: Mobile Profit Tab

**As a** mobile user,
**I want** a Profit tab in the app,
**So that** I can check earnings on the go.

**Acceptance Criteria:**

**Given** I open the app
**When** I tap "Profit" tab
**Then** I see mobile-optimized summary, simplified chart, quick stats

**Prerequisites:** Stories 6.1, 6.2

**Technical Notes:**
- Create at `apps/mobile/src/app/(tabs)/profit.jsx`

---

## FR Coverage Matrix

| FR | Description | Epic | Story |
|----|-------------|------|-------|
| FR-1.1 | Sign up with email/password | - | Existing |
| FR-1.2 | Complete onboarding | 1 | 1.10 |
| FR-1.3 | Set baseline costs | - | Existing |
| FR-1.4 | Import telemetry | - | Deferred |
| FR-1.5 | Detect first-time users | 1 | 1.10 |
| FR-2.1 | Create truck profiles | - | Existing |
| FR-2.2 | Edit truck profiles | - | Existing |
| FR-2.3 | Set per-truck costs | - | Existing |
| FR-2.4 | Delete truck profiles | - | Existing |
| FR-2.5 | Validate specs | 2 | 2.10 |
| FR-3.1 | Input load details | 2 | 2.1, 2.6 |
| FR-3.2 | Calculate route profile | 1, 2 | 1.6, 2.2 |
| FR-3.3 | Predict fuel consumption | 2 | 2.2 |
| FR-3.4 | Estimate trip duration | 2 | 2.2 |
| FR-3.5 | Calculate profit/loss | 2 | 2.2 |
| FR-3.6 | View AI recommendation | 2 | 2.2, 2.3, 2.4 |
| FR-3.7 | What-if scenarios | 2 | 2.8 |
| FR-3.8 | Highlight cost drivers | 2 | 2.4, 2.11 |
| FR-3.9 | Accept/reject one tap | 2 | 2.9 |
| FR-3.10 | Predictions < 3 seconds | 2 | 2.12 |
| FR-4.1 | Anonymize trip data | 4 | 4.1, 4.2, 4.3, 4.8 |
| FR-4.2 | Retrieve route insights | 4 | 4.5 |
| FR-4.3 | Display confidence | 4 | 4.5, 4.6 |
| FR-4.4 | View driver count | 4 | 4.6 |
| FR-4.5 | Identify thin data | 4 | 4.4 |
| FR-4.6 | Blend network/personal | 4 | 4.7 |
| FR-5.1 | Mark load completed | 3 | 3.2, 3.7 |
| FR-5.2 | Enter actual results | 3 | 3.1 |
| FR-5.3 | Compare predicted/actual | 3 | 3.2, 3.3, 3.8 |
| FR-5.4 | Auto-adjust model | 3 | 3.4 |
| FR-5.5 | Add context notes | 3 | 3.1 |
| FR-5.6 | Detect anomalies | 3 | 3.6 |
| FR-5.7 | Show learning indicator | 3 | 3.5 |
| FR-6.1 | Weekly profit summary | 6 | 6.1, 6.2, 6.10 |
| FR-6.2 | Profit trend | 6 | 6.3, 6.4 |
| FR-6.3 | Compare AI vs choices | 6 | 6.2, 6.5 |
| FR-6.4 | Money left on table | 6 | 6.6 |
| FR-6.5 | Money saved | 6 | 6.6 |
| FR-6.6 | Per-route profitability | 6 | 6.7 |
| FR-6.7 | Export reports | 6 | 6.8 |
| FR-6.8 | Time to First Win | 6 | 6.9 |
| FR-7.1 | Mobile-first feed | 5 | 5.1, 5.5 |
| FR-7.2 | Prioritize by relevance | 5 | 5.2 |
| FR-7.3 | Swipe accept/reject | 5 | 5.4 |
| FR-7.4 | Tap for details | 5 | 5.3 |
| FR-7.5 | Push notifications | 5 | 5.6, 5.7 |
| FR-7.6 | Notification preferences | 5 | 5.8 |
| FR-7.7 | Loading skeleton | 5 | 5.9 |
| FR-8.1 | Validate physics constraints | 2 | 2.10 |
| FR-8.2 | Flag suspicious data | 3 | 3.6 |
| FR-8.3 | Confidence scores | 2 | 2.5 |
| FR-8.4 | Request clarification | 2 | 2.10 |
| FR-8.5 | Data audit trail | 1 | 1.1 |
| FR-9.1 | Edge inference <100ms | 1 | 1.2, 1.5, 1.7 |
| FR-9.2 | Sync to cloud | 1 | 1.7 |
| FR-9.3 | Update local models | 1 | 1.8 |
| FR-9.4 | Fallback cold start | 1 | 1.3, 1.4 |
| FR-9.5 | Track accuracy metrics | 1 | 1.5 |
| FR-9.6 | A/B test improvements | 1 | 1.9 |

---

## Summary

| Metric | Value |
|--------|-------|
| **Total Epics** | 6 |
| **Total Stories** | 57 |
| **FRs Covered** | 44/45 (98%) |
| **FRs Deferred** | 1 (FR-1.4) |
| **FRs via Existing** | 6 |

### Implementation Order

1. **Epic 1: Foundation** - Must complete first
2. **Epic 2: Load Analysis** - Core user value
3. **Epic 3: Trip Completion** - Enables learning loop
4. **Epic 4: Network Intelligence** - Requires completions
5. **Epic 5: Intelligent Feed** - Can parallel with Epic 3
6. **Epic 6: Profit Tracking** - Requires completions

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-11-26 | BMAD Epic Workflow | Initial epic breakdown |

---

*Generated by BMAD Epic & Story Creation Workflow*
*For implementation: Use stories as work items, reference Architecture for technical details*
