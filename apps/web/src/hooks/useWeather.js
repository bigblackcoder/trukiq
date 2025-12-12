/**
 * useWeather Hook
 * Fetches weather data for truck location or specified coordinates
 */

import { useState, useEffect, useCallback } from "react";
import { isDemoDataEnabled } from "@/utils/demoMode";

export function useWeather(location = null) {
  const [weather, setWeather] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchWeather = useCallback(async (lat, lng) => {
    if (!lat || !lng) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/weather?lat=${lat}&lng=${lng}`);
      const data = await response.json();

      if (data.success) {
        setWeather(data.data);
      } else {
        setError(data.error || "Failed to fetch weather");
      }
    } catch (err) {
      console.error("Weather fetch error:", err);
      setError("Failed to fetch weather data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchWeatherByCity = useCallback(async (city) => {
    if (!city) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
      const data = await response.json();

      if (data.success) {
        setWeather(data.data);
      } else {
        setError(data.error || "Failed to fetch weather");
      }
    } catch (err) {
      console.error("Weather fetch error:", err);
      setError("Failed to fetch weather data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Auto-fetch when location changes
  useEffect(() => {
    if (location?.lat && location?.lng) {
      fetchWeather(location.lat, location.lng);
    } else if (location?.city) {
      fetchWeatherByCity(location.city);
    } else {
      // Only default to Chicago in demo mode; otherwise do nothing until we have a real location
      if (isDemoDataEnabled()) {
        fetchWeatherByCity("Chicago");
      } else {
        setIsLoading(false);
      }
    }
  }, [location?.lat, location?.lng, location?.city, fetchWeather, fetchWeatherByCity]);

  // Refresh weather every 10 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      if (location?.lat && location?.lng) {
        fetchWeather(location.lat, location.lng);
      } else if (location?.city) {
        fetchWeatherByCity(location.city);
      }
    }, 10 * 60 * 1000);

    return () => clearInterval(interval);
  }, [location, fetchWeather, fetchWeatherByCity]);

  return {
    weather,
    isLoading,
    error,
    refetch: () => {
      if (location?.lat && location?.lng) {
        fetchWeather(location.lat, location.lng);
      } else if (location?.city) {
        fetchWeatherByCity(location.city);
      }
    },
  };
}

export default useWeather;
