# TrukIQ - API Contracts

## Overview

All API endpoints are implemented as Hono route handlers in the `apps/web/src/app/api/` directory. They follow REST conventions and require authentication via Auth.js session.

## Authentication

All endpoints (except auth routes) require a valid session:

```javascript
const session = await auth();
if (!session || !session.user?.id) {
  return Response.json({ error: "Authentication required" }, { status: 401 });
}
```

## Endpoints

---

### Trucks API

#### `GET /api/trucks`

Get all trucks for the authenticated user.

**Response:**
```json
[
  {
    "id": 1,
    "nickname": "Big Blue",
    "make": "Peterbilt",
    "model": "579",
    "year": 2022,
    "type": "sleeper",
    "telematics_provider": "samsara",
    "telematics_device_id": "DEV-12345",
    "is_active": true,
    "created_at": "2024-01-15T10:30:00Z"
  }
]
```

**Error Responses:**
- `401` - Authentication required
- `500` - Failed to fetch trucks

---

#### `POST /api/trucks`

Create a new truck profile.

**Request Body:**
```json
{
  "nickname": "Road Runner",
  "make": "Kenworth",
  "model": "T680",
  "year": 2023,
  "type": "day_cab",
  "telematics_provider": "keeptruckin",
  "telematics_device_id": "KT-98765"
}
```

**Response:**
```json
{
  "id": 2,
  "nickname": "Road Runner",
  "make": "Kenworth",
  "model": "T680",
  "year": 2023,
  "type": "day_cab",
  "telematics_provider": "keeptruckin",
  "telematics_device_id": "KT-98765",
  "user_id": 1,
  "is_active": true,
  "created_at": "2024-11-26T15:00:00Z"
}
```

**Truck Types:**
- `sleeper` - Sleeper Cab
- `day_cab` - Day Cab
- `flatbed` - Flatbed
- `reefer` - Refrigerated

**Telematics Providers:**
- `simulator` - Demo/Simulator
- `samsara` - Samsara
- `keeptruckin` - KeepTruckin
- `geotab` - Geotab

---

### Telemetry API

#### `GET /api/telemetry/[truckId]`

Get real-time telemetry data for a specific truck.

**Path Parameters:**
- `truckId` - Truck profile ID

**Response:**
```json
{
  "timestamp": "2024-11-26T15:30:00Z",
  "truck_id": "1",
  "speed": 67.3,
  "fuel_level": 78.5,
  "engine_rpm": 1650,
  "brake_temp": 185.2,
  "total_weight": 77500,
  "grade_percentage": 2.3,
  "fuel_efficiency": 7.2,
  "location_lat": 34.0522,
  "location_lng": -118.2437,
  "air_pressure_primary": 115,
  "air_pressure_secondary": 112,
  "engine_temp": 192,
  "oil_pressure": 48,
  "alerts": [
    {
      "type": "warning",
      "category": "grade_ahead",
      "message": "Steep 5.2% climb in 1.5 miles",
      "recommendation": "Prepare to downshift - maintain momentum",
      "priority": "high",
      "distance_ahead": 1.5
    }
  ],
  "grade_intelligence": {
    "upcoming_grades": [
      {
        "mile": 0.5,
        "grade_percentage": 1.2,
        "elevation_change": 63.36
      }
    ],
    "brake_temperature_predictions": [
      {
        "mile": 0.5,
        "predicted_brake_temp": 187,
        "grade_percentage": 1.2
      }
    ],
    "fuel_efficiency_impacts": [
      {
        "mile": 0.5,
        "predicted_mpg": 7.1,
        "grade_percentage": 1.2,
        "efficiency_change": -0.1
      }
    ],
    "next_significant_grade": {
      "mile": 2.0,
      "grade_percentage": 4.5
    },
    "max_predicted_brake_temp": 245,
    "average_predicted_efficiency": 6.8
  }
}
```

**Alert Types:**
- `info` - Informational
- `warning` - Requires attention
- `critical` - Immediate action needed

