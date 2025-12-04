# TrukIQ Phase 2 - ELD & Fuel Card Integration
## Epic & Story Breakdown

| Field | Value |
|-------|-------|
| **Version** | 1.0 |
| **Date** | 2025-12-03 |
| **Author** | BMAD Epic Workflow |
| **Status** | Ready for Implementation |
| **Total Epics** | 3 (Epic 7, 8, 9) |
| **Total Stories** | 30 |
| **Depends On** | Phase 1 Epics 1-6 |

---

## Overview

This document provides the epic and story breakdown for Phase 2: ELD & Fuel Card Integration, extending the requirements from the [Phase 2 PRD](./prd-phase2-eld-fuelcards.md).

### Epic Summary

| Epic | Title | Stories | User Value |
|------|-------|---------|------------|
| 7 | ELD Integration | 12 | Users connect ELD for automatic telemetry capture |
| 8 | Fuel Card Integration | 10 | Users connect fuel cards for automatic transaction import |
| 9 | Auto-Completion & Enhanced Learning | 8 | Zero-entry trip tracking and improved predictions |

### Epic Dependency Graph

```
Phase 1 Epics (1-6)
        │
        ▼
┌───────────────────────────────────────┐
│  Epic 7: ELD Integration              │
│  Epic 8: Fuel Card Integration        │
│  (Can be developed in parallel)       │
└───────────────┬───────────────────────┘
                │
                ▼
┌───────────────────────────────────────┐
│  Epic 9: Auto-Completion & Learning   │
│  (Requires 7 & 8)                     │
└───────────────────────────────────────┘
```

---

## Epic 7: ELD Integration

**Epic Goal:** Users can connect their ELD device (Samsara or Motive) to TrukIQ, enabling automatic capture of real-time telemetry data including GPS location, fuel levels, and trip information.

**FRs Covered:** FR-7.1 to FR-7.14

**Technical Context:** OAuth 2.0 flows, provider adapters, webhook receivers, background sync jobs

---

### Story 7.1: Database Schema for ELD Integration

**As a** developer,
**I want** the ELD integration database tables created,
**So that** ELD connections, vehicles, and telemetry can be stored.

**Acceptance Criteria:**

**Given** the existing Neon PostgreSQL database
**When** I run the Phase 2 migration
**Then** the following tables are created:
- `eld_connections` with OAuth tokens (encrypted), provider, status
- `eld_vehicles` with provider vehicle mapping to truck_profiles
- `eld_telemetry_logs` with GPS, fuel %, engine data
- `eld_trips` with detected trip start/end data
- `integration_sync_logs` for debugging

**And** all indexes are created for performance
**And** migration is idempotent

**Prerequisites:** Phase 1 Epic 1 complete

**Technical Notes:**
- Use existing `sql` utility from `@/app/api/utils/sql`
- OAuth tokens must be encrypted using AES-256
- Reference: Phase 2 PRD "Database Schema Additions"

---

### Story 7.2: ELD Provider Adapter Pattern

**As a** developer,
**I want** a provider adapter pattern for ELD integrations,
**So that** we can support multiple ELD providers with a consistent interface.

**Acceptance Criteria:**

**Given** I need to integrate with an ELD provider
**When** I create a provider adapter
**Then** it implements the standard interface:
- `getVehicles(connection)` → array of vehicles
- `getVehicleStats(vehicleId, startTime, endTime)` → telemetry data
- `getTripEvents(vehicleId, startTime, endTime)` → trip events
- `handleWebhook(payload)` → process incoming webhook

**And** base class provides common error handling and retry logic
**And** provider-specific adapters extend base class

**Prerequisites:** Story 7.1

**Technical Notes:**
- Create at `apps/web/src/services/integrations/ELDAdapter.js`
- Create `SamsaraAdapter.js` and `MotiveAdapter.js`

---

### Story 7.3: Samsara OAuth Connection Flow

**As a** truck driver with Samsara ELD,
**I want** to connect my Samsara account to TrukIQ,
**So that** my trip data syncs automatically.

**Acceptance Criteria:**

