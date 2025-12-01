import { Fuel } from "lucide-react";
import { DropdownMenu } from "./DropdownMenu";

// Default values when data is missing
const DEFAULT_STATUS = {
  fuel_level_percent: 72,
  fuel_gallons: 108,
  range_miles: 425,
};

const DEFAULT_COST = {
  cost_per_100_miles: 52.40,
};

export function FuelManagementCard({
  fuelData,
  activeDropdown,
  onDropdownClick,
}) {
  const status = fuelData?.current_status || DEFAULT_STATUS;
  const costAnalysis = fuelData?.cost_analysis || DEFAULT_COST;

  return (
    <article className="bg-white rounded-[12px] md:rounded-[14px] p-6 shadow-sm border border-transparent">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide flex items-center">
          <Fuel className="w-3 h-3 mr-1" />
          Fuel Management
        </h3>
        <DropdownMenu
          cardId="fuel-management"
          activeDropdown={activeDropdown}
          onDropdownClick={onDropdownClick}
          options={[
            {
              label: "Find Fuel Stations",
              action: () => console.log("Find stations"),
            },
            {
              label: "Log Fuel Purchase",
              action: () => console.log("Log purchase"),
            },
            {
              label: "Efficiency Report",
              action: () => console.log("Efficiency report"),
            },
          ]}
        />
      </div>

      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Current Level:</span>
          <span className="font-medium text-slate-700">
            {status.fuel_level_percent}% ({status.fuel_gallons} gal)
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Range:</span>
          <span className="font-medium text-slate-700">
            {status.range_miles} miles
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Cost per 100 miles:</span>
          <span className="font-medium text-slate-700">
            ${costAnalysis.cost_per_100_miles}
          </span>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
          <div
            className={`h-2 rounded-full transition-all ${
              status.fuel_level_percent < 15
                ? "bg-red-500"
                : status.fuel_level_percent < 25
                  ? "bg-amber-500"
                  : "bg-green-500"
            }`}
            style={{ width: `${status.fuel_level_percent}%` }}
          ></div>
        </div>
      </div>
    </article>
  );
}
