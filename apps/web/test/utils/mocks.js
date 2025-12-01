/**
 * Test Mocks
 * Mock data factories for testing
 */

/**
 * Mock user session
 */
export const mockUser = {
  id: "test-user-123",
  email: "test@example.com",
  name: "Test User",
  image: null,
};

export const mockSession = {
  user: mockUser,
  expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
};

/**
 * Mock truck data
 */
export const mockTruck = {
  id: "truck-001",
  name: "Big Blue",
  class: "Class 8",
  equipment_type: "Dry Van",
  year: 2021,
  avg_mpg: 6.5,
  status: "active",
};

export const mockTrucks = [
  mockTruck,
  {
    id: "truck-002",
    name: "Red Rider",
    class: "Class 8",
    equipment_type: "Reefer",
    year: 2020,
    avg_mpg: 6.2,
    status: "active",
  },
  {
    id: "truck-003",
    name: "Night Hauler",
    class: "Class 8",
    equipment_type: "Flatbed",
    year: 2022,
    avg_mpg: 6.8,
    status: "maintenance",
  },
];

/**
 * Mock prediction data
 */
export const mockPrediction = {
  id: "pred-001",
  user_id: mockUser.id,
  truck_id: mockTruck.id,
  origin: "Los Angeles, CA",
  origin_lat: 34.0522,
  origin_lng: -118.2437,
  destination: "Phoenix, AZ",
  destination_lat: 33.4484,
  destination_lng: -112.074,
  distance_miles: 372,
  predicted_fuel_gallons: 57.2,
  predicted_fuel_cost: 228.8,
  predicted_profit: 847.2,
  rate_per_mile: 2.89,
  confidence: 0.82,
  recommendation: "TAKE",
  load_weight: 42000,
  rate: 1076,
  created_at: new Date().toISOString(),
};

export const mockPredictions = [
  mockPrediction,
  {
    ...mockPrediction,
    id: "pred-002",
    destination: "Denver, CO",
    predicted_profit: 1245.5,
    confidence: 0.91,
    recommendation: "TAKE",
  },
  {
    ...mockPrediction,
    id: "pred-003",
    destination: "Salt Lake City, UT",
    predicted_profit: -125.3,
    confidence: 0.65,
    recommendation: "PASS",
  },
];

/**
 * Mock trip completion data
 */
export const mockTripCompletion = {
  id: "trip-001",
  prediction_id: mockPrediction.id,
  actual_fuel_gallons: 55.8,
  actual_fuel_cost: 223.2,
  actual_revenue: 1076,
  actual_profit: 852.8,
  actual_time_hours: 6.5,
  actual_rate_per_mile: 2.89,
  variance_fuel: -2.4,
  variance_profit: 5.6,
  variance_time: 0.5,
  tags: ["on_time", "good_weather"],
  notes: "Smooth trip, no issues",
  created_at: new Date().toISOString(),
};

/**
 * Mock network corridor data
 */
export const mockCorridorStats = {
  origin_region: "CA-South",
  destination_region: "AZ-Central",
  driver_count: 127,
  avg_mpg: 6.45,
  avg_profit_per_mile: 0.42,
  confidence: 0.85,
  stats_by_class: {
    "Class 8": { avg_mpg: 6.4, sample_size: 98 },
    "Class 7": { avg_mpg: 7.1, sample_size: 29 },
  },
  seasonal_factors: {
    winter: 0.95,
    spring: 1.0,
    summer: 0.92,
    fall: 1.02,
  },
  last_updated: new Date().toISOString(),
};

/**
 * Mock feed item
 */
export const mockFeedItem = {
  id: "feed-001",
  prediction_id: mockPrediction.id,
  origin: mockPrediction.origin,
  destination: mockPrediction.destination,
  predicted_profit: mockPrediction.predicted_profit,
  rate_per_mile: mockPrediction.rate_per_mile,
  confidence: mockPrediction.confidence,
  recommendation: mockPrediction.recommendation,
  distance_miles: mockPrediction.distance_miles,
  is_preferred_corridor: true,
  created_at: new Date().toISOString(),
};

