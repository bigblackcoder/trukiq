/**
 * TrukIQ MCP HTTP Server
 *
 * REST API wrapper for MCP tools - deploy to Railway
 * Exposes all TrukIQ intelligence tools via HTTP endpoints
 */

import express from 'express';
import dotenv from 'dotenv';

// Import providers
import weather from './providers/weather.js';
import routing from './providers/routing.js';
import fuel from './providers/fuel.js';
import fmcsa from './providers/fmcsa.js';
import ai from './providers/ai.js';

dotenv.config();

const app = express();
app.use(express.json());

// Configuration
const config = {
  groqKey: process.env.GROQ_API_KEY,
  openaiKey: process.env.OPENAI_API_KEY,
  eiaKey: process.env.EIA_API_KEY,
  fmcsaKey: process.env.FMCSA_WEB_KEY,
};

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'trukiq-intelligence',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// List available tools
app.get('/tools', (req, res) => {
  res.json({
    tools: [
      { name: 'route_analysis', method: 'POST', path: '/api/route' },
      { name: 'weather', method: 'GET', path: '/api/weather' },
      { name: 'fuel_prices', method: 'GET', path: '/api/fuel' },
      { name: 'carrier_lookup', method: 'GET', path: '/api/carrier/:dotNumber' },
      { name: 'load_recommendation', method: 'POST', path: '/api/load/recommend' },
      { name: 'trip_analysis', method: 'POST', path: '/api/trip/analyze' },
      { name: 'profit_insights', method: 'POST', path: '/api/profit/insights' },
      { name: 'geocode', method: 'GET', path: '/api/geocode' },
    ]
  });
});

