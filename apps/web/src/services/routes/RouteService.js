/**
 * Route Service - Route and Elevation Data
 * Story 1.6: Route Service Integration
 *
 * Fetches route data including:
 * - Distance and driving time
 * - Elevation profile and grade segments
 * - Corridor identification for network matching
 *
 * Uses OpenRouteService free tier with corridor caching.
 */

// Region definitions for corridor identification
const REGIONS = {
  // Major metros
  chicago_metro: { lat: [41.5, 42.1], lng: [-88.5, -87.5] },
  dallas_metro: { lat: [32.5, 33.1], lng: [-97.5, -96.5] },
  la_basin: { lat: [33.7, 34.3], lng: [-118.5, -117.5] },
  atlanta_metro: { lat: [33.5, 34.0], lng: [-84.7, -84.0] },
  houston_metro: { lat: [29.5, 30.1], lng: [-95.8, -95.0] },
  phoenix_metro: { lat: [33.2, 33.8], lng: [-112.5, -111.7] },
  philadelphia_metro: { lat: [39.8, 40.2], lng: [-75.5, -74.9] },
  san_antonio_metro: { lat: [29.2, 29.7], lng: [-98.8, -98.2] },
  san_diego_metro: { lat: [32.5, 33.0], lng: [-117.4, -116.8] },
  denver_metro: { lat: [39.5, 40.0], lng: [-105.2, -104.7] },
  memphis_metro: { lat: [34.9, 35.4], lng: [-90.3, -89.7] },
  nashville_metro: { lat: [35.9, 36.4], lng: [-87.0, -86.5] },
  indianapolis_metro: { lat: [39.6, 40.0], lng: [-86.4, -85.9] },
  st_louis_metro: { lat: [38.4, 38.9], lng: [-90.6, -90.0] },
  kansas_city_metro: { lat: [38.9, 39.4], lng: [-94.9, -94.3] },
  columbus_metro: { lat: [39.8, 40.2], lng: [-83.2, -82.7] },
  charlotte_metro: { lat: [35.0, 35.5], lng: [-81.0, -80.5] },
  jacksonville_metro: { lat: [30.1, 30.6], lng: [-82.0, -81.4] },
  el_paso_metro: { lat: [31.5, 32.0], lng: [-106.7, -106.2] },
  laredo_metro: { lat: [27.3, 27.7], lng: [-99.7, -99.3] },
  // Corridor waypoints
  i35_oklahoma: { lat: [34.0, 37.0], lng: [-98.0, -97.0] },
  i40_amarillo: { lat: [34.5, 35.5], lng: [-102.5, -101.0] },
  i10_west_texas: { lat: [30.0, 32.0], lng: [-105.0, -100.0] },
  i80_wyoming: { lat: [40.5, 42.0], lng: [-111.0, -104.0] },
  i90_montana: { lat: [45.0, 47.0], lng: [-115.0, -104.0] },
  i70_kansas: { lat: [38.5, 39.5], lng: [-102.0, -94.5] },
  i44_missouri: { lat: [36.5, 38.0], lng: [-95.0, -90.5] },
};

export class RouteService {
  constructor(options = {}) {
    this.apiKey = options.apiKey || process.env.OPENROUTE_API_KEY;
    this.baseUrl = 'https://api.openrouteservice.org';
    this.cache = new Map(); // In-memory cache
    this.cacheTTL = options.cacheTTL || 7 * 24 * 60 * 60 * 1000; // 7 days default
  }

  /**
   * Get route data including distance, time, and elevation
   * @param {Object} origin - Origin {lat, lng}
   * @param {Object} destination - Destination {lat, lng}
   * @param {Object} truckProfile - Optional truck profile for routing
   * @returns {Object} Route data
   */
  async getRoute(origin, destination, truckProfile = null) {
    const cacheKey = this.getCacheKey(origin, destination);

    // Check cache first
    const cached = this.getFromCache(cacheKey);
    if (cached) {
      return { ...cached, from_cache: true };
    }

    try {
      // If no API key, use fallback estimation
      if (!this.apiKey) {
        console.warn('No OPENROUTE_API_KEY - using estimated route');
        return this.estimateRoute(origin, destination);
      }

      // Get route from OpenRouteService
      const routeData = await this.fetchRoute(origin, destination, truckProfile);

      // Get elevation profile
      const elevationData = await this.fetchElevation(routeData.geometry);

      // Process into our format
      const result = this.processRouteData(
        routeData,
        elevationData,
        origin,
        destination
      );

      // Cache the result
      this.setCache(cacheKey, result);

      return result;
    } catch (error) {
      console.error('RouteService.getRoute error:', error);

      // Fallback to estimation on API error
      return this.estimateRoute(origin, destination);
    }
  }

