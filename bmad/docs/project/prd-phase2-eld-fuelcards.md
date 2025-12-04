# TrukIQ Phase 2 - ELD & Fuel Card Integration
## Product Requirements Document (PRD)

| Field | Value |
|-------|-------|
| **Version** | 1.0 |
| **Date** | 2025-12-03 |
| **Author** | BMAD PRD Workflow |
| **Status** | Draft - Ready for Review |
| **Project Type** | Brownfield Enhancement (Phase 2) |
| **Depends On** | Phase 1 MAC (Epics 1-6) |

---

## Executive Summary

### Vision Statement

Extend TrukIQ's Adaptive Trucking Intelligence Platform with **automated data capture** from ELD devices and fuel cards, eliminating manual data entry and dramatically improving prediction accuracy through real-time telemetry and actual fuel transaction data.

### The Problem

Phase 1 relies on **manual data entry** for trip completions:
- Drivers must remember to enter actual fuel used, costs, and trip details
- Manual entry is error-prone and often incomplete (only ~60% of trips get actual data entered)
- No real-time visibility into truck performance during trips
- Fuel cost estimates use regional averages, not actual purchase prices
- Learning loop is limited by data quality and completeness

### The Solution

Integrate with the two most popular **ELD providers** (Samsara, Motive) and **fuel card networks** (WEX/EFS, Comdata) to:

1. **Auto-capture trip telemetry** - Real GPS, fuel consumption, engine data from ELD
2. **Auto-import fuel transactions** - Actual gallons, prices, locations from fuel cards
3. **Enable real-time predictions** - Adjust recommendations during trips based on live data
4. **Close the learning loop automatically** - 100% of trips get accurate actual data

### Key Differentiator

**"Zero-entry trip tracking"** — Connect your ELD and fuel card once, and TrukIQ automatically learns from every mile and every fill-up without you lifting a finger.

---

## Market Research Summary

### ELD Market Analysis

#### Market Leaders (Owner-Operators & Small Fleets)

| Provider | Market Position | Strengths | API Maturity |
|----------|-----------------|-----------|--------------|
| **Motive** (KeepTruckin) | #1 by downloads | Easy to use, lower price ($25/vehicle/mo), 12-month contracts | Mature REST API + Webhooks |
| **Samsara** | #1 satisfaction (84%) | Best features, best support, small business favorite | Excellent REST API + Kafka streaming |
| **Geotab** | Enterprise focus | Strong telematics | Good API |
| **HOS247** | Budget option | Low cost | Limited API |

**Recommendation**: Start with **Samsara** and **Motive** — together they cover 60%+ of TrukIQ's target market.

#### Samsara API Capabilities
- **Telemetry**: GPS location (feed/history/snapshot), engine RPM, fuel percent, engine seconds
- **Compliance**: HOS logs, violations, ELD events
- **Fuel**: Fuel purchase transactions, IFTA mileage segments
- **Real-time**: Kafka streaming for low-latency updates
- **Rate Limits**: HOS logs: 5 req/sec
- **Auth**: API tokens with scope-based permissions

#### Motive API Capabilities
- **Telemetry**: Vehicle stats, GPS, fault codes
- **Compliance**: HOS logs, inspection reports, IFTA reports
- **Drivers**: User management, performance events
- **Real-time**: Webhooks for event notifications
- **Support**: Dedicated API support team (apisupport@gomotive.com)

### Fuel Card Market Analysis

#### Market Leaders (OTR Trucking)

