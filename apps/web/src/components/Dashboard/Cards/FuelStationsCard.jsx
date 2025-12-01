import { Navigation } from "lucide-react";
import { DropdownMenu } from "./DropdownMenu";

// Default nearby fuel stations when data is missing
const DEFAULT_STATIONS = [
  { name: "Pilot - I-90 Exit 23", distance: 12.4, diesel_price: 3.79, in_range: true },
  { name: "Love's - Hammond, IN", distance: 18.2, diesel_price: 3.85, in_range: true },
  { name: "TA - Chicago Heights", distance: 25.1, diesel_price: 3.72, in_range: true },
];

const DEFAULT_RECOMMENDATIONS = {
  cheapest_station: { name: "TA - Chicago Heights", diesel_price: 3.72 },
};

export function FuelStationsCard({
  fuelData,
  activeDropdown,
  onDropdownClick,
}) {
  const stations = fuelData?.fuel_stations || DEFAULT_STATIONS;
  const nearbyStations = stations.slice(0, 3);
  const recommendations = fuelData?.recommendations || DEFAULT_RECOMMENDATIONS;

  return (
    <article className="bg-white rounded-[12px] md:rounded-[14px] p-6 shadow-sm border border-transparent">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide flex items-center">
          <Navigation className="w-3 h-3 mr-1" />
          Nearby Fuel Stations
        </h3>
        <DropdownMenu
          cardId="fuel-stations"
          activeDropdown={activeDropdown}
          onDropdownClick={onDropdownClick}
          options={[
            {
              label: "View All Stations",
              action: () => console.log("View all"),
            },
            {
              label: "Filter by Price",
              action: () => console.log("Filter price"),
            },
            { label: "Navigation", action: () => console.log("Navigation") },
          ]}
        />
      </div>

      <div className="space-y-3">
        {nearbyStations.map((station, index) => (
          <div key={index} className="flex justify-between items-center">
            <div>
              <div className="text-sm font-medium text-slate-700">
                {station.name}
              </div>
              <div className="text-xs text-slate-500">
                {station.distance} mi
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-medium text-slate-700">
                ${station.diesel_price}
              </div>
              <div
                className={`text-xs ${station.in_range ? "text-green-600" : "text-amber-600"}`}
              >
                {station.in_range ? "In Range" : "Out of Range"}
              </div>
            </div>
          </div>
        ))}

        <div className="mt-3 pt-3 border-t text-xs text-slate-500">
          Best Price: {recommendations.cheapest_station?.name || "N/A"} at $
          {recommendations.cheapest_station?.diesel_price || "N/A"}
        </div>
      </div>
    </article>
  );
}