**Given** I am logged into TrukIQ
**When** I click "Connect ELD" and select "Samsara"
**Then** I am redirected to Samsara's OAuth login page
**And** after granting permissions, I am redirected back to TrukIQ
**And** I see "Connected to Samsara" with my organization name
**And** my connection is stored in `eld_connections`

**And** required OAuth scopes are requested:
- `vehicles:read`
- `vehicle_stats:read`
- `eld_compliance:read`

**Prerequisites:** Stories 7.1, 7.2

**Technical Notes:**
- Create OAuth endpoints at `apps/web/src/app/api/integrations/samsara/`
- Store tokens encrypted, never log tokens
- Use PKCE flow for security

---

### Story 7.4: Samsara OAuth Callback & Token Storage

**As a** system,
**I want** to securely handle Samsara OAuth callbacks,
**So that** user connections are stored securely.

**Acceptance Criteria:**

**Given** user completes Samsara OAuth flow
**When** Samsara redirects to callback URL with auth code
**Then** system exchanges code for access + refresh tokens
**And** tokens are encrypted with AES-256 before storage
**And** connection record is created in `eld_connections`
**And** initial vehicle sync is triggered

**And** handles error cases:
- User denies permissions → show friendly error
- Invalid state parameter → reject request
- Token exchange fails → show retry option

**Prerequisites:** Story 7.3

**Technical Notes:**
- Create at `apps/web/src/app/api/integrations/samsara/callback/route.js`
- Use crypto module for AES-256 encryption

---

### Story 7.5: ELD Connection Management UI

**As a** truck driver,
**I want** to view and manage my ELD connections,
**So that** I can see status, disconnect, or reconnect.

**Acceptance Criteria:**

**Given** I am on the Settings page
**When** I navigate to "Integrations" section
**Then** I see my ELD connections with:
- Provider name and logo
- Connection status (Active, Error, Disconnected)
- Last sync time
- Connected vehicles count
- "Disconnect" button

**And** clicking "Disconnect" prompts confirmation
**And** disconnecting removes tokens but preserves historical data

**Prerequisites:** Stories 7.3, 7.4

**Technical Notes:**
- Create at `apps/web/src/components/Settings/ELDConnectionCard.jsx`
- Add to existing Settings page

---

### Story 7.6: ELD Vehicle Sync & Mapping

**As a** truck driver with connected ELD,
**I want** to map ELD vehicles to my TrukIQ truck profiles,
**So that** telemetry goes to the right truck.

**Acceptance Criteria:**

**Given** I have connected my ELD account
**When** vehicles are synced from the provider
**Then** I see a list of ELD vehicles with:
- Vehicle name, VIN, make/model
- Dropdown to map to TrukIQ truck profile
- "Create New Truck" option if no match

**And** mapped vehicles start receiving telemetry
**And** unmapped vehicles are listed but not synced

**Prerequisites:** Story 7.4

**Technical Notes:**
- Create at `apps/web/src/components/Settings/ELDVehicleMapping.jsx`
- Auto-match by VIN if possible

---

### Story 7.7: Samsara Telemetry Sync Service

**As a** system,
**I want** to periodically sync telemetry data from Samsara,
**So that** we have up-to-date vehicle stats.

**Acceptance Criteria:**

**Given** a user has an active Samsara connection
**When** sync job runs (every 5 minutes)
**Then** for each mapped vehicle:
- Fetch latest stats using Feed endpoint
- Store in `eld_telemetry_logs`
- Update `last_sync_at` on connection

**And** sync handles pagination for large data sets
**And** sync respects Samsara rate limits (5 req/sec)
**And** sync errors are logged to `integration_sync_logs`

**Prerequisites:** Stories 7.2, 7.6

**Technical Notes:**
- Create at `apps/web/src/services/integrations/SamsaraSyncService.js`
- Use Samsara's Feed endpoint for efficient incremental sync

---

### Story 7.8: ELD Trip Detection

**As a** system,
**I want** to automatically detect trips from telemetry data,
**So that** users don't have to manually log trips.

**Acceptance Criteria:**