| Provider | Market Share | Network | Best For |
|----------|--------------|---------|----------|
| **WEX/EFS** | ~35% | 95% US stations, 45K+ service locations | OTR with truck stop focus |
| **FleetCor/Comdata** | ~35% | 8K+ truck stops (Pilot, Flying J, TA, Love's) | Discounts up to 25¢/gal |
| **RTS Financial** | Growing | Fleet One network | Owner-operators (no fees) |
| **OOIDA Fuel Card** | Niche | Cash prices + discounts | Owner-operators |
| **Mudflap** | Emerging | Mobile-first | Tech-savvy owner-ops |

**Recommendation**: Start with **WEX/EFS** (API available via developer.wexinc.com) and **Comdata** — together they cover ~70% of OTR fuel transactions.

#### WEX Developer API Capabilities
- **Transactions**: Fuel purchase details, amounts, locations
- **Vehicle Data**: Odometer readings, engine hours
- **Analytics**: MPG calculations, flagged activity
- **Formats**: XML and JSON
- **Integration**: Push data to ERP, dispatch, CRM systems

---

## Success Metrics

### Primary Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Auto-completion Rate** | >90% of trips | Trips with ELD/fuel card data vs manual entry |
| **Prediction Accuracy Improvement** | +15% accuracy | Compare Phase 1 vs Phase 2 prediction variance |
| **User Activation** | 50% connect ELD | Users with active ELD integration / total users |
| **Fuel Data Coverage** | 70% of transactions | Trips with fuel card data linked |

### Secondary Metrics

| Metric | Target |
|--------|--------|
| Time to Connect | <5 minutes for OAuth flow |
| Data Sync Latency | <5 minutes for trip/transaction sync |
| Connection Retention | >95% stay connected after 30 days |
| Manual Entry Reduction | -80% manual trip completions |

---

## Scope Definition

### Phase 2 MAC (Minimum Automated Concept)

#### In Scope

| Capability | Description |
|------------|-------------|
| **Samsara OAuth Integration** | Connect Samsara account, authorize data access |
| **Motive OAuth Integration** | Connect Motive account, authorize data access |
| **ELD Data Sync** | Pull trip telemetry, fuel %, GPS, engine data |
| **Auto Trip Detection** | Detect completed trips from ELD data |
| **WEX/EFS Fuel Card Link** | Connect fuel card account |
| **Fuel Transaction Import** | Pull fuel purchases with gallons, price, location |
| **Auto Trip Matching** | Match fuel transactions to trips by time/location |
| **Enhanced Predictions** | Use ELD data for real-time trip predictions |
| **Auto Learning Loop** | Feed actual ELD/fuel data to driver model |

#### Explicitly Out of Scope (Future Phases)

| Capability | Reason | Future Phase |
|------------|--------|--------------|
| Load board integration | Different partnership model | Phase 3 |
| Maintenance prediction from ELD fault codes | Different ML model | Phase 3 |
| Fuel price prediction | Additional external data | Phase 3 |
| Real-time fuel stop recommendations | Requires routing integration | Phase 3 |
| Multi-ELD aggregation (TruckerCloud) | Added complexity | Phase 3 |

---

## Architecture Decisions

### Integration Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     TRUKIQ WEB/MOBILE APP                        │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────────┐  │
│  │ ELD Connect UI  │  │ Fuel Card UI    │  │ Enhanced       │  │
│  │ (OAuth Flows)   │  │ (Account Link)  │  │ Predictions    │  │
│  └────────┬────────┘  └────────┬────────┘  └────────────────┘  │
└───────────┼─────────────────────┼────────────────────────────────┘
            │                     │
            ▼                     ▼
┌───────────────────────────────────────────────────────────────────┐
│                      INTEGRATION LAYER                             │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────┐  │
│  │ ELD Adapter      │  │ Fuel Card        │  │ Data Matcher   │  │
│  │ (Samsara/Motive) │  │ Adapter (WEX)    │  │ Service        │  │
│  └────────┬─────────┘  └────────┬─────────┘  └────────────────┘  │
│           │                     │                                  │
│  ┌────────┴─────────────────────┴──────────────────────────────┐ │
│  │                    SYNC ENGINE                               │ │
│  │  • Webhook receivers  • Polling jobs  • Data normalization  │ │
│  └─────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────┘
            │                     │
            ▼                     ▼
┌───────────────────────────────────────────────────────────────────┐
│                    EXTERNAL SERVICES                               │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────┐  │
│  │  Samsara API     │  │  Motive API      │  │  WEX API       │  │
│  │  developers.     │  │  developer.      │  │  developer.    │  │
│  │  samsara.com     │  │  gomotive.com    │  │  wexinc.com    │  │
│  └──────────────────┘  └──────────────────┘  └────────────────┘  │
└───────────────────────────────────────────────────────────────────┘
```

### Data Flow

```
1. USER CONNECTS ELD
   User → OAuth Flow → Store tokens in eld_connections table

2. BACKGROUND SYNC (Every 5 min)
   Sync Engine → ELD API → Normalize → Store in eld_telemetry_logs

3. TRIP DETECTION
   Sync Engine → Detect ignition on/off → Create/update trips

4. FUEL CARD SYNC (Every 15 min)
   Sync Engine → Fuel Card API → Store in fuel_transactions

5. TRIP MATCHING
   Data Matcher → Match fuel transactions to trips by time/location

6. AUTO COMPLETION
   When trip detected as complete:
   → Calculate actual fuel from ELD data
   → Match fuel card transactions
   → Create trip_completion automatically
   → Trigger driver model retraining
```

### Database Schema Additions

```sql
-- ELD Provider Connections
CREATE TABLE eld_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  provider VARCHAR(50) NOT NULL, -- 'samsara', 'motive'
  access_token TEXT NOT NULL, -- encrypted
  refresh_token TEXT, -- encrypted
  token_expires_at TIMESTAMP,
  organization_id VARCHAR(100), -- provider's org ID
  connected_at TIMESTAMP DEFAULT NOW(),
  last_sync_at TIMESTAMP,
  sync_status VARCHAR(20) DEFAULT 'active', -- active, error, disconnected
  sync_error TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, provider)
);

