/**
 * Routing Provider - OSRM & OpenRouteService (FREE)
 * OSRM: http://router.project-osrm.org (unlimited, public)
 * OpenRouteService: https://openrouteservice.org (2000 req/day free)
 */

const OSRM_BASE = 'https://router.project-osrm.org';
const ORS_BASE = 'https://api.openrouteservice.org';

export async function getRoute(startLon, startLat, endLon, endLat, options = {}) {
  try {
    // Use OSRM for basic routing (no API key needed)
    const route = await fetchOSRMRoute(startLon, startLat, endLon, endLat, options);

    return {
      success: true,
      data: {
        ...route,
        truckInsights: generateTruckInsights(route)
      }
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function fetchOSRMRoute(startLon, startLat, endLon, endLat, options = {}) {
  const profile = options.profile || 'driving'; // driving, car, bike, foot
  const coordinates = `${startLon},${startLat};${endLon},${endLat}`;

  const url = `${OSRM_BASE}/route/v1/${profile}/${coordinates}?overview=full&geometries=geojson&steps=true&annotations=true`;

  const response = await fetch(url);
  if (!response.ok) throw new Error('Routing API failed');

  const data = await response.json();

  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error('No route found');
  }

  const route = data.routes[0];

  return {
    distance: {
      meters: route.distance,
      miles: route.distance * 0.000621371,
      formatted: `${(route.distance * 0.000621371).toFixed(1)} miles`
    },
    duration: {
      seconds: route.duration,
      hours: route.duration / 3600,
      formatted: formatDuration(route.duration)
    },
    geometry: route.geometry,
    steps: route.legs[0]?.steps?.map(step => ({
      instruction: step.maneuver?.instruction || step.name,
      distance: step.distance,
      duration: step.duration,
      name: step.name
    })) || [],
    waypoints: data.waypoints
  };
}

function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

function generateTruckInsights(route) {
  const insights = [];
  const miles = route.distance.miles;
  const hours = route.duration.hours;

  // HOS compliance check
  if (hours > 11) {
    insights.push({
      type: 'hos_warning',
      message: `Route exceeds 11-hour driving limit. Plan for ${Math.ceil(hours / 11)} driving days.`,
      severity: 'high'
    });
  } else if (hours > 8) {
    insights.push({
      type: 'hos_reminder',
      message: '30-minute break required after 8 hours of driving.',
      severity: 'medium'
    });
  }

  // Fuel stop estimation (avg 6 MPG for trucks, 200 gallon tank)
  const estimatedFuelNeeded = miles / 6;
  const fuelStopsNeeded = Math.floor(estimatedFuelNeeded / 150); // 150 gallon fill-up

  if (fuelStopsNeeded > 0) {
    insights.push({
      type: 'fuel_planning',
      message: `Estimated fuel: ${estimatedFuelNeeded.toFixed(0)} gallons. Plan ${fuelStopsNeeded} fuel stop(s).`,
      severity: 'info'
    });
  }

  // Per-mile cost estimation
  const estimatedCostPerMile = 1.82; // Industry avg
  const totalCost = miles * estimatedCostPerMile;
  insights.push({
    type: 'cost_estimate',
    message: `Estimated operating cost: $${totalCost.toFixed(2)} ($${estimatedCostPerMile}/mile)`,
    severity: 'info'
  });

  return insights;
}

export async function geocode(address) {
  try {
    // Use Nominatim (OpenStreetMap) - FREE, 1 req/sec
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`;

    const response = await fetch(url, {
      headers: { 'User-Agent': 'TrukIQ/1.0' }
    });

    if (!response.ok) throw new Error('Geocoding failed');

    const data = await response.json();

    if (!data.length) {
      return { success: false, error: 'Address not found' };
    }

    return {
      success: true,
      data: {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon),
        displayName: data[0].display_name
      }
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function reverseGeocode(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`;

    const response = await fetch(url, {
      headers: { 'User-Agent': 'TrukIQ/1.0' }
    });

    if (!response.ok) throw new Error('Reverse geocoding failed');

    const data = await response.json();

    return {
      success: true,
      data: {
        address: data.address,
        displayName: data.display_name
      }
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export default { getRoute, geocode, reverseGeocode };