**Given** telemetry data is being synced
**When** engine state changes from OFF to ON
**Then** create new `eld_trips` record with start time/location/odometer

**When** engine state changes from ON to OFF for >15 minutes
**Then** mark trip as completed with end time/location/odometer
**And** calculate total miles (end_odometer - start_odometer)
**And** calculate fuel used from fuel % change and tank capacity

**Prerequisites:** Story 7.7

**Technical Notes:**
- Create at `apps/web/src/services/integrations/TripDetectionService.js`
- Handle edge cases: short stops, idle time, key-on-engine-off

---

### Story 7.9: Motive OAuth Connection Flow

**As a** truck driver with Motive ELD,
**I want** to connect my Motive account to TrukIQ,
**So that** my trip data syncs automatically.

**Acceptance Criteria:**

**Given** I am logged into TrukIQ
**When** I click "Connect ELD" and select "Motive"
**Then** I am redirected to Motive's OAuth login page
**And** after granting permissions, I am redirected back
**And** I see "Connected to Motive" confirmation

**Prerequisites:** Stories 7.1, 7.2

**Technical Notes:**
- Create OAuth endpoints at `apps/web/src/app/api/integrations/motive/`
- Follow Motive OAuth documentation

---

### Story 7.10: Motive Adapter Implementation

**As a** developer,
**I want** a Motive-specific adapter,
**So that** we can sync data from Motive ELD.

**Acceptance Criteria:**

**Given** the ELDAdapter base class
**When** I implement MotiveAdapter
**Then** it correctly translates Motive API responses to standard format
**And** handles Motive-specific authentication (token refresh)
**And** implements webhook handler for Motive events

**Prerequisites:** Stories 7.2, 7.9

**Technical Notes:**
- Create at `apps/web/src/services/integrations/MotiveAdapter.js`
- Map Motive data structures to standard format

---

### Story 7.11: Samsara Webhook Receiver

**As a** system,
**I want** to receive real-time webhooks from Samsara,
**So that** we can react to events faster than polling.

**Acceptance Criteria:**

**Given** Samsara sends a webhook
**When** POST `/api/integrations/samsara/webhook` is called
**Then** validate webhook signature
**And** process event type:
- `vehicleTrip.started` → create eld_trip
- `vehicleTrip.ended` → complete eld_trip
- `vehicle.updated` → refresh vehicle data

**And** acknowledge webhook quickly (async processing)

**Prerequisites:** Story 7.7

**Technical Notes:**
- Create at `apps/web/src/app/api/integrations/samsara/webhook/route.js`
- Use background processing for heavy operations

---

### Story 7.12: OAuth Token Refresh Service

**As a** system,
**I want** to automatically refresh expiring OAuth tokens,
**So that** connections don't break unexpectedly.

**Acceptance Criteria:**

**Given** an ELD connection with tokens
**When** access token is within 1 hour of expiration
**Then** use refresh token to get new access token
**And** update encrypted tokens in database
**And** log refresh to sync log

**When** refresh fails (e.g., user revoked access)
**Then** mark connection status as 'error'
**And** notify user via email/push that reconnection needed

**Prerequisites:** Stories 7.4, 7.9

**Technical Notes:**
- Create at `apps/web/src/services/integrations/TokenRefreshService.js`
- Run as scheduled job every 30 minutes

---

## Epic 8: Fuel Card Integration

**Epic Goal:** Users can connect their fuel card accounts to TrukIQ, enabling automatic import of fuel transactions with actual gallons, prices, and locations.

**FRs Covered:** FR-8.1 to FR-8.11

**Technical Context:** API key authentication, transaction sync, matching algorithms

---

### Story 8.1: Database Schema for Fuel Card Integration

**As a** developer,
**I want** the fuel card integration database tables created,
**So that** fuel card connections and transactions can be stored.

**Acceptance Criteria:**

**Given** the existing database
**When** I run the Phase 2 migration
**Then** the following tables are created:
- `fuel_card_connections` with provider, encrypted credentials
- `fuel_transactions` with gallons, price, location, time

**And** indexes on transaction_time and eld_trip_id

**Prerequisites:** Story 7.1 (can be in same migration)