-- ELD Vehicles (synced from provider)
CREATE TABLE eld_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  eld_connection_id UUID REFERENCES eld_connections(id),
  provider_vehicle_id VARCHAR(100) NOT NULL,
  truck_profile_id UUID REFERENCES truck_profiles(id), -- linked TrukIQ truck
  vin VARCHAR(17),
  name VARCHAR(100),
  make VARCHAR(50),
  model VARCHAR(50),
  year INTEGER,
  last_synced_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(eld_connection_id, provider_vehicle_id)
);

-- ELD Telemetry Logs (high-frequency data)
CREATE TABLE eld_telemetry_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  eld_vehicle_id UUID REFERENCES eld_vehicles(id),
  timestamp TIMESTAMP NOT NULL,
  latitude DECIMAL(10, 7),
  longitude DECIMAL(10, 7),
  speed_mph DECIMAL(5, 1),
  odometer_miles DECIMAL(10, 1),
  fuel_percent DECIMAL(5, 2),
  engine_rpm INTEGER,
  engine_hours DECIMAL(10, 2),
  engine_state VARCHAR(20), -- on, off, idle
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_eld_telemetry_vehicle_time ON eld_telemetry_logs(eld_vehicle_id, timestamp);

-- ELD Detected Trips
CREATE TABLE eld_trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  eld_vehicle_id UUID REFERENCES eld_vehicles(id),
  load_analysis_id UUID REFERENCES load_analyses(id), -- linked prediction
  trip_completion_id UUID REFERENCES trip_completions(id), -- auto-created completion
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP,
  start_lat DECIMAL(10, 7),
  start_lng DECIMAL(10, 7),
  end_lat DECIMAL(10, 7),
  end_lng DECIMAL(10, 7),
  start_odometer DECIMAL(10, 1),
  end_odometer DECIMAL(10, 1),
  start_fuel_percent DECIMAL(5, 2),
  end_fuel_percent DECIMAL(5, 2),
  total_miles DECIMAL(10, 1),
  calculated_fuel_gallons DECIMAL(10, 2),
  status VARCHAR(20) DEFAULT 'in_progress', -- in_progress, completed, cancelled
  created_at TIMESTAMP DEFAULT NOW()
);

-- Fuel Card Connections
CREATE TABLE fuel_card_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  provider VARCHAR(50) NOT NULL, -- 'wex', 'comdata', 'rts'
  account_id VARCHAR(100),
  api_key_encrypted TEXT,
  connected_at TIMESTAMP DEFAULT NOW(),
  last_sync_at TIMESTAMP,
  sync_status VARCHAR(20) DEFAULT 'active',
  sync_error TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, provider)
);

