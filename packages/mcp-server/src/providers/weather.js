/**
 * Weather Provider - Open-Meteo API (100% FREE, no API key)
 * https://open-meteo.com/
 */

const OPEN_METEO_BASE = 'https://api.open-meteo.com/v1';

export async function getWeatherForRoute(startLat, startLon, endLat, endLon) {
  try {
    // Get weather for start and end points
    const [startWeather, endWeather] = await Promise.all([
      fetchWeather(startLat, startLon),
      fetchWeather(endLat, endLon)
    ]);

    return {
      success: true,
      data: {
        origin: startWeather,
        destination: endWeather,
        insights: generateWeatherInsights(startWeather, endWeather)
      }
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function getWeatherByLocation(lat, lon) {
  try {
    const weather = await fetchWeather(lat, lon);
    return { success: true, data: weather };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function fetchWeather(lat, lon) {
  const url = `${OPEN_METEO_BASE}/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m&hourly=temperature_2m,precipitation_probability,visibility,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`;

  const response = await fetch(url);
  if (!response.ok) throw new Error('Weather API failed');

  const data = await response.json();

  return {
    current: {
      temperature: data.current.temperature_2m,
      humidity: data.current.relative_humidity_2m,
      precipitation: data.current.precipitation,
      weatherCode: data.current.weather_code,
      windSpeed: data.current.wind_speed_10m,
      windGusts: data.current.wind_gusts_10m,
      condition: weatherCodeToCondition(data.current.weather_code)
    },
    hourly: data.hourly,
    daily: data.daily,
    timezone: data.timezone
  };
}

function weatherCodeToCondition(code) {
  const conditions = {
    0: 'Clear sky',
    1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Foggy', 48: 'Depositing rime fog',
    51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
    61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers',
    85: 'Slight snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail'
  };
  return conditions[code] || 'Unknown';
}

function generateWeatherInsights(origin, destination) {
  const insights = [];

  // Check for hazardous conditions
  if (origin.current.windGusts > 40 || destination.current.windGusts > 40) {
    insights.push({
      type: 'warning',
      message: 'High wind gusts detected. Exercise caution with high-profile loads.',
      severity: 'high'
    });
  }

  if ([95, 96, 99].includes(origin.current.weatherCode) || [95, 96, 99].includes(destination.current.weatherCode)) {
    insights.push({
      type: 'alert',
      message: 'Thunderstorms in route area. Consider delaying departure.',
      severity: 'critical'
    });
  }

  if ([71, 73, 75, 77, 85, 86].includes(origin.current.weatherCode) || [71, 73, 75, 77, 85, 86].includes(destination.current.weatherCode)) {
    insights.push({
      type: 'warning',
      message: 'Snow conditions detected. Reduce speed and increase following distance.',
      severity: 'high'
    });
  }

  if (origin.current.precipitation > 5 || destination.current.precipitation > 5) {
    insights.push({
      type: 'caution',
      message: 'Heavy precipitation along route. Allow extra travel time.',
      severity: 'medium'
    });
  }

  if (insights.length === 0) {
    insights.push({
      type: 'info',
      message: 'Weather conditions favorable for travel.',
      severity: 'low'
    });
  }

  return insights;
}

export default { getWeatherForRoute, getWeatherByLocation };
