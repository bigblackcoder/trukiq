# TrukIQ MCP Intelligence Server

Unified trucking intelligence API that consolidates multiple data sources into a single MCP-compatible server.

## Features

- **Route Analysis** - Distance, duration, HOS compliance, cost estimates
- **Weather Intelligence** - Driving conditions and safety alerts
- **Fuel Prices** - Regional diesel prices and trip cost calculator
- **Carrier Safety** - DOT/FMCSA carrier lookup and safety scores
- **AI Recommendations** - Load acceptance, trip analysis, profit insights

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/tools` | GET | List available tools |
| `/api/route` | POST | Route analysis with weather & fuel |
| `/api/weather` | GET | Weather by location |
| `/api/fuel` | GET | Diesel prices and cost calculator |
| `/api/carrier/:dotNumber` | GET | Carrier safety lookup |
| `/api/load/recommend` | POST | AI load recommendation |
| `/api/trip/analyze` | POST | Trip profitability analysis |
| `/api/profit/insights` | POST | Financial performance insights |
| `/api/geocode` | GET | Address to coordinates |

## Data Sources (All FREE)

| Provider | Data | Limits |
|----------|------|--------|
| **Open-Meteo** | Weather forecasts | Unlimited |
| **OSRM** | Routing & directions | Unlimited |
| **Nominatim** | Geocoding | 1 req/sec |
| **DOE EIA** | Diesel prices | Unlimited |
| **FMCSA SAFER** | Carrier safety | Unlimited |
| **Groq** | AI/LLM | 30 req/min free |

## Environment Variables

```bash
# AI (at least one recommended)
GROQ_API_KEY=           # Free: https://console.groq.com
OPENAI_API_KEY=         # Paid fallback

# Optional (enhanced data)
EIA_API_KEY=            # Free: https://www.eia.gov/opendata/
FMCSA_WEB_KEY=          # Free: https://mobile.fmcsa.dot.gov/QCDevsite/
```

## Local Development

```bash
npm install
npm run dev
```

## Deploy to Railway

```bash
railway login
railway init
railway up
```

## Example Usage

### Route Analysis
```bash
curl -X POST http://localhost:3001/api/route \
  -H "Content-Type: application/json" \
  -d '{"origin": "Dallas, TX", "destination": "Los Angeles, CA"}'
```

### Load Recommendation
```bash
curl -X POST http://localhost:3001/api/load/recommend \
  -H "Content-Type: application/json" \
  -d '{
    "origin": "Dallas, TX",
    "destination": "Los Angeles, CA",
    "miles": 1435,
    "rate": 3500,
    "equipment": "Dry Van"
  }'
```

### Fuel Prices
```bash
curl "http://localhost:3001/api/fuel?state=TX&miles=500&mpg=6.5"
```

### Carrier Lookup
```bash
curl "http://localhost:3001/api/carrier/12345"
```