**Technical Notes:**
- Reference: Phase 2 PRD "Database Schema Additions"

---

### Story 8.2: Fuel Card Provider Adapter Pattern

**As a** developer,
**I want** a provider adapter pattern for fuel card integrations,
**So that** we can support multiple fuel card providers.

**Acceptance Criteria:**

**Given** I need to integrate with a fuel card provider
**When** I create a provider adapter
**Then** it implements the standard interface:
- `validateCredentials(credentials)` → boolean
- `getTransactions(startTime, endTime)` → array of transactions
- `getAccountInfo()` → account details

**Prerequisites:** Story 8.1

**Technical Notes:**
- Create at `apps/web/src/services/integrations/FuelCardAdapter.js`
- Create `WEXAdapter.js` initially

---

### Story 8.3: WEX/EFS Connection Flow

**As a** truck driver with WEX/EFS fuel card,
**I want** to connect my fuel card account to TrukIQ,
**So that** my fuel purchases are tracked automatically.

**Acceptance Criteria:**

**Given** I am on the Integrations settings
**When** I click "Connect Fuel Card" and select "WEX/EFS"
**Then** I see form requesting:
- Account number or API credentials
- Card number (last 4 for verification)

**When** I submit valid credentials
**Then** credentials are validated against WEX API
**And** connection is stored (encrypted)
**And** historical transactions are imported (last 30 days)

**Prerequisites:** Story 8.2

**Technical Notes:**
- Create at `apps/web/src/app/api/integrations/wex/connect/route.js`
- Follow WEX Developer Portal documentation

---

### Story 8.4: Fuel Card Connection Management UI

**As a** truck driver,
**I want** to view and manage my fuel card connections,
**So that** I can see status and disconnect if needed.

**Acceptance Criteria:**

**Given** I am on the Settings > Integrations page
**When** I view fuel card section
**Then** I see my connections with:
- Provider name and logo
- Account number (masked)
- Connection status
- Last sync time
- Transaction count
- "Disconnect" button

**Prerequisites:** Story 8.3

**Technical Notes:**
- Create at `apps/web/src/components/Settings/FuelCardConnectionCard.jsx`

---

### Story 8.5: Fuel Transaction Sync Service

**As a** system,
**I want** to periodically sync fuel transactions,
**So that** we have up-to-date purchase data.

**Acceptance Criteria:**

**Given** a user has an active fuel card connection
**When** sync job runs (every 15 minutes)
**Then** fetch new transactions since last sync
**And** store in `fuel_transactions` (deduplicate by provider_transaction_id)
**And** update `last_sync_at` on connection

**And** handles pagination for large transaction sets
**And** errors are logged to `integration_sync_logs`

**Prerequisites:** Story 8.3

**Technical Notes:**
- Create at `apps/web/src/services/integrations/FuelCardSyncService.js`

---

### Story 8.6: Fuel Transaction List View

**As a** truck driver,
**I want** to view my imported fuel transactions,
**So that** I can see my fuel purchase history.

**Acceptance Criteria:**

**Given** I have fuel card transactions imported
**When** I navigate to fuel history (e.g., `/fuel/transactions`)
**Then** I see list with:
- Date/time
- Location (station name)
- Gallons
- Price per gallon
- Total amount
- Matched trip (if linked)

**And** can filter by date range, truck, location
**And** can sort by any column

**Prerequisites:** Story 8.5

**Technical Notes:**
- Create at `apps/web/src/app/fuel/transactions/page.jsx`

---

### Story 8.7: Fuel Transaction to Trip Matching Service

**As a** system,
**I want** to automatically match fuel transactions to ELD trips,
**So that** actual fuel costs are linked to trips.

**Acceptance Criteria:**

**Given** a new fuel transaction is imported
**When** matching algorithm runs
**Then** find ELD trips where:
- Transaction time is within trip start/end ± 30 minutes
- Transaction location is within 10 miles of trip route
- Vehicle matches (via card assignment or truck profile)

**And** if match found, link transaction to trip
**And** if multiple matches, pick closest by time
**And** if no match, leave unlinked (for manual matching)

