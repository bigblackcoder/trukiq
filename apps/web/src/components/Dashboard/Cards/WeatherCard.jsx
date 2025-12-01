import { useState, useEffect } from "react";
import { Cloud, Sun, CloudRain, CloudSnow, CloudFog, CloudLightning, Wind, Eye, AlertTriangle, Thermometer } from "lucide-react";

export function WeatherCard({ location = "Chicago" }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchWeather();
  }, [location]);

  const fetchWeather = async () => {
    try {
      setLoading(true);
      // Use our new Open-Meteo based weather API
      const response = await fetch(
        `/api/weather?city=${encodeURIComponent(location)}`,
      );

      if (!response.ok) {
        throw new Error("Weather data unavailable");
      }

      const data = await response.json();
      if (data.success) {
        setWeather(data.data);
        setError(null);
      } else {
        throw new Error(data.error || "Weather unavailable");
      }
    } catch (err) {
      console.error("Weather fetch error:", err);
      setError("Weather unavailable");
    } finally {
      setLoading(false);
    }
  };

  const getWeatherIcon = (iconName, severity) => {
    const colorClass = severity === "danger" ? "#DC2626" :
                       severity === "warning" ? "#D97706" :
                       severity === "caution" ? "#F59E0B" : "#3B82F6";

    switch (iconName) {
      case "cloud-rain":
        return <CloudRain size={24} color={colorClass} />;
      case "cloud-snow":
        return <CloudSnow size={24} color={colorClass} />;
      case "cloud-fog":
        return <CloudFog size={24} color="#6B7280" />;
      case "cloud-lightning":
        return <CloudLightning size={24} color="#DC2626" />;
      case "cloud-drizzle":
        return <CloudRain size={24} color={colorClass} />;
      case "sun":
        return <Sun size={24} color="#F59E0B" />;
      case "cloud":
      case "cloud-sun":
      default:
        return <Cloud size={24} color="#6B7280" />;
    }
  };

  // Road condition color mapping
  const getRoadConditionStyle = (color) => {
    switch (color) {
      case "red":
        return { bg: "#FEE2E2", border: "#DC2626", text: "#DC2626" };
      case "orange":
        return { bg: "#FED7AA", border: "#D97706", text: "#D97706" };
      case "yellow":
        return { bg: "#FEF3C7", border: "#F59E0B", text: "#92400E" };
      case "green":
      default:
        return { bg: "#D1FAE5", border: "#059669", text: "#059669" };
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Route Weather
          </h3>
          <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
        </div>
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Route Weather
          </h3>
          <Cloud size={20} color="#6B7280" />
        </div>
        <p className="text-sm text-gray-500">{error}</p>
      </div>
    );
  }

  if (!weather?.current) {
    return null;
  }

  const { current, road_condition, alerts } = weather;
  const roadStyle = getRoadConditionStyle(road_condition?.color);

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
          Weather & Road Conditions
        </h3>
        {getWeatherIcon(current.icon, current.severity)}
      </div>

      <div className="space-y-4">
        {/* Location & Temperature */}
        <div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-gray-900">
              {current.temperature}°F
            </span>
            <span className="text-sm text-gray-500">
              Feels like {current.feels_like}°F
            </span>
          </div>
          <p className="text-sm font-medium text-gray-700 capitalize">
            {current.condition}
          </p>
        </div>

        {/* Road Condition Banner */}
        {road_condition && (
          <div
            className="p-3 rounded-lg border-l-4"
            style={{
              backgroundColor: roadStyle.bg,
              borderLeftColor: roadStyle.border,
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium" style={{ color: roadStyle.text }}>
                  {road_condition.label}
                </p>
                <p className="text-xs" style={{ color: roadStyle.text, opacity: 0.8 }}>
                  {road_condition.description}
                </p>
              </div>
              <p className="text-xs font-medium" style={{ color: roadStyle.text }}>
                {road_condition.speed_recommendation}
              </p>
            </div>
          </div>
        )}

        {/* Weather Details */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center space-x-2">
            <Wind size={16} color="#6B7280" />
            <span className="text-gray-600">
              {current.wind_speed} mph
              {current.wind_gusts > current.wind_speed + 10 && (
                <span className="text-orange-600 ml-1">
                  (gusts {current.wind_gusts})
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Thermometer size={16} color="#6B7280" />
            <span className="text-gray-600">
              {current.humidity}% humidity
            </span>
          </div>
        </div>

        {/* Driving Alerts */}
        {alerts && alerts.length > 0 && (
          <div className="space-y-2">
            {alerts.slice(0, 2).map((alert, index) => (
              <div
                key={index}
                className="flex items-start gap-2 p-2 rounded-lg text-xs"
                style={{
                  backgroundColor: alert.type === "danger" ? "#FEE2E2" :
                                   alert.type === "warning" ? "#FEF3C7" : "#FEF9C3",
                }}
              >
                <AlertTriangle
                  size={14}
                  color={alert.type === "danger" ? "#DC2626" :
                         alert.type === "warning" ? "#D97706" : "#CA8A04"}
                  className="flex-shrink-0 mt-0.5"
                />
                <div>
                  <p className="font-medium" style={{
                    color: alert.type === "danger" ? "#DC2626" :
                           alert.type === "warning" ? "#D97706" : "#CA8A04"
                  }}>
                    {alert.title}
                  </p>
                  <p style={{
                    color: alert.type === "danger" ? "#991B1B" :
                           alert.type === "warning" ? "#92400E" : "#854D0E",
                    opacity: 0.8
                  }}>
                    {alert.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Last Updated */}
        <p className="text-xs text-gray-400">
          Updated: {new Date(weather.updated_at).toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}