**Alert Categories:**
- `grade_ahead` - Upcoming grade warning
- `brake_management` - Brake temperature concern
- `brake_temperature` - Current brake temp high
- `current_grade` - On steep grade
- `air_pressure` - Low air pressure
- `fuel_range` - Low fuel range

---

### Fuel API

#### `GET /api/fuel?truck_id={truckId}`

Get fuel management data for a truck.

**Query Parameters:**
- `truck_id` (required) - Truck profile ID

**Response:**
```json
{
  "truck_id": "1",
  "timestamp": "2024-11-26T15:30:00Z",
  "current_status": {
    "fuel_level_percent": 78.5,
    "fuel_gallons": 236,
    "tank_capacity": 300,
    "range_miles": 1699,
    "efficiency_mpg": 7.2
  },
  "fuel_stations": [
    {
      "name": "Pilot Flying J",
      "distance": 15.2,
      "diesel_price": 3.89,
      "address": "1234 Highway 99, Bakersfield, CA",
      "amenities": ["showers", "restaurant", "parking"],
      "brand": "pilot",
      "rating": 4.2,
      "in_range": true,
      "cost_to_fill": 249.04,
      "detour_cost": 16.41
    }
  ],
  "recommendations": {
    "cheapest_station": {...},
    "nearest_station": {...},
    "optimal_station": {...}
  },
  "efficiency_analysis": {
    "current_mpg": 7.2,
    "predicted_efficiency": {
      "current": 7.2,
      "at_55mph": 7.85,
      "at_65mph": 7.0,
      "at_75mph": 5.9
    },
    "speed_impact": "Driving at 67 mph vs 65 mph costs $1.23 per 100 miles",
    "weight_impact": "Current load reduces efficiency by 0.5 MPG"
  },
  "cost_analysis": {
    "cost_per_100_miles": "54.03",
    "monthly_fuel_budget": "6484",
    "potential_monthly_savings": "167",
    "best_price_station": "Independent Station"
  },
  "alerts": [],
  "stations_in_range": 4,
  "emergency_stations": 3
}
```

---

#### `POST /api/fuel`

Log a fuel purchase.

**Request Body:**
```json
{
  "truck_id": 1,
  "station_name": "Pilot Flying J",
  "gallons": 150.5,
  "cost_per_gallon": 3.89,
  "total_cost": 585.45,
  "location": "Bakersfield, CA"
}
```

**Response:**
```json
{
  "success": true,
  "purchase": {
    "id": 1,
    "truck_id": 1,
    "station_name": "Pilot Flying J",
    "gallons": 150.5,
    "cost_per_gallon": 3.89,
    "total_cost": 585.45,
    "location": "Bakersfield, CA",
    "purchased_at": "2024-11-26T15:45:00Z"
  },
  "message": "Fuel purchase logged successfully"
}
```

---

### Auth API

#### `GET /api/auth/token`

Get authentication token for the current session.

#### `GET /api/auth/expo-web-success`

Callback endpoint for mobile app WebView authentication.

---

### Other Endpoints

#### `GET /api/weight-calculator`
Weight distribution calculator.

#### `POST /api/onboarding`
User onboarding flow handler.

#### `GET /api/demo-data`
Demo data for development.

#### `GET /api/manifest`
App manifest data.

---

## Error Response Format

All errors follow this format:

```json
{
  "error": "Error message description"
}
```

**Standard HTTP Status Codes:**
- `200` - Success
- `400` - Bad Request (missing parameters)
- `401` - Authentication required
- `403` - Access denied (resource doesn't belong to user)
- `404` - Resource not found
- `500` - Internal server error

---

## Database Access Pattern

All API routes use the Neon serverless SQL client:

```javascript
import sql from "@/app/api/utils/sql";

// Tagged template literal for safe SQL
const result = await sql`
  SELECT * FROM trucks WHERE user_id = ${userId}
`;
```

---

*Generated by BMAD Document Project Workflow*