-- Fuel Transactions
CREATE TABLE fuel_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fuel_card_connection_id UUID REFERENCES fuel_card_connections(id),
  provider_transaction_id VARCHAR(100) NOT NULL,
  eld_trip_id UUID REFERENCES eld_trips(id), -- matched trip
  truck_profile_id UUID REFERENCES truck_profiles(id),
  transaction_time TIMESTAMP NOT NULL,
  location_name VARCHAR(200),
  location_lat DECIMAL(10, 7),
  location_lng DECIMAL(10, 7),
  fuel_type VARCHAR(50), -- diesel, def, etc
  gallons DECIMAL(10, 3) NOT NULL,
  price_per_gallon DECIMAL(6, 3) NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  odometer_reading DECIMAL(10, 1),
  card_last_four VARCHAR(4),
  matched_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(fuel_card_connection_id, provider_transaction_id)
);
CREATE INDEX idx_fuel_tx_time ON fuel_transactions(transaction_time);
CREATE INDEX idx_fuel_tx_trip ON fuel_transactions(eld_trip_id);

-- Integration Sync Logs (for debugging)
CREATE TABLE integration_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_type VARCHAR(20) NOT NULL, -- 'eld', 'fuel_card'
  connection_id UUID NOT NULL,
  sync_type VARCHAR(50) NOT NULL, -- 'full', 'incremental', 'webhook'
  started_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  records_synced INTEGER DEFAULT 0,
  status VARCHAR(20) DEFAULT 'running', -- running, success, error
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Provider Adapter Pattern

```javascript
// apps/web/src/services/integrations/ELDAdapter.js
class ELDAdapter {
  constructor(provider) {
    this.provider = provider;
    this.client = this.createClient(provider);
  }

  // Standard interface - all providers implement these
  async getVehicles(connection) { /* ... */ }
  async getVehicleStats(vehicleId, startTime, endTime) { /* ... */ }
  async getHOSLogs(driverId, startTime, endTime) { /* ... */ }
  async getFuelTransactions(startTime, endTime) { /* ... */ }

  // Webhook handlers
  async handleWebhook(payload) { /* ... */ }
}

// Provider-specific implementations
class SamsaraAdapter extends ELDAdapter { /* ... */ }
class MotiveAdapter extends ELDAdapter { /* ... */ }
```

---

## User Journeys

### Journey 1: Marcus Connects His Samsara ELD

**Trigger**: Marcus sees "Connect your ELD for automatic tracking" prompt in app

| Step | Marcus Does | System Does | Marcus Feels |
|------|-------------|-------------|--------------|
| 1 | Taps "Connect ELD" | Shows provider selection (Samsara, Motive, Other) | Curious |
| 2 | Selects "Samsara" | Initiates OAuth flow, redirects to Samsara login | Familiar process |
| 3 | Logs into Samsara, grants permissions | Samsara redirects back with auth code | Easy |
| 4 | Sees "Connected!" with truck list | Exchanges code for tokens, fetches vehicles | Satisfied |
| 5 | Maps ELD trucks to TrukIQ profiles | Stores mapping, starts background sync | "This is smart" |
| 6 | Sees telemetry data flowing in | Shows live fuel %, location on dashboard | Impressed |

**Success Criteria**: Marcus connects in <3 minutes, sees live data within 5 minutes

---

### Journey 2: Auto Trip Completion (Zero Entry)

**Trigger**: Marcus completes a haul, turns off truck at destination

| Step | Marcus Does | System Does | Marcus Feels |
|------|-------------|-------------|--------------|
| 1 | Turns off truck at delivery | ELD detects ignition off, trip ends | Nothing (just working) |
| 2 | — | Sync pulls final telemetry data | — |
| 3 | — | Calculates: 847 miles, 134 gallons used | — |
| 4 | — | Matches 2 fuel transactions ($412 total) | — |
| 5 | — | Creates trip_completion automatically | — |
| 6 | — | Triggers driver model retraining | — |
| 7 | Gets notification: "Trip complete! Actual profit: $892" | Shows comparison to predicted ($847) | "Wow, I didn't do anything" |
| 8 | Taps notification, sees full breakdown | Shows ELD data, fuel receipts, variance | Delighted |

**Success Criteria**: Trip auto-completes within 15 minutes of arrival, no manual entry required

---

### Journey 3: Marcus Connects Fuel Card

**Trigger**: Marcus sees prompt to connect fuel card for better tracking

| Step | Marcus Does | System Does | Marcus Feels |
|------|-------------|-------------|--------------|
| 1 | Taps "Connect Fuel Card" | Shows provider options (WEX/EFS, Comdata, RTS) | Easy choice |
| 2 | Selects "WEX/EFS" | Shows account linking flow | Standard process |
| 3 | Enters card number or account credentials | Validates account, stores encrypted | Secure |
| 4 | Sees recent transactions imported | Pulls last 30 days of transactions | "All my receipts!" |
| 5 | Transactions auto-match to past trips | Runs matching algorithm on history | "Finally organized" |