// ============ ROUTE ANALYSIS ============
app.post('/api/route', async (req, res) => {
  try {
    const { origin, destination, includeWeather = true, includeFuel = true } = req.body;

    if (!origin || !destination) {
      return res.status(400).json({ error: 'origin and destination required' });
    }

    // Geocode addresses
    let startCoords, endCoords;

    if (origin.includes(',') && origin.split(',').length === 2) {
      const [lat, lon] = origin.split(',').map(Number);
      startCoords = { lat, lon };
    } else {
      const geo = await routing.geocode(origin);
      if (!geo.success) return res.status(400).json({ error: `Could not geocode origin: ${origin}` });
      startCoords = geo.data;
    }

    if (destination.includes(',') && destination.split(',').length === 2) {
      const [lat, lon] = destination.split(',').map(Number);
      endCoords = { lat, lon };
    } else {
      const geo = await routing.geocode(destination);
      if (!geo.success) return res.status(400).json({ error: `Could not geocode destination: ${destination}` });
      endCoords = geo.data;
    }

    // Get route
    const routeResult = await routing.getRoute(
      startCoords.lon, startCoords.lat,
      endCoords.lon, endCoords.lat
    );

    if (!routeResult.success) {
      return res.status(500).json({ error: routeResult.error });
    }

    const response = {
      success: true,
      route: routeResult.data,
      origin: { address: origin, coordinates: startCoords },
      destination: { address: destination, coordinates: endCoords },
    };

    // Add weather
    if (includeWeather) {
      const weatherResult = await weather.getWeatherForRoute(
        startCoords.lat, startCoords.lon,
        endCoords.lat, endCoords.lon
      );
      if (weatherResult.success) {
        response.weather = weatherResult.data;
      }
    }

    // Add fuel estimate
    if (includeFuel) {
      const fuelResult = await fuel.calculateFuelCost(routeResult.data.distance.miles);
      if (fuelResult.success) {
        response.fuel = fuelResult.data;
      }
    }

    res.json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ WEATHER ============
app.get('/api/weather', async (req, res) => {
  try {
    const { lat, lon, address } = req.query;

    let coords = { lat: parseFloat(lat), lon: parseFloat(lon) };

    if (address && !lat && !lon) {
      const geo = await routing.geocode(address);
      if (!geo.success) return res.status(400).json({ error: `Could not geocode: ${address}` });
      coords = geo.data;
    }

    if (!coords.lat || !coords.lon) {
      return res.status(400).json({ error: 'Provide lat/lon or address' });
    }

    const result = await weather.getWeatherByLocation(coords.lat, coords.lon);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ FUEL PRICES ============
app.get('/api/fuel', async (req, res) => {
  try {
    const { state, miles, mpg = 6.5 } = req.query;

    if (miles) {
      const result = await fuel.calculateFuelCost(
        parseFloat(miles),
        parseFloat(mpg),
        state,
        config.eiaKey
      );
      return res.json(result);
    }

    if (state) {
      const result = await fuel.getDieselPriceByState(state, config.eiaKey);
      return res.json(result);
    }

    const result = await fuel.getDieselPrices(config.eiaKey);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ CARRIER LOOKUP ============
app.get('/api/carrier/:dotNumber', async (req, res) => {
  try {
    const { dotNumber } = req.params;

    const validation = fmcsa.validateDOTNumber(dotNumber);
    if (!validation.valid) {
      return res.status(400).json({ error: 'Invalid DOT number format' });
    }

    const result = await fmcsa.getCarrierByDOT(validation.normalized, config.fmcsaKey);

    if (result.success && result.data.operatingStatus) {
      result.data.insights = fmcsa.generateSafetyInsights(result.data);
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/carrier/mc/:mcNumber', async (req, res) => {
  try {
    const { mcNumber } = req.params;

    const validation = fmcsa.validateMCNumber(mcNumber);
    if (!validation.valid) {
      return res.status(400).json({ error: 'Invalid MC number format' });
    }

    const result = await fmcsa.getCarrierByMC(validation.normalized, config.fmcsaKey);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ LOAD RECOMMENDATION ============
app.post('/api/load/recommend', async (req, res) => {
  try {
    const { origin, destination, miles, rate, weight, equipment } = req.body;

    if (!origin || !destination || !miles || !rate) {
      return res.status(400).json({
        error: 'Required: origin, destination, miles, rate'
      });
    }

    const result = await ai.generateLoadRecommendation({
      origin, destination, miles, rate, weight, equipment,
      ratePerMile: rate / miles
    }, config);

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ TRIP ANALYSIS ============
app.post('/api/trip/analyze', async (req, res) => {
  try {
    const { origin, destination, miles, revenue, fuelCost, gallons, driveHours, deadheadMiles } = req.body;

    if (!miles || !revenue || !fuelCost) {
      return res.status(400).json({
        error: 'Required: miles, revenue, fuelCost'
      });
    }

    const tripData = {
      origin, destination, miles, revenue, fuelCost, gallons, driveHours, deadheadMiles
    };

    // Calculate MPG if not provided
    if (gallons && miles) {
      tripData.mpg = (miles / gallons).toFixed(1);
    }

    const result = await ai.generateTripAnalysis(tripData, config);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ PROFIT INSIGHTS ============
app.post('/api/profit/insights', async (req, res) => {
  try {
    const { period, revenue, miles, fuelCost, maintenance, insurance, otherExpenses } = req.body;

    if (!revenue || !miles || !fuelCost) {
      return res.status(400).json({
        error: 'Required: revenue, miles, fuelCost'
      });
    }

    const financialData = {
      period, revenue, miles, fuelCost, maintenance, insurance, otherExpenses,
      revenuePerMile: (revenue / miles).toFixed(2)
    };

    const result = await ai.generateProfitInsights(financialData, config);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ GEOCODE ============
app.get('/api/geocode', async (req, res) => {
  try {
    const { address, lat, lon } = req.query;

    if (address) {
      const result = await routing.geocode(address);
      return res.json(result);
    }

    if (lat && lon) {
      const result = await routing.reverseGeocode(parseFloat(lat), parseFloat(lon));
      return res.json(result);
    }

    res.status(400).json({ error: 'Provide address or lat/lon' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`TrukIQ Intelligence API running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Available tools: http://localhost:${PORT}/tools`);
});

export default app;
