/**
 * Network Insights Card Component
 * Story 4.6: Network Insights Display Component
 *
 * Displays network intelligence for a route:
 * - Driver count on the route
 * - Average MPG comparison
 * - Data density indicator
 * - Seasonal patterns
 * - Actionable insights
 */

import {
  Users,
  Fuel,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Info,
  Cloud,
  CloudOff,
  Sparkles,
  Calendar,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

export function NetworkInsightsCard({
  networkData,
  userMpg = null,
  isLoading = false,
  compact = false,
}) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-[12px] p-6 shadow-sm border animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/3 mb-4"></div>
        <div className="h-20 bg-slate-100 rounded"></div>
      </div>
    );
  }

  if (!networkData || !networkData.has_data) {
    return <NoNetworkData compact={compact} />;
  }

  if (compact) {
    return <CompactNetworkInsights networkData={networkData} userMpg={userMpg} />;
  }

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-indigo-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
              <Users className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-indigo-800">
                Network Intelligence
              </h3>
              <p className="text-xs text-indigo-600">
                {networkData.trip_count} drivers have run this route
              </p>
            </div>
          </div>
          <DataDensityBadge density={networkData.data_density} />
        </div>
      </div>

      {/* Main Stats */}
      <div className="p-6 space-y-4">
        {/* MPG Comparison */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Fuel className="w-4 h-4 text-amber-500" />
            <span className="text-sm text-slate-600">Network Average MPG</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-slate-700">
              {networkData.avg_mpg?.toFixed(1)}
            </span>
            {userMpg && (
              <MpgComparison userMpg={userMpg} networkMpg={networkData.avg_mpg} />
            )}
          </div>
        </div>

        {/* Confidence Score */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-500" />
            <span className="text-sm text-slate-600">Data Confidence</span>
          </div>
          <ConfidenceBar confidence={networkData.confidence} />
        </div>

        {/* Prediction Accuracy */}
        {networkData.avg_prediction_accuracy > 0 && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm text-slate-600">Prediction Accuracy</span>
            </div>
            <span className="text-sm font-medium text-green-600">
              {networkData.avg_prediction_accuracy.toFixed(0)}%
            </span>
          </div>
        )}

        {/* Seasonal Info */}
        {networkData.current_season?.stats && (
          <SeasonalInsight
            currentSeason={networkData.current_season}
            avgMpg={networkData.avg_mpg}
          />
        )}
      </div>

      {/* Insights */}
      {networkData.insights && networkData.insights.length > 0 && (
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100">
          <div className="flex items-center gap-1.5 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-purple-500" />
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              Insights
            </span>
          </div>
          <div className="space-y-2">
            {networkData.insights.slice(0, 3).map((insight, index) => (
              <InsightItem key={index} insight={insight} />
            ))}
          </div>
        </div>
      )}

      {/* Truck Class Breakdown */}
      {networkData.by_truck_class && networkData.by_truck_class.length > 1 && (
        <div className="px-6 py-4 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-500 mb-2">By Truck Class</p>
          <div className="flex gap-2 flex-wrap">
            {networkData.by_truck_class.map((cls) => (
              <span
                key={cls.truck_class}
                className="px-2 py-1 bg-slate-100 rounded text-xs text-slate-600"
              >
                {cls.truck_class}: {parseFloat(cls.avg_mpg).toFixed(1)} mpg
                <span className="text-slate-400 ml-1">({cls.count})</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Compact variant for embedding in other components
 */
function CompactNetworkInsights({ networkData, userMpg }) {
  return (
    <div className="bg-indigo-50 rounded-lg p-3 border border-indigo-100">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-indigo-500" />
          <span className="text-xs text-indigo-700">
            {networkData.trip_count} drivers
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Avg:</span>
          <span className="text-sm font-medium text-indigo-700">
            {networkData.avg_mpg?.toFixed(1)} mpg
          </span>
          {userMpg && (
            <MpgComparison userMpg={userMpg} networkMpg={networkData.avg_mpg} size="sm" />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * No network data state
 */
function NoNetworkData({ compact }) {
  if (compact) {
    return (
      <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
        <div className="flex items-center gap-2 text-slate-400">
          <CloudOff className="w-4 h-4" />
          <span className="text-xs">No network data yet</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[12px] p-6 shadow-sm border">
      <div className="text-center">
        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
          <Cloud className="w-6 h-6 text-slate-400" />
        </div>
        <p className="text-sm font-medium text-slate-600">No Network Data Yet</p>
        <p className="text-xs text-slate-400 mt-1">
          Be one of the first to contribute to this corridor
        </p>
      </div>
    </div>
  );
}

/**
 * Data Density Badge
 */
function DataDensityBadge({ density }) {
  const styles = {
    HIGH: "bg-green-100 text-green-700 border-green-200",
    MEDIUM: "bg-blue-100 text-blue-700 border-blue-200",
    LOW: "bg-amber-100 text-amber-700 border-amber-200",
    SPARSE: "bg-slate-100 text-slate-500 border-slate-200",
  };

  const labels = {
    HIGH: "High Data",
    MEDIUM: "Good Data",
    LOW: "Limited Data",
    SPARSE: "Sparse Data",
  };

  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${styles[density] || styles.SPARSE}`}>
      {labels[density] || "Unknown"}
    </span>
  );
}

/**
 * MPG Comparison Badge
 */
function MpgComparison({ userMpg, networkMpg, size = "md" }) {
  const diff = userMpg - networkMpg;
  const percentDiff = ((diff / networkMpg) * 100).toFixed(0);
  const isBetter = diff > 0;

  const sizeClasses = {
    sm: "text-xs px-1.5 py-0.5",
    md: "text-sm px-2 py-0.5",
  };

  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full font-medium ${sizeClasses[size]} ${
      isBetter ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
    }`}>
      {isBetter ? (
        <TrendingUp className="w-3 h-3" />
      ) : (
        <TrendingDown className="w-3 h-3" />
      )}
      {isBetter ? "+" : ""}{percentDiff}%
    </span>
  );
}

/**
 * Confidence Bar
 */
function ConfidenceBar({ confidence }) {
  const percentage = (confidence * 100).toFixed(0);

  const colorClass = confidence >= 0.8
    ? "bg-green-500"
    : confidence >= 0.6
      ? "bg-blue-500"
      : confidence >= 0.4
        ? "bg-amber-500"
        : "bg-red-500";

  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
        <div
          className={`h-full ${colorClass} rounded-full transition-all`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-sm font-medium text-slate-600">{percentage}%</span>
    </div>
  );
}

/**
 * Seasonal Insight
 */
function SeasonalInsight({ currentSeason, avgMpg }) {
  const seasonMpg = parseFloat(currentSeason.stats?.avg_mpg) || 0;
  const diff = seasonMpg - avgMpg;
  const percentDiff = avgMpg > 0 ? ((diff / avgMpg) * 100).toFixed(0) : 0;
  const isBetter = diff > 0;

  const seasonLabels = {
    spring: "Spring",
    summer: "Summer",
    fall: "Fall",
    winter: "Winter",
  };

  return (
    <div className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-lg">
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-slate-400" />
        <span className="text-sm text-slate-600">
          {seasonLabels[currentSeason.season]} Average
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-slate-700">
          {seasonMpg.toFixed(1)} mpg
        </span>
        {Math.abs(parseFloat(percentDiff)) >= 2 && (
          <span className={`text-xs ${isBetter ? "text-green-600" : "text-amber-600"}`}>
            ({isBetter ? "+" : ""}{percentDiff}%)
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Insight Item
 */
function InsightItem({ insight }) {
  const icons = {
    positive: <CheckCircle className="w-3.5 h-3.5 text-green-500" />,
    neutral: <Info className="w-3.5 h-3.5 text-blue-500" />,
    caution: <AlertCircle className="w-3.5 h-3.5 text-amber-500" />,
  };

  const bgColors = {
    positive: "bg-green-50",
    neutral: "bg-blue-50",
    caution: "bg-amber-50",
  };

  return (
    <div className={`flex items-start gap-2 p-2 rounded ${bgColors[insight.sentiment] || "bg-slate-50"}`}>
      {icons[insight.sentiment] || icons.neutral}
      <span className="text-xs text-slate-600">{insight.message}</span>
    </div>
  );
}

export default NetworkInsightsCard;