**Success Criteria**: Connect in <2 minutes, see matched transactions immediately

---

## Functional Requirements

### 1. ELD Connection Management

| ID | Requirement |
|----|-------------|
| FR-7.1 | User can connect Samsara ELD account via OAuth 2.0 flow |
| FR-7.2 | User can connect Motive ELD account via OAuth 2.0 flow |
| FR-7.3 | User can view connected ELD status (active, error, last sync) |
| FR-7.4 | User can disconnect ELD account at any time |
| FR-7.5 | User can map ELD vehicles to TrukIQ truck profiles |
| FR-7.6 | System can automatically refresh expired OAuth tokens |
| FR-7.7 | System can handle OAuth errors gracefully with user notification |

### 2. ELD Data Synchronization

| ID | Requirement |
|----|-------------|
| FR-7.8 | System can sync vehicle list from ELD provider |
| FR-7.9 | System can pull telemetry data (GPS, fuel %, engine state) every 5 minutes |
| FR-7.10 | System can receive real-time webhooks for trip events (Samsara) |
| FR-7.11 | System can detect trip start (ignition on + movement) |
| FR-7.12 | System can detect trip end (ignition off for >15 minutes) |
| FR-7.13 | System can calculate trip metrics (miles, fuel used) from telemetry |
| FR-7.14 | System can pull HOS logs for compliance display |

### 3. Fuel Card Connection Management

| ID | Requirement |
|----|-------------|
| FR-8.1 | User can connect WEX/EFS fuel card account |
| FR-8.2 | User can connect Comdata fuel card account |
| FR-8.3 | User can view connected fuel card status |
| FR-8.4 | User can disconnect fuel card account |
| FR-8.5 | System can validate fuel card credentials on connect |

### 4. Fuel Transaction Synchronization

| ID | Requirement |
|----|-------------|
| FR-8.6 | System can pull fuel transactions every 15 minutes |
| FR-8.7 | System can import transaction details (gallons, price, location, time) |
| FR-8.8 | System can match fuel transactions to ELD trips by time and location |
| FR-8.9 | System can handle unmatched transactions (manual trip entry case) |
| FR-8.10 | User can view fuel transaction history |
| FR-8.11 | User can manually match a transaction to a trip if auto-match fails |

### 5. Automatic Trip Completion

| ID | Requirement |
|----|-------------|
| FR-9.1 | System can auto-create trip_completion when ELD trip ends |
| FR-9.2 | System can include ELD-calculated fuel consumption in completion |
| FR-9.3 | System can include matched fuel transactions in completion |
| FR-9.4 | System can trigger driver model retraining on auto-completion |
| FR-9.5 | User can receive notification when trip auto-completes |
| FR-9.6 | User can review and adjust auto-completed trip data |

### 6. Enhanced Predictions

| ID | Requirement |
|----|-------------|
| FR-9.7 | System can use historical ELD data to improve fuel consumption models |
| FR-9.8 | System can use actual fuel prices from transactions in predictions |
| FR-9.9 | System can show "Connected" badge for ELD-linked predictions |
| FR-9.10 | System can display live trip progress for active hauls |

---

## Non-Functional Requirements

### Performance

| ID | Requirement | Rationale |
|----|-------------|-----------|
| NFR-P6 | OAuth flow completes in <5 seconds | User experience |
| NFR-P7 | Telemetry sync processes 1000 records in <10 seconds | Background efficiency |
| NFR-P8 | Trip auto-completion triggers within 15 minutes of trip end | Timely learning |
| NFR-P9 | Fuel transaction matching runs in <2 seconds per trip | Real-time display |

### Security

| ID | Requirement | Rationale |
|----|-------------|-----------|
| NFR-SE6 | OAuth tokens encrypted at rest (AES-256) | Token security |
| NFR-SE7 | Refresh tokens stored separately from access tokens | Defense in depth |
| NFR-SE8 | API credentials never logged | Audit compliance |
| NFR-SE9 | Webhook endpoints validate signatures | Prevent spoofing |
| NFR-SE10 | Fuel card numbers partially masked in UI | PCI compliance |