**Prerequisites:** Stories 7.8, 8.5

**Technical Notes:**
- Create at `apps/web/src/services/integrations/TransactionMatcherService.js`
- Use PostGIS or simple distance calculation for location matching

---

### Story 8.8: Manual Transaction Matching UI

**As a** truck driver,
**I want** to manually match unlinked fuel transactions to trips,
**So that** my data is complete even when auto-match fails.

**Acceptance Criteria:**

**Given** I have unmatched fuel transactions
**When** I view transaction details
**Then** I see "Match to Trip" button
**And** clicking shows list of recent trips to select from
**And** selecting a trip links the transaction

**And** can also "Ignore" if transaction is personal purchase

**Prerequisites:** Story 8.7

**Technical Notes:**
- Add to FuelTransactionList component

---

### Story 8.9: Comdata Connection Flow

**As a** truck driver with Comdata fuel card,
**I want** to connect my Comdata account to TrukIQ,
**So that** my fuel purchases are tracked automatically.

**Acceptance Criteria:**

**Given** I am on the Integrations settings
**When** I click "Connect Fuel Card" and select "Comdata"
**Then** I see appropriate authentication flow
**And** connection is stored and transactions sync

**Prerequisites:** Story 8.2

**Technical Notes:**
- Create at `apps/web/src/app/api/integrations/comdata/`
- May require different auth method than WEX

---

### Story 8.10: Fuel Card Dashboard Widget

**As a** truck driver,
**I want** to see fuel card summary on my dashboard,
**So that** I have quick visibility into fuel spending.

**Acceptance Criteria:**

**Given** I have connected fuel cards
**When** I view the dashboard
**Then** I see widget with:
- Total fuel spend (this week/month)
- Average price per gallon
- Total gallons
- Savings from discounts (if available)
- Link to full transaction list

**Prerequisites:** Story 8.5

**Technical Notes:**
- Create at `apps/web/src/components/Dashboard/FuelCardWidget.jsx`

---

## Epic 9: Auto-Completion & Enhanced Learning

**Epic Goal:** Combine ELD telemetry and fuel card data to automatically complete trips without manual entry, and use this high-quality data to improve prediction accuracy.

**FRs Covered:** FR-9.1 to FR-9.10

**Technical Context:** Trip lifecycle management, data quality scoring, model training improvements

---

### Story 9.1: Auto Trip Completion from ELD Data

**As a** system,
**I want** to automatically create trip completions from ELD data,
**So that** users don't have to manually enter trip results.

**Acceptance Criteria:**

**Given** an ELD trip is marked as completed
**When** auto-completion runs
**Then** create `trip_completions` record with:
- `actual_fuel_gallons` from ELD calculation
- `actual_miles` from odometer difference
- `actual_hours` from trip duration
- `data_source` = 'eld_auto'
- `data_quality_score` = 0.95 (high confidence)

**And** link to `eld_trip_id`
**And** link to `load_analysis_id` if trip was from a prediction

**Prerequisites:** Stories 7.8, Epic 3

**Technical Notes:**
- Extend `apps/web/src/app/api/ai/trips/complete/route.js`
- Create auto-completion service

---

### Story 9.2: Merge Fuel Card Data into Trip Completion

**As a** system,
**I want** to include matched fuel transactions in trip completions,
**So that** actual fuel costs are captured accurately.

**Acceptance Criteria:**

**Given** an ELD trip has matched fuel transactions
**When** auto-completion runs
**Then** include in trip completion:
- `actual_fuel_cost` = sum of matched transaction totals
- `actual_fuel_price_per_gallon` = weighted average price
- `fuel_stops` = array of transaction details

**And** compare ELD-calculated gallons to fuel card gallons
**And** flag if variance > 15% (possible data issue)

**Prerequisites:** Stories 8.7, 9.1

**Technical Notes:**
- Handle partial matches (some transactions matched, some not)

---

### Story 9.3: Auto-Completion Notification

**As a** truck driver,
**I want** to be notified when a trip auto-completes,
**So that** I can review the data if needed.

**Acceptance Criteria:**

