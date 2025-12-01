import { AlertCircle, AlertTriangle } from "lucide-react";

export function CriticalAlertBanner({ alerts }) {
  if (alerts.length === 0) return null;

  return (
    <div className="bg-red-50 border-l-4 border-red-500 p-4 mx-6 mt-6 rounded">
      <div className="flex">
        <AlertCircle className="h-5 w-5 text-red-500" />
        <div className="ml-3">
          <h3 className="text-sm font-bold text-red-800">
            CRITICAL ALERTS - IMMEDIATE ACTION REQUIRED
          </h3>
          <div className="mt-2 text-sm text-red-700 space-y-1">
            {alerts.map((alert, index) => (
              <div key={index} className="flex justify-between">
                <span>
                  {alert.message}: {alert.value}
                </span>
                <span className="font-medium">{alert.recommendation}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function HighPriorityAlertBanner({ alerts }) {
  if (alerts.length === 0) return null;

  return (
    <div className="bg-amber-50 border-l-4 border-amber-400 p-4 mx-6 mt-6 rounded">
      <div className="flex">
        <AlertTriangle className="h-5 w-5 text-amber-400" />
        <div className="ml-3">
          <h3 className="text-sm font-medium text-amber-800">
            Smart Alerts - Grade Intelligence
          </h3>
          <div className="mt-2 text-sm text-amber-700 space-y-1">
            {alerts.map((alert, index) => (
              <div key={index} className="flex justify-between items-center">
                <span>{alert.message}</span>
                <span className="font-medium">{alert.recommendation}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
