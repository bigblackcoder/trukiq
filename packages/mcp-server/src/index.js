/**
 * TrukIQ MCP Server
 *
 * Unified intelligence API for trucking operations
 * Consolidates: Weather, Routing, Fuel, Safety, AI into single MCP protocol
 *
 * Deploy to Railway alongside existing backend
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import dotenv from 'dotenv';

// Import providers
import weather from './providers/weather.js';
import routing from './providers/routing.js';
import fuel from './providers/fuel.js';
import fmcsa from './providers/fmcsa.js';
import ai from './providers/ai.js';

dotenv.config();

// Configuration from environment
const config = {
  groqKey: process.env.GROQ_API_KEY,
  openaiKey: process.env.OPENAI_API_KEY,
  eiaKey: process.env.EIA_API_KEY,
  fmcsaKey: process.env.FMCSA_WEB_KEY,
};

// Create MCP Server
const server = new Server(
  {
    name: 'trukiq-intelligence',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define available tools
const TOOLS = [
  // Route Intelligence
  {
    name: 'trukiq_route_analysis',
    description: 'Analyze a trucking route with distance, duration, HOS compliance, and cost estimates',
    inputSchema: {
      type: 'object',
      properties: {
        origin: { type: 'string', description: 'Origin address or "lat,lon"' },
        destination: { type: 'string', description: 'Destination address or "lat,lon"' },
        includeWeather: { type: 'boolean', description: 'Include weather data for route', default: true },
        includeFuel: { type: 'boolean', description: 'Include fuel cost estimates', default: true },
      },
      required: ['origin', 'destination'],
    },
  },

  // Weather Intelligence
  {
    name: 'trukiq_weather',
    description: 'Get weather conditions and driving insights for a location or route',
    inputSchema: {
      type: 'object',
      properties: {
        lat: { type: 'number', description: 'Latitude' },
        lon: { type: 'number', description: 'Longitude' },
        address: { type: 'string', description: 'Address (alternative to lat/lon)' },
      },
    },
  },

  // Fuel Intelligence
  {
    name: 'trukiq_fuel_prices',
    description: 'Get diesel prices by region/state and calculate fuel costs for a trip',
    inputSchema: {
      type: 'object',
      properties: {
        state: { type: 'string', description: '2-letter state code (e.g., TX, CA)' },
        miles: { type: 'number', description: 'Trip miles for cost calculation' },
        mpg: { type: 'number', description: 'Truck fuel efficiency (default: 6.5)', default: 6.5 },
      },
    },
  },

  // Safety/DOT Intelligence
  {
    name: 'trukiq_carrier_lookup',
    description: 'Look up carrier safety information by DOT or MC number',
    inputSchema: {
      type: 'object',
      properties: {
        dotNumber: { type: 'string', description: 'USDOT Number' },
        mcNumber: { type: 'string', description: 'MC Number (alternative to DOT)' },
      },
    },
  },

  // Load Recommendation
  {
    name: 'trukiq_load_recommendation',
    description: 'Get AI-powered recommendation on whether to accept/decline a load',
    inputSchema: {
      type: 'object',
      properties: {
        origin: { type: 'string', description: 'Load origin' },
        destination: { type: 'string', description: 'Load destination' },
        miles: { type: 'number', description: 'Route miles' },
        rate: { type: 'number', description: 'Offered rate in dollars' },
        weight: { type: 'number', description: 'Load weight in lbs' },
        equipment: { type: 'string', description: 'Equipment type (Dry Van, Reefer, Flatbed)' },
      },
      required: ['origin', 'destination', 'miles', 'rate'],
    },
  },

  // Trip Analysis
  {
    name: 'trukiq_trip_analysis',
    description: 'Analyze a completed trip for profitability and performance insights',
    inputSchema: {
      type: 'object',
      properties: {
        origin: { type: 'string', description: 'Trip origin' },
        destination: { type: 'string', description: 'Trip destination' },
        miles: { type: 'number', description: 'Total miles driven' },
        revenue: { type: 'number', description: 'Trip revenue' },
        fuelCost: { type: 'number', description: 'Fuel expenses' },
        gallons: { type: 'number', description: 'Gallons used' },
        driveHours: { type: 'number', description: 'Drive time in hours' },
        deadheadMiles: { type: 'number', description: 'Empty miles' },
      },
      required: ['miles', 'revenue', 'fuelCost'],
    },
  },

  // Profit Insights
  {
    name: 'trukiq_profit_insights',
    description: 'Analyze financial performance and get optimization recommendations',
    inputSchema: {
      type: 'object',
      properties: {
        period: { type: 'string', description: 'Analysis period (Weekly, Monthly, Quarterly)' },
        revenue: { type: 'number', description: 'Total revenue' },
        miles: { type: 'number', description: 'Total miles' },
        fuelCost: { type: 'number', description: 'Fuel expenses' },
        maintenance: { type: 'number', description: 'Maintenance costs' },
        insurance: { type: 'number', description: 'Insurance costs' },
        otherExpenses: { type: 'number', description: 'Other operating expenses' },
      },
      required: ['revenue', 'miles', 'fuelCost'],
    },
  },

  // Geocoding
  {
    name: 'trukiq_geocode',
    description: 'Convert address to coordinates or coordinates to address',
    inputSchema: {
      type: 'object',
      properties: {
        address: { type: 'string', description: 'Address to geocode' },
        lat: { type: 'number', description: 'Latitude for reverse geocoding' },
        lon: { type: 'number', description: 'Longitude for reverse geocoding' },
      },
    },
  },
];

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result;

    switch (name) {
      case 'trukiq_route_analysis':
        result = await handleRouteAnalysis(args);
        break;

      case 'trukiq_weather':
        result = await handleWeather(args);
        break;

      case 'trukiq_fuel_prices':
        result = await handleFuelPrices(args);
        break;

      case 'trukiq_carrier_lookup':
        result = await handleCarrierLookup(args);
        break;

      case 'trukiq_load_recommendation':
        result = await handleLoadRecommendation(args);
        break;

      case 'trukiq_trip_analysis':
        result = await handleTripAnalysis(args);
        break;

      case 'trukiq_profit_insights':
        result = await handleProfitInsights(args);
        break;

      case 'trukiq_geocode':
        result = await handleGeocode(args);
        break;

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ error: error.message }),
        },
      ],
      isError: true,
    };
  }
});

// Tool handlers
async function handleRouteAnalysis(args) {
  const { origin, destination, includeWeather = true, includeFuel = true } = args;

  // Geocode addresses if needed
  let startCoords, endCoords;

  if (origin.includes(',')) {
    const [lat, lon] = origin.split(',').map(Number);
    startCoords = { lat, lon };
  } else {
    const geo = await routing.geocode(origin);
    if (!geo.success) throw new Error(`Could not geocode origin: ${origin}`);
    startCoords = geo.data;
  }

  if (destination.includes(',')) {
    const [lat, lon] = destination.split(',').map(Number);
    endCoords = { lat, lon };
  } else {
    const geo = await routing.geocode(destination);
    if (!geo.success) throw new Error(`Could not geocode destination: ${destination}`);
    endCoords = geo.data;
  }

  // Get route
  const routeResult = await routing.getRoute(
    startCoords.lon, startCoords.lat,
    endCoords.lon, endCoords.lat
  );

  if (!routeResult.success) throw new Error(routeResult.error);

  const response = {
    route: routeResult.data,
    origin: { address: origin, coordinates: startCoords },
    destination: { address: destination, coordinates: endCoords },
  };

  // Add weather if requested
  if (includeWeather) {
    const weatherResult = await weather.getWeatherForRoute(
      startCoords.lat, startCoords.lon,
      endCoords.lat, endCoords.lon
    );
    if (weatherResult.success) {
      response.weather = weatherResult.data;
    }
  }

  // Add fuel estimate if requested
  if (includeFuel) {
    const fuelResult = await fuel.calculateFuelCost(routeResult.data.distance.miles);
    if (fuelResult.success) {
      response.fuel = fuelResult.data;
    }
  }

  return response;
}

async function handleWeather(args) {
  const { lat, lon, address } = args;

  let coords = { lat, lon };

  if (address && !lat && !lon) {
    const geo = await routing.geocode(address);
    if (!geo.success) throw new Error(`Could not geocode: ${address}`);
    coords = geo.data;
  }

  return await weather.getWeatherByLocation(coords.lat, coords.lon);
}

async function handleFuelPrices(args) {
  const { state, miles, mpg = 6.5 } = args;

  if (miles) {
    return await fuel.calculateFuelCost(miles, mpg, state, config.eiaKey);
  }

  if (state) {
    return await fuel.getDieselPriceByState(state, config.eiaKey);
  }

  return await fuel.getDieselPrices(config.eiaKey);
}

async function handleCarrierLookup(args) {
  const { dotNumber, mcNumber } = args;

  if (dotNumber) {
    const validation = fmcsa.validateDOTNumber(dotNumber);
    if (!validation.valid) throw new Error('Invalid DOT number format');

    const result = await fmcsa.getCarrierByDOT(validation.normalized, config.fmcsaKey);
    if (result.success && result.data.operatingStatus) {
      result.data.insights = fmcsa.generateSafetyInsights(result.data);
    }
    return result;
  }

  if (mcNumber) {
    const validation = fmcsa.validateMCNumber(mcNumber);
    if (!validation.valid) throw new Error('Invalid MC number format');

    return await fmcsa.getCarrierByMC(validation.normalized, config.fmcsaKey);
  }

  throw new Error('Provide either dotNumber or mcNumber');
}

async function handleLoadRecommendation(args) {
  return await ai.generateLoadRecommendation(args, config);
}

async function handleTripAnalysis(args) {
  // Calculate MPG if not provided
  if (args.gallons && args.miles && !args.mpg) {
    args.mpg = (args.miles / args.gallons).toFixed(1);
  }

  return await ai.generateTripAnalysis(args, config);
}

async function handleProfitInsights(args) {
  // Calculate revenue per mile if not provided
  if (args.revenue && args.miles && !args.revenuePerMile) {
    args.revenuePerMile = (args.revenue / args.miles).toFixed(2);
  }

  return await ai.generateProfitInsights(args, config);
}

async function handleGeocode(args) {
  const { address, lat, lon } = args;

  if (address) {
    return await routing.geocode(address);
  }

  if (lat && lon) {
    return await routing.reverseGeocode(lat, lon);
  }

  throw new Error('Provide either address or lat/lon coordinates');
}

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('TrukIQ MCP Server running');
}

main().catch(console.error);