**Given** a trip auto-completes
**When** completion is created
**Then** send push notification:
- Title: "Trip Completed: {origin} → {destination}"
- Body: "Actual profit: ${profit}. Tap to review."

**And** tapping opens trip completion details
**And** shows comparison: predicted vs actual
**And** shows data sources (ELD + fuel card)

**Prerequisites:** Stories 5.6, 9.1

**Technical Notes:**
- Use existing push notification infrastructure

---

### Story 9.4: Review & Adjust Auto-Completion UI

**As a** truck driver,
**I want** to review and adjust auto-completed trips,
**So that** I can correct any data issues.

**Acceptance Criteria:**

**Given** a trip was auto-completed
**When** I view trip details
**Then** I see all captured data with source indicators
**And** can edit any values that seem incorrect
**And** can add notes explaining adjustments
**And** adjusted data updates the completion record

**And** see "Auto-completed via ELD" badge
**And** see linked fuel transactions

**Prerequisites:** Story 9.1

**Technical Notes:**
- Extend existing TripCompletionForm component

---

### Story 9.5: High-Confidence Data for Model Training

**As a** system,
**I want** to weight ELD/fuel card data higher in model training,
**So that** predictions improve from reliable data.

**Acceptance Criteria:**

**Given** trip completions with varying data sources
**When** driver model retrains
**Then** weight completions by data_quality_score:
- ELD + fuel card data: weight 1.0
- ELD only: weight 0.9
- Manual entry: weight 0.7
- Estimated/incomplete: weight 0.3

**And** new driver coefficients reflect higher-quality data more strongly

**Prerequisites:** Stories 3.4, 9.1

**Technical Notes:**
- Extend PersonalizationEngine.retrain()

---

### Story 9.6: ELD-Powered Prediction Improvements

**As a** system,
**I want** to use historical ELD data in predictions,
**So that** predictions are more accurate for users with connected ELDs.

**Acceptance Criteria:**

**Given** a user with ELD history (10+ trips)
**When** generating a new prediction
**Then** use driver's actual ELD-measured MPG history
**And** weight recent ELD trips higher than older data
**And** show "ELD-Enhanced Prediction" badge in UI

**And** confidence score increases when ELD data available

**Prerequisites:** Stories 7.8, 2.2

**Technical Notes:**
- Extend LocalInferenceEngine to check for ELD data

---

### Story 9.7: Live Trip Progress View

**As a** truck driver with connected ELD,
**I want** to see live progress during active trips,
**So that** I can track how the trip is going vs prediction.

**Acceptance Criteria:**

**Given** I have an active trip detected by ELD
**When** I open the app
**Then** I see live trip card showing:
- Current location on map
- Miles completed / remaining
- Current fuel % vs predicted
- Estimated profit (updating in real-time)
- ETA to destination

**Prerequisites:** Stories 7.7, 7.8

**Technical Notes:**
- Create at `apps/web/src/components/AI/LiveTripCard.jsx`
- Use polling or webhooks for real-time updates

---

### Story 9.8: Fuel Price Data in Predictions

**As a** system,
**I want** to use actual fuel prices from fuel card data in predictions,
**So that** fuel cost estimates are more accurate.

**Acceptance Criteria:**

**Given** a user with fuel card history
**When** generating a prediction
**Then** use driver's average fuel price from recent transactions
**And** adjust by region if traveling outside usual area
**And** show "Based on your actual fuel prices" in explanation

**And** fall back to regional averages if no fuel card data

**Prerequisites:** Stories 8.5, 2.2

**Technical Notes:**
- Extend prediction fuel cost calculation

---

## FR Coverage Matrix (Phase 2)