export const mockFeedItems = [
  mockFeedItem,
  {
    ...mockFeedItem,
    id: "feed-002",
    destination: "Las Vegas, NV",
    predicted_profit: 625.0,
    recommendation: "CONSIDER",
    is_preferred_corridor: false,
  },
  {
    ...mockFeedItem,
    id: "feed-003",
    destination: "Portland, OR",
    predicted_profit: -85.0,
    recommendation: "PASS",
    confidence: 0.58,
    is_preferred_corridor: false,
  },
];

/**
 * Mock AI settings
 */
export const mockAISettings = {
  equipment: {
    truck_class: "Class 8",
    equipment_type: "Dry Van",
    engine_size: "15L",
    year: "2021",
    avg_mpg: "6.5",
  },
  costs: {
    fuel_price_per_gallon: "4.00",
    cost_per_mile: "1.85",
    driver_pay_per_mile: "0.55",
    insurance_per_mile: "0.12",
    maintenance_per_mile: "0.18",
  },
  routes: {
    home_base: "Los Angeles, CA",
    preferred_corridors: ["CA-AZ", "CA-NV", "CA-TX"],
    max_deadhead_miles: "150",
    avoid_regions: [],
  },
  onboarding_completed: true,
};

/**
 * Mock goals
 */
export const mockGoals = [
  {
    id: "monthly_profit",
    name: "Monthly Profit",
    target: 8000,
    current: 5420,
    unit: "$",
    period: "month",
  },
  {
    id: "trips_per_week",
    name: "Trips Per Week",
    target: 6,
    current: 4,
    unit: "trips",
    period: "week",
  },
  {
    id: "avg_rpm",
    name: "Average $/Mile",
    target: 2.75,
    current: 2.62,
    unit: "$/mi",
    period: "month",
  },
];

/**
 * Mock notification preferences
 */
export const mockNotificationPreferences = {
  push_enabled: true,
  email_enabled: false,
  new_load_recommendations: true,
  trip_completion_reminders: true,
  weekly_insights: true,
  network_updates: false,
  quiet_hours_start: "22:00",
  quiet_hours_end: "07:00",
  min_profit_threshold: 500,
  recommendation_filter: "take_consider",
};

/**
 * Mock insights summary
 */
export const mockInsightsSummary = {
  period: "30d",
  total_trips: 18,
  total_profit: 5420,
  avg_profit_per_trip: 301.11,
  avg_rate_per_mile: 2.62,
  accuracy: {
    overall: 0.87,
    profit: 0.85,
    fuel: 0.91,
    time: 0.84,
  },
  top_routes: [
    { corridor: "LA → Phoenix", trips: 6, total_profit: 2100, avg_rpm: 2.78 },
    { corridor: "LA → Las Vegas", trips: 5, total_profit: 1650, avg_rpm: 2.55 },
    { corridor: "LA → Denver", trips: 4, total_profit: 1200, avg_rpm: 2.45 },
  ],
  trend: "up",
  period_comparison: {
    profit_change: 12.5,
    trips_change: 2,
    rpm_change: 0.08,
  },
};

/**
 * Mock driver model
 */
export const mockDriverModel = {
  user_id: mockUser.id,
  efficiency_factor: 1.05,
  trip_count: 25,
  avg_variance_fuel: -0.02,
  avg_variance_profit: 0.03,
  preferred_corridors: ["CA-AZ", "CA-NV"],
  last_updated: new Date().toISOString(),
};

/**
 * Factory functions for creating variations
 */
export function createMockPrediction(overrides = {}) {
  return {
    ...mockPrediction,
    id: `pred-${Date.now()}`,
    ...overrides,
  };
}

export function createMockTripCompletion(overrides = {}) {
  return {
    ...mockTripCompletion,
    id: `trip-${Date.now()}`,
    ...overrides,
  };
}

export function createMockFeedItem(overrides = {}) {
  return {
    ...mockFeedItem,
    id: `feed-${Date.now()}`,
    ...overrides,
  };
}
