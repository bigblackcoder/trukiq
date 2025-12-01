import { AlertTriangle, CheckCircle } from "lucide-react";
import { DropdownMenu } from "./DropdownMenu";

export function EngineDiagnosticsCard({
  telemetryData,
  activeDropdown,
  onDropdownClick,
}) {
  const diagnostics = [
    {
      name: "Engine Temp",
      value: `${Math.round(telemetryData.engine_temp)}°F`,
      status: telemetryData.engine_temp > 200 ? "warning" : "normal",
    },
    {
      name: "Oil Pressure",
      value: `${Math.round(telemetryData.oil_pressure)} PSI`,
      status: telemetryData.oil_pressure < 30 ? "warning" : "normal",
    },
    {
      name: "Fuel Level",
      value: `${Math.round(telemetryData.fuel_level)}%`,
      status: telemetryData.fuel_level < 25 ? "warning" : "normal",
    },
  ];

  return (
    <article className="bg-white rounded-[12px] md:rounded-[14px] p-6 shadow-sm border border-transparent">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide">
          Engine Diagnostics
        </h3>
        <DropdownMenu
          cardId="engine-diagnostics"
          activeDropdown={activeDropdown}
          onDropdownClick={onDropdownClick}
          options={[
            {
              label: "Engine Status",
              action: () => console.log("Engine status"),
            },
            {
              label: "Performance Trends",
              action: () => console.log("Performance trends"),
            },
            {
              label: "Maintenance Schedule",
              action: () => console.log("Maintenance"),
            },
          ]}
        />
      </div>

      <div className="space-y-3">
        {diagnostics.map((item, index) => (
          <div key={index} className="flex justify-between items-center">
            <span className="text-sm text-slate-700">{item.name}</span>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-slate-700">
                {item.value}
              </span>
              {item.status === "warning" ? (
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              ) : (
                <CheckCircle className="w-4 h-4 text-green-500" />
              )}
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
