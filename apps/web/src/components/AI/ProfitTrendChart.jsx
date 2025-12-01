/**
 * Profit Trend Chart Component
 * Story 6.3: Profit Trend Chart Component
 *
 * Displays profit trends over time:
 * - Line chart with profit data
 * - Period comparison
 * - Cumulative vs per-trip views
 */

import { useState, useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  LineChart,
} from "lucide-react";

export function ProfitTrendChart({ data = [], timeRange, isLoading }) {
  const [viewMode, setViewMode] = useState("cumulative"); // cumulative | per_trip

  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    if (viewMode === "cumulative") {
      let cumulative = 0;
      return data.map((d) => {
        cumulative += d.profit;
        return {
          ...d,
          value: cumulative,
          label: formatDate(d.period, timeRange),
        };
      });
    }

    return data.map((d) => ({
      ...d,
      value: d.avg_profit,
      label: formatDate(d.period, timeRange),
    }));
  }, [data, viewMode, timeRange]);

  const maxValue = useMemo(() => {
    if (chartData.length === 0) return 100;
    return Math.max(...chartData.map((d) => Math.abs(d.value)), 100);
  }, [chartData]);

  const totalProfit = useMemo(() => {
    return data.reduce((sum, d) => sum + d.profit, 0);
  }, [data]);

  const avgProfit = useMemo(() => {
    if (data.length === 0) return 0;
    return totalProfit / data.length;
  }, [data, totalProfit]);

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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-green-600" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-slate-800">
                Profit Trend
              </h3>
              <p className="text-xs text-slate-500">
                {data.length} data points
              </p>
            </div>
          </div>

          {/* View Toggle */}
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode("cumulative")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                viewMode === "cumulative"
                  ? "bg-white text-slate-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <LineChart className="w-3.5 h-3.5 inline mr-1" />
              Cumulative
            </button>
            <button
              onClick={() => setViewMode("per_trip")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                viewMode === "per_trip"
                  ? "bg-white text-slate-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 inline mr-1" />
              Per Period
            </button>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 grid grid-cols-3 gap-4">
        <div>
          <p className="text-xs text-slate-500">Total Profit</p>
          <p className={`text-lg font-bold ${totalProfit >= 0 ? "text-green-600" : "text-red-600"}`}>
            {totalProfit >= 0 ? "+" : "-"}${Math.abs(totalProfit).toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Avg per Period</p>
          <p className={`text-lg font-bold ${avgProfit >= 0 ? "text-green-600" : "text-red-600"}`}>
            {avgProfit >= 0 ? "+" : "-"}${Math.abs(avgProfit).toFixed(0)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Trend</p>
          <TrendIndicator data={chartData} />
        </div>
      </div>

      {/* Chart Area */}
      <div className="p-6">
        {chartData.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-slate-400">
            <p className="text-sm">No data available for this period</p>
          </div>
        ) : (
          <div className="h-48">
            <SimpleLineChart
              data={chartData}
              maxValue={maxValue}
              viewMode={viewMode}
            />
          </div>
        )}
      </div>

      {/* X-Axis Labels */}
      {chartData.length > 0 && (
        <div className="px-6 pb-4 flex justify-between text-xs text-slate-400">
          <span>{chartData[0]?.label}</span>
          {chartData.length > 2 && (
            <span>{chartData[Math.floor(chartData.length / 2)]?.label}</span>
          )}
          <span>{chartData[chartData.length - 1]?.label}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Simple Line Chart (CSS-based)
 */
function SimpleLineChart({ data, maxValue, viewMode }) {
  if (data.length === 0) return null;

  // Use viewBox coordinates (0-100) instead of percentages for SVG points
  const getY = (value) => {
    const normalized = (value + maxValue) / (2 * maxValue);
    return (1 - normalized) * 100;
  };

  const zeroLineY = getY(0);

  // Generate points as numeric values for SVG (using viewBox 0-100)
  const linePoints = data
    .map((d, i) => {
      const x = (i / (data.length - 1 || 1)) * 100;
      const y = getY(d.value);
      return `${x},${y}`;
    })
    .join(" ");

  const areaPoints = `0,${zeroLineY} ${linePoints} 100,${zeroLineY}`;

  return (
    <div className="relative w-full h-full">
      {/* Zero Line */}
      <div
        className="absolute w-full h-px bg-slate-300"
        style={{ top: `${zeroLineY}%` }}
      />

      {/* Y-Axis Labels */}
      <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-slate-400 -ml-2">
        <span>${(maxValue / 1000).toFixed(0)}k</span>
        <span>$0</span>
        <span>-${(maxValue / 1000).toFixed(0)}k</span>
      </div>

      {/* Data Points and Line */}
      <svg
        className="absolute inset-0 w-full h-full overflow-visible ml-8"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {/* Area Fill */}
        <polygon
          fill={viewMode === "cumulative" ? "rgba(34, 197, 94, 0.1)" : "rgba(59, 130, 246, 0.1)"}
          points={areaPoints}
        />

        {/* Line */}
        <polyline
          fill="none"
          stroke={viewMode === "cumulative" ? "#22c55e" : "#3b82f6"}
          strokeWidth="0.5"
          vectorEffect="non-scaling-stroke"
          points={linePoints}
        />
      </svg>

      {/* Data Points (separate SVG to maintain circle size) */}
      <svg className="absolute inset-0 w-full h-full overflow-visible ml-8">
        {data.map((d, i) => {
          const x = (i / (data.length - 1 || 1)) * 100;
          const y = getY(d.value);
          return (
            <circle
              key={i}
              cx={`${x}%`}
              cy={`${y}%`}
              r="4"
              fill="white"
              stroke={viewMode === "cumulative" ? "#22c55e" : "#3b82f6"}
              strokeWidth="2"
            />
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Trend Indicator
 */
function TrendIndicator({ data }) {
  if (data.length < 2) {
    return <p className="text-lg font-bold text-slate-400">--</p>;
  }

  const firstHalf = data.slice(0, Math.floor(data.length / 2));
  const secondHalf = data.slice(Math.floor(data.length / 2));

  const firstAvg = firstHalf.reduce((sum, d) => sum + d.value, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((sum, d) => sum + d.value, 0) / secondHalf.length;

  const isUpward = secondAvg > firstAvg;

  return (
    <div className={`flex items-center gap-1 ${isUpward ? "text-green-600" : "text-red-600"}`}>
      {isUpward ? (
        <TrendingUp className="w-5 h-5" />
      ) : (
        <TrendingDown className="w-5 h-5" />
      )}
      <span className="text-lg font-bold">{isUpward ? "Up" : "Down"}</span>
    </div>
  );
}

/**
 * Format date based on time range
 */
function formatDate(dateStr, timeRange) {
  const date = new Date(dateStr);

  if (timeRange === "7d" || timeRange === "30d") {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  if (timeRange === "90d") {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

export default ProfitTrendChart;