  /**
   * Fetch route from OpenRouteService
   * @param {Object} origin - Origin coordinates
   * @param {Object} destination - Destination coordinates
   * @param {Object} truckProfile - Truck profile for HGV routing
   * @returns {Object} Raw route response
   */
  async fetchRoute(origin, destination, truckProfile = null) {
    const url = `${this.baseUrl}/v2/directions/driving-hgv`;

    const body = {
      coordinates: [
        [origin.lng, origin.lat],
        [destination.lng, destination.lat],
      ],
      elevation: true,
      instructions: false,
      geometry_simplify: false,
    };

    // Add truck restrictions if profile provided
    if (truckProfile) {
      body.options = {
        vehicle_type: 'hgv',
        profile_params: {
          restrictions: {
            height: truckProfile.height_ft ? truckProfile.height_ft * 0.3048 : 4.0,
            weight: truckProfile.gvw_lbs ? truckProfile.gvw_lbs * 0.000453592 : 36,
          },
        },
      };
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: this.apiKey,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenRouteService error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    return data.routes?.[0] || data;
  }

  /**
   * Fetch elevation data for route geometry
   * @param {Object} geometry - Route geometry from ORS
   * @returns {Object} Elevation data
   */
  async fetchElevation(geometry) {
    // ORS includes elevation in the route response when elevation: true
    // Extract from 3D coordinates [lng, lat, elevation]
    if (!geometry?.coordinates) {
      return null;
    }

    const elevations = geometry.coordinates.map((coord) => ({
      lng: coord[0],
      lat: coord[1],
      elevation_m: coord[2] || 0,
    }));

    return elevations;
  }

  /**
   * Process raw route data into our format
   * @param {Object} routeData - Raw route response
   * @param {Array} elevationData - Elevation profile
   * @param {Object} origin - Origin coordinates
   * @param {Object} destination - Destination coordinates
   * @returns {Object} Processed route data
   */
  processRouteData(routeData, elevationData, origin, destination) {
    const summary = routeData.summary || {};
    const miles = (summary.distance || 0) / 1609.34; // meters to miles

    // Calculate grade segments from elevation
    const gradeSegments = this.calculateGradeSegments(elevationData, miles);

    // Calculate total elevation gain
    let elevationGain = 0;
    if (elevationData && elevationData.length > 1) {
      for (let i = 1; i < elevationData.length; i++) {
        const gain = elevationData[i].elevation_m - elevationData[i - 1].elevation_m;
        if (gain > 0) elevationGain += gain;
      }
    }

    // Identify corridor
    const corridorId = this.identifyCorridor(origin, destination);

    return {
      success: true,
      miles: Math.round(miles * 100) / 100,
      estimated_time_hours: Math.round((summary.duration || 0) / 3600 * 100) / 100,
      elevation_gain_ft: Math.round(elevationGain * 3.28084),
      grade_segments: gradeSegments,
      corridor_id: corridorId,
      bounds: routeData.bbox,
      from_cache: false,
    };
  }

  /**
   * Calculate grade segments from elevation profile
   * @param {Array} elevationData - Elevation points
   * @param {number} totalMiles - Total route miles
   * @returns {Array} Grade segments
   */
  calculateGradeSegments(elevationData, totalMiles) {
    if (!elevationData || elevationData.length < 2) {
      // No elevation data - assume flat
      return [{ start_mile: 0, end_mile: totalMiles, avg_grade: 0, distance: totalMiles }];
    }

    const segments = [];
    const segmentLength = 50; // miles per segment
    const numSegments = Math.ceil(totalMiles / segmentLength);
    const pointsPerSegment = Math.floor(elevationData.length / numSegments);

    for (let i = 0; i < numSegments; i++) {
      const startIdx = i * pointsPerSegment;
      const endIdx = Math.min((i + 1) * pointsPerSegment, elevationData.length - 1);

      const startElevation = elevationData[startIdx].elevation_m;
      const endElevation = elevationData[endIdx].elevation_m;
      const elevationChange = endElevation - startElevation;

      const startMile = (totalMiles / numSegments) * i;
      const endMile = (totalMiles / numSegments) * (i + 1);
      const segmentDistance = endMile - startMile;

      // Grade = rise / run * 100 (as percentage)
      // Convert segment distance to meters
      const runMeters = segmentDistance * 1609.34;
      const gradePct = runMeters > 0 ? (elevationChange / runMeters) * 100 : 0;

      segments.push({
        start_mile: Math.round(startMile * 10) / 10,
        end_mile: Math.round(endMile * 10) / 10,
        distance: Math.round(segmentDistance * 10) / 10,
        avg_grade: Math.round(gradePct * 100) / 100,
        elevation_start_ft: Math.round(startElevation * 3.28084),
        elevation_end_ft: Math.round(endElevation * 3.28084),
      });
    }

    return segments;
  }

  /**
   * Identify corridor from origin and destination
   * @param {Object} origin - Origin coordinates
   * @param {Object} destination - Destination coordinates
   * @returns {string} Corridor ID
   */
  identifyCorridor(origin, destination) {
    const originRegion = this.getRegion(origin.lat, origin.lng);
    const destRegion = this.getRegion(destination.lat, destination.lng);

    if (originRegion && destRegion) {
      // Alphabetical order for consistent corridor IDs
      const regions = [originRegion, destRegion].sort();
      return `${regions[0]}_to_${regions[1]}`;
    }

    // Fallback to coordinate-based ID
    const originKey = `${Math.round(origin.lat)}_${Math.round(origin.lng)}`;
    const destKey = `${Math.round(destination.lat)}_${Math.round(destination.lng)}`;
    return `${originKey}_to_${destKey}`;
  }

  /**
   * Get region name for coordinates
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @returns {string|null} Region name or null
   */
  getRegion(lat, lng) {
    for (const [region, bounds] of Object.entries(REGIONS)) {
      if (
        lat >= bounds.lat[0] &&
        lat <= bounds.lat[1] &&
        lng >= bounds.lng[0] &&
        lng <= bounds.lng[1]
      ) {
        return region;
      }
    }
    return null;
  }

  /**
   * Estimate route without API (fallback)
   * Uses Haversine distance with road factor
   * @param {Object} origin - Origin coordinates
   * @param {Object} destination - Destination coordinates
   * @returns {Object} Estimated route data
   */
  estimateRoute(origin, destination) {
    // Haversine distance
    const R = 3959; // Earth's radius in miles
    const dLat = this.toRad(destination.lat - origin.lat);
    const dLng = this.toRad(destination.lng - origin.lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(origin.lat)) *
        Math.cos(this.toRad(destination.lat)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const straightLine = R * c;

    // Road factor (roads aren't straight) - typically 1.2-1.4
    const roadFactor = 1.3;
    const miles = straightLine * roadFactor;

    // Estimate time at 55 mph average (including stops)
    const hours = miles / 55;

    // Estimate elevation based on regions
    const elevationGain = this.estimateElevation(origin, destination, miles);

    const corridorId = this.identifyCorridor(origin, destination);

    return {
      success: true,
      miles: Math.round(miles * 100) / 100,
      estimated_time_hours: Math.round(hours * 100) / 100,
      elevation_gain_ft: elevationGain,
      grade_segments: [
        {
          start_mile: 0,
          end_mile: miles,
          distance: miles,
          avg_grade: elevationGain > 2000 ? 1.5 : 0.5,
        },
      ],
      corridor_id: corridorId,
      estimated: true,
      from_cache: false,
    };
  }

  /**
   * Estimate elevation gain based on geography
   * @param {Object} origin - Origin coordinates
   * @param {Object} destination - Destination coordinates
   * @param {number} miles - Route miles
   * @returns {number} Estimated elevation gain in feet
   */
  estimateElevation(origin, destination, miles) {
    // Mountain regions
    const mountainousAreas = [
      { lat: [35, 42], lng: [-115, -104] }, // Rocky Mountains
      { lat: [32, 36], lng: [-118, -114] }, // Sierra Nevada / Mojave
      { lat: [35, 37], lng: [-83, -79] }, // Appalachians
      { lat: [45, 49], lng: [-122, -118] }, // Cascades
    ];

    const isOriginMountainous = mountainousAreas.some(
      (area) =>
        origin.lat >= area.lat[0] &&
        origin.lat <= area.lat[1] &&
        origin.lng >= area.lng[0] &&
        origin.lng <= area.lng[1]
    );

    const isDestMountainous = mountainousAreas.some(
      (area) =>
        destination.lat >= area.lat[0] &&
        destination.lat <= area.lat[1] &&
        destination.lng >= area.lng[0] &&
        destination.lng <= area.lng[1]
    );

    if (isOriginMountainous || isDestMountainous) {
      // Significant elevation changes
      return Math.round(miles * 15); // ~15 ft/mile average
    }

    // Flat regions (Great Plains, Gulf Coast)
    if (
      (origin.lat < 35 && origin.lng > -100) ||
      (destination.lat < 35 && destination.lng > -100)
    ) {
      return Math.round(miles * 3); // ~3 ft/mile
    }

    // Default moderate terrain
    return Math.round(miles * 8); // ~8 ft/mile
  }

  /**
   * Convert degrees to radians
   * @param {number} deg - Degrees
   * @returns {number} Radians
   */
  toRad(deg) {
    return (deg * Math.PI) / 180;
  }

  /**
   * Get cache key for route
   * @param {Object} origin - Origin coordinates
   * @param {Object} destination - Destination coordinates
   * @returns {string} Cache key
   */
  getCacheKey(origin, destination) {
    // Round to 2 decimal places for cache key (about 1km precision)
    const oLat = Math.round(origin.lat * 100) / 100;
    const oLng = Math.round(origin.lng * 100) / 100;
    const dLat = Math.round(destination.lat * 100) / 100;
    const dLng = Math.round(destination.lng * 100) / 100;
    return `${oLat},${oLng}-${dLat},${dLng}`;
  }

  /**
   * Get from cache
   * @param {string} key - Cache key
   * @returns {Object|null} Cached data or null
   */
  getFromCache(key) {
    const cached = this.cache.get(key);
    if (!cached) return null;

    if (Date.now() - cached.timestamp > this.cacheTTL) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Set cache
   * @param {string} key - Cache key
   * @param {Object} data - Data to cache
   */
  setCache(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear();
  }
}

// Export singleton instance
export const routeService = new RouteService();

export default RouteService;
