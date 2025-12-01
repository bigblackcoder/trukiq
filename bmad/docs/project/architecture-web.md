# TrukIQ Web Application - Architecture Document

## Overview

The TrukIQ web application is a full-stack React application built on React Router v7 with a Hono server backend. It serves as both the primary user interface and the API backend for the entire platform (including mobile).

## Technology Stack

| Category | Technology | Version | Purpose |
|----------|------------|---------|---------|
| **Framework** | React Router | v7.6.0 | Full-stack routing & SSR |
| **Runtime** | Hono | via react-router-hono-server | Edge-ready HTTP server |
| **UI Framework** | Chakra UI | 2.8.2 | Component library |
| **Styling** | Tailwind CSS | v3 | Utility-first CSS |
| **State** | Zustand | 5.0.3 | Client state management |
| **Data Fetching** | TanStack Query | 5.72.2 | Server state management |
| **Database** | Neon PostgreSQL | Serverless | Serverless PostgreSQL |
| **Auth** | Auth.js | 0.37.2 | Authentication |
| **Build Tool** | Vite | 6.3.3 | Development & bundling |
| **Language** | TypeScript/JavaScript | 5.8.3 | Type safety |

## Architecture Pattern

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Browser                          │
├─────────────────────────────────────────────────────────────────┤
│  React Components (Dashboard, Cards, Forms)                     │
│  ├── Zustand Stores (client state)                              │
│  ├── TanStack Query (server state cache)                        │
│  └── React Router (client-side routing)                         │
├─────────────────────────────────────────────────────────────────┤
│                      Hono Server (Edge)                         │
│  ├── React Router SSR (server rendering)                        │
│  ├── API Routes (/api/*)                                        │
│  │   ├── Authentication middleware (Auth.js)                    │
│  │   └── Business logic handlers                                │
│  └── Static asset serving                                       │
├─────────────────────────────────────────────────────────────────┤
│                    Neon PostgreSQL                              │
│  └── Serverless connection via @neondatabase/serverless         │
└─────────────────────────────────────────────────────────────────┘
```

## Directory Structure

```
apps/web/
├── src/
│   ├── app/                    # App routes (file-based)
│   │   ├── api/               # API endpoints
│   │   ├── account/           # Auth pages
│   │   ├── fleet/             # Fleet management
│   │   ├── onboarding/        # User onboarding
│   │   └── weight-calculator/ # Weight tool
│   ├── components/            # React components
│   │   └── Dashboard/         # Dashboard UI
│   ├── hooks/                 # Custom hooks
│   ├── utils/                 # Utilities
│   └── auth.js               # Auth config
├── plugins/                   # Vite plugins
├── vite.config.ts            # Vite config
└── tailwind.config.js        # Tailwind config
```

## API Architecture

### Endpoint Structure

All API routes follow REST conventions with file-based routing:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/trucks` | GET | List user's trucks |
| `/api/trucks` | POST | Create new truck |
| `/api/telemetry/[truckId]` | GET | Get truck telemetry |
| `/api/fuel` | GET | Get fuel management data |
| `/api/fuel` | POST | Log fuel purchase |
| `/api/onboarding` | POST | Handle onboarding |
| `/api/auth/token` | GET | Get auth token |
| `/api/auth/expo-web-success` | GET | Mobile auth callback |

### Authentication Flow

```
1. User visits /account/signin
2. Credentials submitted to Auth.js
3. Session created with user.id
4. API routes check session via auth()
5. User record created/linked in database
```

### Database Schema (Inferred)

```sql
-- Users table (linked to auth)
users (
  id SERIAL PRIMARY KEY,
  auth_user_id VARCHAR UNIQUE,
  email VARCHAR,
  created_at TIMESTAMP
)

-- Truck profiles
truck_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  nickname VARCHAR,
  make VARCHAR,
  model VARCHAR,
  year INTEGER,
  type VARCHAR,
  telematics_provider VARCHAR,
  telematics_device_id VARCHAR,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP
)

-- Telemetry logs
telemetry_logs (
  id SERIAL PRIMARY KEY,
  truck_id INTEGER REFERENCES truck_profiles(id),
  timestamp TIMESTAMP DEFAULT NOW(),
  location_lat DECIMAL,
  location_lng DECIMAL,
  speed DECIMAL,
  fuel_level DECIMAL,
  engine_rpm DECIMAL,
  brake_temp DECIMAL,
  total_weight DECIMAL,
  grade_percentage DECIMAL,
  fuel_efficiency DECIMAL
)

-- Fuel purchases
fuel_purchases (
  id SERIAL PRIMARY KEY,
  truck_id INTEGER REFERENCES truck_profiles(id),
  station_name VARCHAR,
  gallons DECIMAL,
  cost_per_gallon DECIMAL,
  total_cost DECIMAL,
  location VARCHAR,
  purchased_at TIMESTAMP
)
```

## Component Architecture

### Dashboard System

The dashboard uses a card-based architecture:

```
DashboardGrid
├── Header
├── NavigationRail (sidebar)
├── AlertBanner
├── Card Grid
│   ├── MetricCard (reusable)
│   ├── BrakeTemperaturePredictionCard
│   ├── FuelManagementCard
│   ├── FuelStationsCard
│   ├── EngineDiagnosticsCard
│   ├── WeatherCard
│   ├── GradeIntelligenceCard
│   ├── TruckLocationMapCard
│   ├── CostAnalysisCard
│   └── WeightDistributionCard
├── MobileMenu
└── LoadingState
```

### Data Flow

```
Component
    │
    ▼
Custom Hook (useTruckData, useFuelData, useTelemetry)
    │
    ▼
TanStack Query (caching, refetching)
    │
    ▼
fetch() to /api/* endpoint
    │
    ▼
Hono API Route Handler
    │
    ▼
Auth check (auth())
    │
    ▼
SQL query via neon()
    │
    ▼
Response → Query Cache → Component State
```

## Key Design Decisions

### 1. File-Based Routing
Routes are generated from the filesystem structure in `src/app/`. The `routes.ts` file dynamically builds routes from `page.jsx` files.

### 2. Serverless Database
Using Neon's serverless driver allows for edge deployment and automatic scaling. Connection is established per-request.

### 3. Simulated Telemetry
Currently, telemetry data is simulated with realistic algorithms including:
- Grade prediction based on route segments
- Brake temperature prediction based on weight and grade
- Fuel efficiency calculations

### 4. Authentication Architecture
Using Auth.js with Create Auth wrapper. Mobile app authenticates via WebView pointing to web auth pages.

## Environment Variables

```env
DATABASE_URL=           # Neon PostgreSQL connection string
AUTH_SECRET=            # Auth.js secret
NEXT_PUBLIC_*=          # Client-exposed variables
```

## Build & Development

```bash
# Development
npm run dev             # Start dev server on port 4000

# Type checking
npm run typecheck       # Run TypeScript type check
```

---

*Generated by BMAD Document Project Workflow*