### Reliability

| ID | Requirement | Rationale |
|----|-------------|-----------|
| NFR-R6 | Sync failures retry with exponential backoff | Resilience |
| NFR-R7 | Failed syncs alert user after 3 consecutive failures | Transparency |
| NFR-R8 | System continues working if ELD provider is down | Graceful degradation |
| NFR-R9 | Historical data preserved if user disconnects | Data retention |

### Privacy

| ID | Requirement | Rationale |
|----|-------------|-----------|
| NFR-PR6 | ELD location data only stored for connected user | Data ownership |
| NFR-PR7 | Fuel transaction details not shared with network learning | Financial privacy |
| NFR-PR8 | User can request deletion of all ELD/fuel data | GDPR/CCPA |

---

## Integration Points

### ELD Provider APIs

| Provider | Auth Method | Rate Limits | Webhook Support |
|----------|-------------|-------------|-----------------|
| Samsara | OAuth 2.0 | 5 req/sec (HOS) | Yes (Kafka + HTTP) |
| Motive | OAuth 2.0 | TBD | Yes (HTTP) |

### Fuel Card Provider APIs

| Provider | Auth Method | Data Frequency | Formats |
|----------|-------------|----------------|---------|
| WEX/EFS | API Key | Near real-time | JSON/XML |
| Comdata | OAuth/API Key | Batch (hourly) | JSON |

### Existing TrukIQ Systems

| System | Integration | Changes |
|--------|-------------|---------|
| Truck Profiles | Link to ELD vehicles | Add eld_vehicle_id reference |
| Trip Completions | Auto-create from ELD | Add eld_trip_id, data_source field |
| Driver Models | Train on ELD data | Mark ELD data as high-confidence |
| Predictions | Use ELD history | Weight recent ELD data higher |
| Dashboard | Show ELD status | Add connection status cards |

---

## Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| ELD provider API changes | Medium | High | Adapter pattern isolates changes |
| OAuth token expiration issues | Medium | Medium | Proactive refresh, clear error UI |
| Fuel transaction matching failures | Medium | Low | Manual matching fallback |
| User connects wrong ELD account | Low | Medium | Clear confirmation flow |
| API rate limiting during high sync | Medium | Medium | Batch requests, backoff |
| Provider downtime | Low | Medium | Graceful degradation, retry |

---

## Open Questions

| # | Question | Owner | Status |
|---|----------|-------|--------|
| 1 | Samsara API pricing model for third-party apps? | Research | Open |
| 2 | Motive partnership requirements? | Research | Open |
| 3 | WEX API access approval process? | Research | Open |
| 4 | Comdata API documentation availability? | Research | Open |
| 5 | Should we support TruckerCloud as aggregator? | Architecture | Open |

---

## Implementation Phases

### Phase 2.1: ELD Foundation (Samsara First)
- Stories 7.1-7.8: Samsara OAuth + sync infrastructure
- Estimated: Epic 7, 8 stories

### Phase 2.2: Motive Integration
- Stories 7.9-7.12: Motive OAuth + adapter
- Estimated: 4 stories

### Phase 2.3: Fuel Card Integration (WEX First)
- Stories 8.1-8.8: WEX connection + transaction sync
- Estimated: Epic 8, 8 stories

### Phase 2.4: Auto-Completion & Learning
- Stories 9.1-9.6: Auto trip completion, model training
- Estimated: 6 stories

### Phase 2.5: Enhanced Predictions
- Stories 9.7-9.10: ELD-powered prediction improvements
- Estimated: 4 stories

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-12-03 | BMAD PRD Workflow | Initial Phase 2 PRD |

---

## Sources

- [Samsara Developer API](https://developers.samsara.com)
- [Motive Developer API](https://developer.gomotive.com)
- [WEX Developer Portal](https://developer.wexinc.com)
- [Best ELDs for Trucking Fleets 2025](https://www.truckinfo.net/guide/electronic-logging-devices-elds)
- [Fuel Card Companies Comparison 2025](https://www.atob.com/blog/fuel-card-companies-comparison)
- [Samsara vs Motive Comparison](https://tech.co/fleet-management/samsara-vs-motive)

---

*Generated by BMAD PRD Workflow - Phase 2 Enhancement*
