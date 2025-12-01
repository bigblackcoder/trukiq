/**
 * Weather API
 * Fetches weather data using Open-Meteo (free, no API key required)
 *
 * GET /api/weather?lat=41.8781&lng=-87.6298
 * GET /api/weather?city=Chicago
 */

// Weather condition codes from Open-Meteo
const WEATHER_CONDITIONS = {
  0: { label: "Clear", icon: "sun", severity: "good" },
  1: { label: "Mostly Clear", icon: "sun", severity: "good" },
  2: { label: "Partly Cloudy", icon: "cloud-sun", severity: "good" },
  3: { label: "Overcast", icon: "cloud", severity: "good" },
  45: { label: "Foggy", icon: "cloud-fog", severity: "caution" },
  48: { label: "Freezing Fog", icon: "cloud-fog", severity: "warning" },
  51: { label: "Light Drizzle", icon: "cloud-drizzle", severity: "caution" },
  53: { label: "Drizzle", icon: "cloud-drizzle", severity: "caution" },
  55: { label: "Heavy Drizzle", icon: "cloud-drizzle", severity: "caution" },
  56: { label: "Freezing Drizzle", icon: "cloud-drizzle", severity: "warning" },
  57: { label: "Heavy Freezing Drizzle", icon: "cloud-drizzle", severity: "danger" },
  61: { label: "Light Rain", icon: "cloud-rain", severity: "caution" },
  63: { label: "Rain", icon: "cloud-rain", severity: "caution" },
  65: { label: "Heavy Rain", icon: "cloud-rain", severity: "warning" },
  66: { label: "Freezing Rain", icon: "cloud-rain", severity: "danger" },
  67: { label: "Heavy Freezing Rain", icon: "cloud-rain", severity: "danger" },
  71: { label: "Light Snow", icon: "cloud-snow", severity: "warning" },
  73: { label: "Snow", icon: "cloud-snow", severity: "warning" },
  75: { label: "Heavy Snow", icon: "cloud-snow", severity: "danger" },
  77: { label: "Snow Grains", icon: "cloud-snow", severity: "warning" },
  80: { label: "Light Showers", icon: "cloud-rain", severity: "caution" },
  81: { label: "Showers", icon: "cloud-rain", severity: "caution" },
  82: { label: "Heavy Showers", icon: "cloud-rain", severity: "warning" },
  85: { label: "Light Snow Showers", icon: "cloud-snow", severity: "warning" },
  86: { label: "Heavy Snow Showers", icon: "cloud-snow", severity: "danger" },
  95: { label: "Thunderstorm", icon: "cloud-lightning", severity: "danger" },
  96: { label: "Thunderstorm + Hail", icon: "cloud-lightning", severity: "danger" },
  99: { label: "Heavy Thunderstorm + Hail", icon: "cloud-lightning", severity: "danger" },
};

// Geocoding cache to avoid repeated lookups
const geocodeCache = new Map();

