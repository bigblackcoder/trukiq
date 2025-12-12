import { useState, useEffect } from "react";
import { isDemoDataEnabled } from "@/utils/demoMode";

// Demo trucks for showcase/investor demos when no real data exists
const DEMO_TRUCKS = [
  {
    id: 1,
    nickname: "Big Blue",
    make: "Freightliner",
    model: "Cascadia",
    year: 2022,
    vin: "1FUJGBDV7CLBP8234",
    license_plate: "ABC-1234",
    is_active: true,
    fuel_type: "diesel",
    tank_capacity: 150,
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    nickname: "Road Runner",
    make: "Peterbilt",
    model: "579",
    year: 2021,
    vin: "1XPWD40X1ED215678",
    license_plate: "XYZ-5678",
    is_active: false,
    fuel_type: "diesel",
    tank_capacity: 140,
    created_at: new Date().toISOString(),
  },
];

export function useTruckData() {
  const [trucks, setTrucks] = useState([]);
  const [selectedTruck, setSelectedTruck] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTrucks();
  }, []);

  const fetchTrucks = async () => {
    try {
      setError(null);
      const response = await fetch("/api/trucks");
      if (!response.ok) {
        throw new Error(`Error fetching trucks: ${response.status}`);
      }
      const trucksData = await response.json();

      // Only use demo trucks if demo mode is enabled
      const demoEnabled = isDemoDataEnabled();
      const finalTrucks =
        trucksData.length > 0 ? trucksData : demoEnabled ? DEMO_TRUCKS : [];

      setTrucks(finalTrucks);
      if (finalTrucks.length > 0) {
        setSelectedTruck(
          finalTrucks.find((truck) => truck.is_active) || finalTrucks[0],
        );
      } else {
        setSelectedTruck(null);
      }
      setLoading(false);
    } catch (error) {
      console.error("Failed to fetch trucks:", error);
      setError(error);
      // Only fall back to demo trucks if demo mode is enabled
      if (isDemoDataEnabled()) {
        setTrucks(DEMO_TRUCKS);
        setSelectedTruck(DEMO_TRUCKS[0]);
      } else {
        setTrucks([]);
        setSelectedTruck(null);
      }
      setLoading(false);
    }
  };

  return { trucks, selectedTruck, setSelectedTruck, loading, error, refetch: fetchTrucks };
}
