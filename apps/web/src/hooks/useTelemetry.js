import { useState, useEffect } from "react";
import { isDemoDataEnabled } from "@/utils/demoMode";

// Demo telemetry data for showcase/investor demos
const generateDemoTelemetry = (truckId) => ({
  truck_id: truckId,
  speed: Math.floor(Math.random() * 20) + 55, // 55-75 mph
  engine_rpm: Math.floor(Math.random() * 400) + 1400, // 1400-1800 RPM
  fuel_level: Math.floor(Math.random() * 30) + 60, // 60-90%
  fuel_efficiency: Math.round((Math.random() * 1.5 + 6.5) * 10) / 10, // 6.5-8.0 mpg
  engine_temp: Math.floor(Math.random() * 20) + 185, // 185-205°F
  oil_pressure: Math.floor(Math.random() * 10) + 40, // 40-50 psi
  battery_voltage: (Math.random() * 0.5 + 13.5).toFixed(1), // 13.5-14.0V
  odometer: 125432 + Math.floor(Math.random() * 100),
  engine_hours: 4521.5,
  def_level: Math.floor(Math.random() * 15) + 75, // 75-90%
  tire_pressure_avg: Math.floor(Math.random() * 5) + 100, // 100-105 psi
  location_lat: 41.8781 + (Math.random() - 0.5) * 0.01, // Chicago area
  location_lng: -87.6298 + (Math.random() - 0.5) * 0.01,
  timestamp: new Date().toISOString(),
  // Grade intelligence data
  grade_percentage: Math.round((Math.random() * 6 - 3) * 10) / 10, // -3% to +3%
  total_weight: Math.floor(Math.random() * 20000) + 60000, // 60K-80K lbs
  brake_temp: Math.floor(Math.random() * 50) + 150, // 150-200°F
  air_pressure_primary: Math.floor(Math.random() * 20) + 110, // 110-130 PSI
  alerts: [
    {
      id: 1,
      type: "maintenance",
      priority: "high",
      message: "Oil change due in 500 miles",
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  driver_score: 87,
  eco_score: 82,
  safety_score: 91,
});

export function useTelemetry(selectedTruck) {
  const [telemetryData, setTelemetryData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (selectedTruck) {
      fetchTelemetryData(selectedTruck.id);
      const interval = setInterval(() => {
        fetchTelemetryData(selectedTruck.id);
      }, 3000); // Update every 3 seconds

      return () => clearInterval(interval);
    } else {
      setTelemetryData(null);
      setIsLoading(false);
      setError(null);
    }
  }, [selectedTruck]);

  const fetchTelemetryData = async (truckId) => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch(`/api/telemetry/${truckId}`);
      if (!response.ok) {
        throw new Error(`Error fetching telemetry: ${response.status}`);
      }
      const data = await response.json();

      // Only use demo data if demo mode is enabled
      if (!data || Object.keys(data).length === 0) {
        setTelemetryData(isDemoDataEnabled() ? generateDemoTelemetry(truckId) : null);
      } else {
        setTelemetryData(data);
      }
    } catch (error) {
      console.error("Failed to fetch telemetry:", error);
      setError(error);
      // Only fall back to demo telemetry on error if demo mode is enabled
      setTelemetryData(isDemoDataEnabled() ? generateDemoTelemetry(truckId) : null);
    } finally {
      setIsLoading(false);
    }
  };

  return { telemetryData, isLoading, error, refetch: () => selectedTruck && fetchTelemetryData(selectedTruck.id) };
}