async function geocodeCity(city) {
  if (geocodeCache.has(city.toLowerCase())) {
    return geocodeCache.get(city.toLowerCase());
  }

  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
  );
  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    return null;
  }

  const result = {
    lat: data.results[0].latitude,
    lng: data.results[0].longitude,
    name: data.results[0].name,
    state: data.results[0].admin1,
    country: data.results[0].country,
  };

  geocodeCache.set(city.toLowerCase(), result);
  return result;
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    let lat = url.searchParams.get("lat");
    let lng = url.searchParams.get("lng");
    const city = url.searchParams.get("city");

    // If city is provided, geocode it
    if (city && (!lat || !lng)) {
      const location = await geocodeCity(city);
      if (!location) {
        return Response.json(
          { success: false, error: "City not found" },
          { status: 404 }
        );
      }
      lat = location.lat;
      lng = location.lng;
    }

    if (!lat || !lng) {
      return Response.json(
        { success: false, error: "Latitude and longitude required" },
        { status: 400 }
      );
    }

    // Fetch weather from Open-Meteo
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,showers,snowfall,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=auto&forecast_days=3`;

    const response = await fetch(weatherUrl);
    const data = await response.json();

    if (data.error) {
      return Response.json(
        { success: false, error: data.reason || "Weather API error" },
        { status: 500 }
      );
    }

    // Parse current conditions
    const current = data.current;
    const weatherCode = current.weather_code;
    const condition = WEATHER_CONDITIONS[weatherCode] || { label: "Unknown", icon: "cloud", severity: "good" };

    // Calculate road condition based on weather
    const roadCondition = calculateRoadCondition(current, condition);

    // Parse hourly forecast (next 12 hours)
    const hourlyForecast = [];
    for (let i = 0; i < 12; i++) {
      const hourCode = data.hourly.weather_code[i];
      const hourCondition = WEATHER_CONDITIONS[hourCode] || { label: "Unknown", icon: "cloud", severity: "good" };
      hourlyForecast.push({
        time: data.hourly.time[i],
        temperature: Math.round(data.hourly.temperature_2m[i]),
        precipitation_probability: data.hourly.precipitation_probability[i],
        condition: hourCondition.label,
        icon: hourCondition.icon,
        severity: hourCondition.severity,
        wind_speed: Math.round(data.hourly.wind_speed_10m[i]),
      });
    }

    // Parse daily forecast
    const dailyForecast = data.daily.time.map((time, i) => {
      const dayCode = data.daily.weather_code[i];
      const dayCondition = WEATHER_CONDITIONS[dayCode] || { label: "Unknown", icon: "cloud", severity: "good" };
      return {
        date: time,
        high: Math.round(data.daily.temperature_2m_max[i]),
        low: Math.round(data.daily.temperature_2m_min[i]),
        precipitation: data.daily.precipitation_sum[i],
        precipitation_probability: data.daily.precipitation_probability_max[i],
        condition: dayCondition.label,
        icon: dayCondition.icon,
        severity: dayCondition.severity,
        wind_speed_max: Math.round(data.daily.wind_speed_10m_max[i]),
      };
    });

    // Generate driving alerts
    const alerts = generateDrivingAlerts(current, condition, roadCondition);

    return Response.json({
      success: true,
      data: {
        location: {
          latitude: parseFloat(lat),
          longitude: parseFloat(lng),
          timezone: data.timezone,
        },
        current: {
          temperature: Math.round(current.temperature_2m),
          feels_like: Math.round(current.apparent_temperature),
          humidity: current.relative_humidity_2m,
          condition: condition.label,
          icon: condition.icon,
          severity: condition.severity,
          wind_speed: Math.round(current.wind_speed_10m),
          wind_gusts: Math.round(current.wind_gusts_10m),
          wind_direction: current.wind_direction_10m,
          precipitation: current.precipitation,
          rain: current.rain,
          snow: current.snowfall,
        },
        road_condition: roadCondition,
        alerts: alerts,
        hourly: hourlyForecast,
        daily: dailyForecast,
        updated_at: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error("Weather API error:", error);
    return Response.json(
      { success: false, error: "Failed to fetch weather data" },
      { status: 500 }
    );
  }
}

/**
 * Calculate road condition based on weather
 */
function calculateRoadCondition(current, condition) {
  const temp = current.temperature_2m;
  const precipitation = current.precipitation;
  const rain = current.rain;
  const snow = current.snowfall;

  // Check for ice risk
  if (temp <= 32 && (precipitation > 0 || rain > 0)) {
    return {
      status: "icy",
      label: "Icy Conditions",
      color: "red",
      description: "Black ice possible. Reduce speed significantly.",
      speed_recommendation: "40-45 mph max",
    };
  }

  // Check for snow
  if (snow > 0) {
    if (snow > 0.5) {
      return {
        status: "snow_heavy",
        label: "Heavy Snow",
        color: "red",
        description: "Hazardous driving conditions. Consider stopping.",
        speed_recommendation: "35-40 mph max",
      };
    }
    return {
      status: "snow_light",
      label: "Snowy",
      color: "orange",
      description: "Snow-covered roads. Drive with caution.",
      speed_recommendation: "45-50 mph max",
    };
  }

  // Check for rain
  if (rain > 0 || precipitation > 0) {
    if (rain > 0.3 || precipitation > 0.3) {
      return {
        status: "wet_heavy",
        label: "Heavy Rain",
        color: "orange",
        description: "Hydroplaning risk. Increase following distance.",
        speed_recommendation: "50-55 mph max",
      };
    }
    return {
      status: "wet",
      label: "Wet Roads",
      color: "yellow",
      description: "Reduced traction. Use caution.",
      speed_recommendation: "55-60 mph",
    };
  }

  // Check for fog
  if ([45, 48].includes(current.weather_code)) {
    return {
      status: "fog",
      label: "Foggy",
      color: "orange",
      description: "Low visibility. Use fog lights.",
      speed_recommendation: "45-55 mph",
    };
  }

  // Check for high winds
  if (current.wind_speed_10m > 40 || current.wind_gusts_10m > 55) {
    return {
      status: "windy",
      label: "High Winds",
      color: "orange",
      description: "Crosswind risk for high-profile vehicles.",
      speed_recommendation: "55 mph max",
    };
  }

  // Clear conditions
  return {
    status: "dry",
    label: "Dry Roads",
    color: "green",
    description: "Good driving conditions.",
    speed_recommendation: "Normal speed limits",
  };
}

/**
 * Generate driving alerts based on conditions
 */
function generateDrivingAlerts(current, condition, roadCondition) {
  const alerts = [];

  // Severity-based alerts
  if (condition.severity === "danger") {
    alerts.push({
      type: "danger",
      title: "Severe Weather Alert",
      message: `${condition.label} conditions. Consider delaying travel or finding safe stopping point.`,
    });
  } else if (condition.severity === "warning") {
    alerts.push({
      type: "warning",
      title: "Weather Advisory",
      message: `${condition.label} may impact driving conditions. Use caution.`,
    });
  }

  // Temperature alerts
  if (current.temperature_2m <= 32) {
    alerts.push({
      type: "warning",
      title: "Freezing Temperatures",
      message: "Watch for icy patches, especially on bridges and overpasses.",
    });
  } else if (current.temperature_2m >= 100) {
    alerts.push({
      type: "caution",
      title: "Extreme Heat",
      message: "Monitor tire pressure and engine temperature closely.",
    });
  }

  // Wind alerts
  if (current.wind_gusts_10m > 55) {
    alerts.push({
      type: "warning",
      title: "High Wind Warning",
      message: `Wind gusts up to ${Math.round(current.wind_gusts_10m)} mph. High-profile vehicles use caution.`,
    });
  } else if (current.wind_speed_10m > 30) {
    alerts.push({
      type: "caution",
      title: "Windy Conditions",
      message: "Crosswinds may affect vehicle handling.",
    });
  }

  // Visibility alerts
  if ([45, 48].includes(current.weather_code)) {
    alerts.push({
      type: "warning",
      title: "Low Visibility",
      message: "Fog reducing visibility. Use low beams and reduce speed.",
    });
  }

  return alerts;
}
