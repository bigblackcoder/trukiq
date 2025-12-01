/**
 * Variance Display Component
 * Story 3.3: Variance Display Component
 *
 * Displays side-by-side comparison of predicted vs actual trip results:
 * - Predicted values on left
 * - Actual values on right
 * - Color-coded variance indicators
 * - Accuracy badge
 */

import {
  TrendingUp,
  TrendingDown,
  Target,
  Fuel,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  Minus,
} from "lucide-react";

export function VarianceDisplay({ predicted, actual, variance }) {
  if (!predicted || !actual) return null;

  // Calculate overall accuracy based on profit variance
  const profitAccuracy = 100 - Math.abs(variance?.profit_percent || 0);
  const accuracyLevel = getAccuracyLevel(profitAccuracy);

  return (
    <div className="bg-white rounded-[12px] md:rounded-[14px] shadow-sm border overflow-hidden">
      {/* Header with Accuracy Badge */}
      <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-700 flex items-center gap-2">
          <Target className="w-4 h-4 text-blue-500" />
          Prediction vs Actual
        </h3>
        <AccuracyBadge accuracy={profitAccuracy} level={accuracyLevel} />
      </div>

      {/* Comparison Grid */}
      <div className="p-6 space-y-4">
        {/* Profit Comparison - Featured */}
        <div className="bg-gradient-to-r from-slate-50 to-slate-100 rounded-lg p-4 border border-slate-200">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">
            Profit
          </div>
          <div className="grid grid-cols-3 gap-4 items-center">
            <div className="text-center">
              <p className="text-xs text-slate-400 mb-1">Predicted</p>
              <p className={`text-xl font-bold ${predicted.profit >= 0 ? "text-green-600" : "text-red-600"}`}>
                {predicted.profit >= 0 ? "+" : ""}${predicted.profit?.toFixed(2)}
              </p>
            </div>
            <div className="text-center">
              <VarianceArrow value={variance?.profit_percent} />
              <p className="text-xs text-slate-500 mt-1">
                {formatVariance(variance?.profit_percent)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-400 mb-1">Actual</p>
              <p className={`text-xl font-bold ${actual.profit >= 0 ? "text-green-600" : "text-red-600"}`}>
                {actual.profit >= 0 ? "+" : ""}${actual.profit?.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {/* Other Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Fuel Gallons */}
          <ComparisonCard
            icon={<Fuel className="w-4 h-4 text-amber-500" />}
            label="Fuel Used"
            predicted={`${predicted.fuel_gallons?.toFixed(1)} gal`}
            actual={`${actual.fuel_gallons?.toFixed(1)} gal`}
            variance={variance?.fuel_percent}
            invertColor={true} // Lower is better for fuel
          />

          {/* Fuel Cost */}
          <ComparisonCard
            icon={<DollarSign className="w-4 h-4 text-red-500" />}
            label="Fuel Cost"
            predicted={`$${predicted.fuel_cost?.toFixed(2)}`}
            actual={`$${actual.fuel_cost?.toFixed(2)}`}
            variance={calculateVariancePercent(actual.fuel_cost, predicted.fuel_cost)}
            invertColor={true} // Lower is better for cost
          />

          {/* Time */}
          <ComparisonCard
            icon={<Clock className="w-4 h-4 text-blue-500" />}
            label="Trip Time"
            predicted={`${predicted.time_hours?.toFixed(1)} hrs`}
            actual={`${actual.time_hours?.toFixed(1)} hrs`}
            variance={variance?.time_percent}
            invertColor={true} // Lower is better for time
          />
        </div>

        {/* MPG Comparison */}
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-blue-500 font-medium mb-1">Fuel Efficiency</p>
              <p className="text-sm text-slate-600">
                Predicted: <span className="font-semibold">{(predicted.fuel_gallons > 0 ? predicted.miles / predicted.fuel_gallons : 0).toFixed(1)} MPG</span>
                {" → "}
                Actual: <span className="font-semibold">{actual.mpg?.toFixed(1)} MPG</span>
              </p>
            </div>
            <MpgDelta predicted={predicted.fuel_gallons > 0 ? predicted.miles / predicted.fuel_gallons : 0} actual={actual.mpg} />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Accuracy Badge Component
 */
function AccuracyBadge({ accuracy, level }) {
  const styles = {
    excellent: "bg-green-100 text-green-700 border-green-200",
    good: "bg-blue-100 text-blue-700 border-blue-200",
    fair: "bg-amber-100 text-amber-700 border-amber-200",
    poor: "bg-red-100 text-red-700 border-red-200",
  };

  const icons = {
    excellent: <CheckCircle className="w-3.5 h-3.5" />,
    good: <CheckCircle className="w-3.5 h-3.5" />,
    fair: <Minus className="w-3.5 h-3.5" />,
    poor: <XCircle className="w-3.5 h-3.5" />,
  };

  const labels = {
    excellent: "Excellent",
    good: "Good",
    fair: "Fair",
    poor: "Needs Improvement",
  };

  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${styles[level]}`}>
      {icons[level]}
      <span>{labels[level]} ({Math.max(0, accuracy).toFixed(0)}%)</span>
    </div>
  );
}

/**
 * Comparison Card Component
 */
function ComparisonCard({ icon, label, predicted, actual, variance, invertColor = false }) {
  const isPositive = invertColor ? variance < 0 : variance > 0;
  const isNeutral = Math.abs(variance || 0) < 2;

  return (
    <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
      <div className="flex items-center gap-1.5 mb-2">
        {icon}
        <span className="text-xs font-medium text-slate-500">{label}</span>
      </div>
      <div className="flex justify-between items-end">
        <div>
          <p className="text-xs text-slate-400">Predicted</p>
          <p className="text-sm font-medium text-slate-600">{predicted}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Actual</p>
          <p className="text-sm font-medium text-slate-700">{actual}</p>
        </div>
      </div>
      {variance !== undefined && (
        <div className={`mt-2 text-xs font-medium text-center py-1 rounded ${
          isNeutral
            ? "bg-slate-100 text-slate-500"
            : isPositive
              ? "bg-green-100 text-green-600"
              : "bg-red-100 text-red-600"
        }`}>
          {formatVariance(variance)}
        </div>
      )}
    </div>
  );
}

/**
 * Variance Arrow Component
 */
function VarianceArrow({ value }) {
  if (value === undefined || value === null) return null;

  const absValue = Math.abs(value);

  if (absValue < 2) {
    return (
      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center mx-auto">
        <Minus className="w-4 h-4 text-slate-400" />
      </div>
    );
  }

  if (value > 0) {
    return (
      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center mx-auto">
        <TrendingUp className="w-4 h-4 text-green-600" />
      </div>
    );
  }

  return (
    <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center mx-auto">
      <TrendingDown className="w-4 h-4 text-red-600" />
    </div>
  );
}

/**
 * MPG Delta Component
 */
function MpgDelta({ predicted, actual }) {
  const delta = actual - predicted;
  const isPositive = delta > 0;
  const isNeutral = Math.abs(delta) < 0.3;

  return (
    <div className={`px-3 py-1.5 rounded-lg ${
      isNeutral
        ? "bg-slate-100 text-slate-600"
        : isPositive
          ? "bg-green-100 text-green-700"
          : "bg-red-100 text-red-700"
    }`}>
      <span className="text-sm font-semibold">
        {isPositive ? "+" : ""}{delta.toFixed(1)} MPG
      </span>
    </div>
  );
}

/**
 * Helper: Get accuracy level from percentage
 */
function getAccuracyLevel(accuracy) {
  if (accuracy >= 90) return "excellent";
  if (accuracy >= 75) return "good";
  if (accuracy >= 50) return "fair";
  return "poor";
}

/**
 * Helper: Format variance percentage
 */
function formatVariance(value) {
  if (value === undefined || value === null) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

/**
 * Helper: Calculate variance percentage
 */
function calculateVariancePercent(actual, predicted) {
  if (!predicted || predicted === 0) return 0;
  return ((actual - predicted) / predicted) * 100;
}

export default VarianceDisplay;
