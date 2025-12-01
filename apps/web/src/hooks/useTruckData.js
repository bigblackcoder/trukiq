import { useState, useEffect } from "react";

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

  useEffect(() => {
    fetchTrucks();
  }, []);

  const fetchTrucks = async () => {
    try {
      const response = await fetch("/api/trucks");
      if (!response.ok) {
        throw new Error(`Error fetching trucks: ${response.status}`);
      }
      const trucksData = await response.json();

      // Use demo trucks if API returns empty array (for demo/showcase)
      const finalTrucks = trucksData.length > 0 ? trucksData : DEMO_TRUCKS;

      setTrucks(finalTrucks);
      if (finalTrucks.length > 0) {
        setSelectedTruck(
          finalTrucks.find((truck) => truck.is_active) || finalTrucks[0],
        );
      }
      setLoading(false);
    } catch (error) {
      console.error("Failed to fetch trucks:", error);
      // Fallback to demo trucks on error
      setTrucks(DEMO_TRUCKS);
      setSelectedTruck(DEMO_TRUCKS[0]);
      setLoading(false);
    }
  };

  return { trucks, selectedTruck, setSelectedTruck, loading };
}