| FR | Description | Epic | Story |
|----|-------------|------|-------|
| FR-7.1 | Connect Samsara via OAuth | 7 | 7.3, 7.4 |
| FR-7.2 | Connect Motive via OAuth | 7 | 7.9 |
| FR-7.3 | View ELD connection status | 7 | 7.5 |
| FR-7.4 | Disconnect ELD account | 7 | 7.5 |
| FR-7.5 | Map ELD vehicles to truck profiles | 7 | 7.6 |
| FR-7.6 | Auto-refresh OAuth tokens | 7 | 7.12 |
| FR-7.7 | Handle OAuth errors gracefully | 7 | 7.4 |
| FR-7.8 | Sync vehicle list from ELD | 7 | 7.6 |
| FR-7.9 | Pull telemetry every 5 minutes | 7 | 7.7 |
| FR-7.10 | Receive real-time webhooks | 7 | 7.11 |
| FR-7.11 | Detect trip start | 7 | 7.8 |
| FR-7.12 | Detect trip end | 7 | 7.8 |
| FR-7.13 | Calculate trip metrics from telemetry | 7 | 7.8 |
| FR-7.14 | Pull HOS logs | 7 | 7.10 |
| FR-8.1 | Connect WEX/EFS fuel card | 8 | 8.3 |
| FR-8.2 | Connect Comdata fuel card | 8 | 8.9 |
| FR-8.3 | View fuel card status | 8 | 8.4 |
| FR-8.4 | Disconnect fuel card | 8 | 8.4 |
| FR-8.5 | Validate fuel card credentials | 8 | 8.3 |
| FR-8.6 | Pull transactions every 15 min | 8 | 8.5 |
| FR-8.7 | Import transaction details | 8 | 8.5 |
| FR-8.8 | Auto-match transactions to trips | 8 | 8.7 |
| FR-8.9 | Handle unmatched transactions | 8 | 8.8 |
| FR-8.10 | View fuel transaction history | 8 | 8.6 |
| FR-8.11 | Manual transaction matching | 8 | 8.8 |
| FR-9.1 | Auto-create trip_completion | 9 | 9.1 |
| FR-9.2 | Include ELD fuel in completion | 9 | 9.1 |
| FR-9.3 | Include fuel card data in completion | 9 | 9.2 |
| FR-9.4 | Trigger model retraining | 9 | 9.5 |
| FR-9.5 | Notify on auto-completion | 9 | 9.3 |
| FR-9.6 | Review/adjust auto-completed trips | 9 | 9.4 |
| FR-9.7 | Use ELD history in predictions | 9 | 9.6 |
| FR-9.8 | Use actual fuel prices in predictions | 9 | 9.8 |
| FR-9.9 | Show "Connected" badge | 9 | 9.6 |
| FR-9.10 | Live trip progress view | 9 | 9.7 |

---

## Implementation Order

### Recommended Sequence

1. **Story 7.1**: Database schema (foundation for everything)
2. **Story 7.2**: ELD adapter pattern (architecture)
3. **Stories 7.3-7.4**: Samsara OAuth (first ELD connection)
4. **Stories 7.5-7.6**: ELD UI (vehicle mapping)
5. **Stories 7.7-7.8**: Samsara sync + trip detection
6. **Story 8.1**: Fuel card schema (can parallel with above)
7. **Story 8.2**: Fuel card adapter pattern
8. **Stories 8.3-8.5**: WEX connection + sync
9. **Story 8.7**: Transaction matching
10. **Stories 9.1-9.3**: Auto-completion (requires 7 & 8)
11. **Stories 9.5-9.6**: Enhanced predictions
12. **Remaining stories**: Polish and secondary providers

### Parallel Tracks

**Track A (ELD)**: Stories 7.1-7.12
**Track B (Fuel Cards)**: Stories 8.1-8.10 (can start after 7.1)
**Track C (Auto-Complete)**: Stories 9.1-9.8 (requires A & B foundation)

---

## Summary

| Metric | Value |
|--------|-------|
| **Total New Epics** | 3 (7, 8, 9) |
| **Total New Stories** | 30 |
| **New FRs Covered** | 34 |
| **ELD Providers** | 2 (Samsara, Motive) |
| **Fuel Card Providers** | 2 (WEX/EFS, Comdata) |

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-12-03 | BMAD Epic Workflow | Initial Phase 2 epic breakdown |

---

*Generated by BMAD Epic & Story Creation Workflow - Phase 2*
*For implementation: Use stories as work items, reference Phase 2 PRD for context*
