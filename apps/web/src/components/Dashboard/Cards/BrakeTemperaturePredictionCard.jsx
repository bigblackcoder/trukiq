import { Clock } from "lucide-react";
import { DropdownMenu } from "./DropdownMenu";

export function BrakeTemperaturePredictionCard({
  predictions,
  currentTemp,
  activeDropdown,
  onDropdownClick,
}) {
  const maxTemp = Math.max(...predictions.map((p) => p.predicted_brake_temp));
  const criticalPredictions = predictions.filter(
    (p) => p.predicted_brake_temp > 250,
  );

  return (
    <article className="bg-white rounded-[12px] md:rounded-[14px] p-6 shadow-sm border border-transparent">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide flex items-center">
          <Clock className="w-3 h-3 mr-1" />
          Brake Temp Prediction
        </h3>
        <DropdownMenu
          cardId="brake-prediction"
          activeDropdown={activeDropdown}
          onDropdownClick={onDropdownClick}
          options={[
            {
              label: "View Predictions",
              action: () => console.log("View predictions"),
            },
            { label: "Set Alerts", action: () => console.log("Set alerts") },
            {
              label: "Maintenance Schedule",
              action: () => console.log("Maintenance"),
            },
          ]}
        />
      </div>

      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Current Temperature:</span>
          <span className="font-medium text-slate-700">
            {Math.round(currentTemp)}°F
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Max Predicted:</span>
          <span
            className={`font-medium ${maxTemp > 250 ? "text-red-600" : maxTemp > 200 ? "text-amber-600" : "text-green-600"}`}
          >
            {Math.round(maxTemp)}°F
          </span>
        </div>

        {criticalPredictions.length > 0 && (
          <div className="mt-3 p-2 bg-red-50 rounded border-l-2 border-red-500">
            <div className="text-xs text-red-800 font-medium">
              ⚠️ Critical temp predicted at {criticalPredictions[0].mile} miles
            </div>
          </div>
        )}

        <div className="mt-3 space-y-1">
          <div className="text-xs text-slate-500 mb-1">Next 5 miles:</div>
          {predictions.slice(0, 10).map((pred, index) => (
            <div key={index} className="flex justify-between text-xs">
              <span className="text-slate-500">{pred.mile} mi</span>
              <div className="flex items-center space-x-2">
                <span
                  className={`font-medium ${
                    pred.predicted_brake_temp > 250
                      ? "text-red-600"
                      : pred.predicted_brake_temp > 200
                        ? "text-amber-600"
                        : "text-slate-600"
                  }`}
                >
                  {pred.predicted_brake_temp}°F
                </span>
                {pred.grade_percentage < -2 && (
                  <span className="text-red-500">
                    ↓{Math.abs(pred.grade_percentage)}%
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
