/**
 * AI Accuracy Metrics Component
 * Story 6.5: AI Accuracy Metrics Component
 *
 * Displays AI prediction accuracy:
 * - Overall accuracy score
 * - Prediction vs actual comparison
 * - Accuracy trend over time
 * - Breakdown by recommendation type
 */

import { useMemo } from "react";
import {
  Sparkles,
  Target,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

export function AIAccuracyMetrics({ data = [], isLoading }) {
  const metrics = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        avgAccuracy: 0,
        avgError: 0,
        totalPredictions: 0,
        trend: "stable",
      };
    }

    const totalPredictions = data.reduce((sum, d) => sum + d.predictions, 0);
    const avgAccuracy =
      data.reduce((sum, d) => sum + d.recommendation_accuracy * d.predictions, 0) /
      (totalPredictions || 1);
    const avgError =
      data.reduce((sum, d) => sum + d.avg_error * d.predictions, 0) /
      (totalPredictions || 1);

    // Calculate trend
    const firstHalf = data.slice(0, Math.floor(data.length / 2));
    const secondHalf = data.slice(Math.floor(data.length / 2));

    const firstAvg =
      firstHalf.reduce((sum, d) => sum + d.recommendation_accuracy, 0) /
      (firstHalf.length || 1);
    const secondAvg =
      secondHalf.reduce((sum, d) => sum + d.recommendation_accuracy, 0) /
      (secondHalf.length || 1);

    const trend = secondAvg > firstAvg + 2 ? "up" : secondAvg < firstAvg - 2 ? "down" : "stable";

    return {
      avgAccuracy,
      avgError,
      totalPredictions,
      trend,
    };
  }, [data]);

  if (isLoading) {
    return (
      <div className="bg-white rounded-[12px] p-6 shadow-sm border animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/3 mb-4"></div>
        <div className="h-64 bg-slate-100 rounded"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-purple-600" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-slate-800">
              AI Prediction Accuracy
            </h3>
            <p className="text-xs text-slate-500">
              How well AI predictions match actual results
            </p>
          </div>
        </div>
      </div>

      {/* Main Accuracy Display */}
      <div className="px-6 py-6 bg-gradient-to-br from-purple-50 to-indigo-50">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-purple-600 font-medium uppercase tracking-wide">
              Overall Accuracy
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-4xl font-bold text-purple-700">
                {metrics.avgAccuracy.toFixed(0)}%
              </span>
              <TrendBadge trend={metrics.trend} />
            </div>
            <p className="text-xs text-purple-500 mt-1">
              Based on {metrics.totalPredictions} predictions
            </p>
          </div>

          <AccuracyRing percentage={metrics.avgAccuracy} />
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100">
        <MetricBox
          icon={<Target className="w-4 h-4" />}
          label="Avg. Prediction Error"
          value={`$${metrics.avgError.toFixed(0)}`}
          subtitle="From actual profit"
          color="blue"
        />
        <MetricBox
          icon={metrics.trend === "up" ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
          label="Accuracy Trend"
          value={metrics.trend === "up" ? "Improving" : metrics.trend === "down" ? "Declining" : "Stable"}
          subtitle="vs previous period"
          color={metrics.trend === "up" ? "green" : metrics.trend === "down" ? "amber" : "slate"}
        />
      </div>

      {/* Accuracy Over Time */}
      {data.length > 0 && (
        <div className="px-6 py-4 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">
            Accuracy Over Time
          </p>
          <div className="flex items-end gap-1 h-16">
            {data.map((d, i) => {
              const height = Math.max(10, d.recommendation_accuracy);
              const isGood = d.recommendation_accuracy >= 80;

              return (
                <div
                  key={i}
                  className="flex-1 group relative"
                  title={`${d.recommendation_accuracy.toFixed(0)}%`}
                >
                  <div
                    className={`w-full rounded-t transition-all ${
                      isGood ? "bg-green-400" : "bg-amber-400"
                    } group-hover:opacity-80`}
                    style={{ height: `${height}%` }}
                  />
                  {/* Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block">
                    <div className="bg-slate-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                      {d.recommendation_accuracy.toFixed(0)}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Accuracy Legend */}
      <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <CheckCircle className="w-3.5 h-3.5 text-green-500" />
          <span className="text-xs text-slate-500">≥80% Good</span>
        </div>
        <div className="flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
          <span className="text-xs text-slate-500">&lt;80% Needs Data</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Accuracy Ring
 */
function AccuracyRing({ percentage }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  const getColor = () => {
    if (percentage >= 85) return "#22c55e";
    if (percentage >= 70) return "#3b82f6";
    if (percentage >= 50) return "#f59e0b";
    return "#ef4444";
  };

  return (
    <div className="relative">
      <svg width="100" height="100" className="-rotate-90">
        {/* Background circle */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="8"
        />
        {/* Progress circle */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={getColor()}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <Sparkles className="w-6 h-6 text-purple-400" />
      </div>
    </div>
  );
}

/**
 * Trend Badge
 */
function TrendBadge({ trend }) {
  if (trend === "up") {
    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-medium">
        <TrendingUp className="w-3 h-3" />
        Up
      </span>
    );
  }

  if (trend === "down") {
    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
        <TrendingDown className="w-3 h-3" />
        Down
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
      Stable
    </span>
  );
}

/**
 * Metric Box
 */
function MetricBox({ icon, label, value, subtitle, color }) {
  const colorStyles = {
    blue: "text-blue-600 bg-blue-100",
    green: "text-green-600 bg-green-100",
    amber: "text-amber-600 bg-amber-100",
    slate: "text-slate-600 bg-slate-100",
  };

  return (
    <div className="p-4">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 ${colorStyles[color]}`}>
        {icon}
      </div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-bold text-slate-700">{value}</p>
      <p className="text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

export default AIAccuracyMetrics;
