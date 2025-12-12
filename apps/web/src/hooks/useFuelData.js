import { useState, useEffect } from "react";
import { isDemoDataEnabled } from "@/utils/demoMode";

// Demo fuel data for showcase/investor demos
const generateDemoFuelData = (truckId) => ({
  truck_id: truckId,
  current_mpg: (Math.random() * 1.5 + 6.5).toFixed(1), // 6.5-8.0 mpg
  avg_mpg_week: 7.2,
  avg_mpg_month: 7.1,
  fuel_cost_per_mile: 0.52,
  total_fuel_cost_week: 1248.50,
  total_fuel_cost_month: 4892.30,
  miles_until_empty: Math.floor(Math.random() * 100) + 350, // 350-450 miles
  last_fill_up: {
    date: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
    gallons: 125.4,
    price_per_gallon: 3.89,
    total_cost: 487.81,
    location: "Flying J - Gary, IN",
  },
  fuel_efficiency_trend: [
    { date: "Mon", mpg: 7.1 },
    { date: "Tue", mpg: 7.3 },
    { date: "Wed", mpg: 6.9 },
    { date: "Thu", mpg: 7.4 },
    { date: "Fri", mpg: 7.2 },
    { date: "Sat", mpg: 7.5 },
    { date: "Sun", mpg: 7.0 },
  ],
  nearby_fuel_stops: [
    { name: "Pilot - I-90 Exit 23", distance: 12.4, price: 3.79 },
    { name: "Love's - Hammond, IN", distance: 18.2, price: 3.85 },
    { name: "TA - Chicago Heights", distance: 25.1, price: 3.72 },
  ],
});

export function useFuelData(selectedTruck) {
  const [fuelData, setFuelData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (selectedTruck) {
      fetchFuelData(selectedTruck.id);
      const interval = setInterval(() => {
        fetchFuelData(selectedTruck.id);
      }, 3000); // Update every 3 seconds

      return () => clearInterval(interval);
    } else {
      setFuelData(null);
      setIsLoading(false);
      setError(null);
    }
  }, [selectedTruck]);

  const fetchFuelData = async (truckId) => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch(`/api/fuel?truck_id=${truckId}`);
      if (!response.ok) {
        throw new Error(`Error fetching fuel data: ${response.status}`);
      }
      const data = await response.json();

      // Only use demo data if demo mode is enabled
      if (!data || Object.keys(data).length === 0) {
        setFuelData(isDemoDataEnabled() ? generateDemoFuelData(truckId) : null);
      } else {
        setFuelData(data);
      }
    } catch (error) {
      console.error("Failed to fetch fuel data:", error);
      setError(error);
      // Only fall back to demo fuel data on error if demo mode is enabled
      setFuelData(isDemoDataEnabled() ? generateDemoFuelData(truckId) : null);
    } finally {
      setIsLoading(false);
    }
  };

  return { fuelData, isLoading, error, refetch: () => selectedTruck && fetchFuelData(selectedTruck.id) };
}
