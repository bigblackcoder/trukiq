/**
 * Route Performance Card Component
 * Story 6.4: Route Performance Card
 *
 * Displays top performing routes:
 * - Route corridor with profit
 * - Trip count and averages
 * - Sortable by different metrics
 */

import { useState } from "react";
import {
  MapPin,
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
  DollarSign,
  Truck,
} from "lucide-react";

const SORT_OPTIONS = [
  { value: "profit", label: "Total Profit" },
  { value: "avg_profit", label: "Avg Profit" },
  { value: "trip_count", label: "Trip Count" },
  { value: "avg_rpm", label: "$/Mile" },
];

export function RoutePerformanceCard({ routes = [], isLoading }) {
  const [sortBy, setSortBy] = useState("profit");

  const sortedRoutes = [...routes].sort((a, b) => {
    switch (sortBy) {
      case "profit":
        return (b.total_profit || 0) - (a.total_profit || 0);
      case "avg_profit":
        return (b.avg_profit || 0) - (a.avg_profit || 0);
      case "trip_count":
        return (b.trip_count || 0) - (a.trip_count || 0);
      case "avg_rpm":
        return (b.avg_rpm || 0) - (a.avg_rpm || 0);
      default:
        return 0;
    }
  });

  if (isLoading) {
    return (
      <div className="bg-white rounded-[12px] p-6 shadow-sm border animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/3 mb-4"></div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-slate-100 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
              <MapPin className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-slate-800">
                Top Routes
              </h3>
              <p className="text-xs text-slate-500">
                Your best performing corridors
              </p>
            </div>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-sm text-slate-600 bg-transparent border-none focus:outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Routes List */}
      <div className="divide-y divide-slate-100">
        {sortedRoutes.length === 0 ? (
          <div className="px-6 py-8 text-center text-slate-400">
            <Truck className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No route data available yet</p>
          </div>
        ) : (
          sortedRoutes.slice(0, 8).map((route, index) => (
            <RouteRow key={index} route={route} rank={index + 1} />
          ))
        )}
      </div>

      {/* View All Link */}
      {sortedRoutes.length > 8 && (
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100">
          <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            View all {routes.length} routes →
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Route Row Component
 */
function RouteRow({ route, rank }) {
  const isProfit = route.total_profit >= 0;

  return (
    <div className="px-6 py-4 hover:bg-slate-50 transition-colors">
      <div className="flex items-center gap-4">
        {/* Rank */}
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
            rank === 1
              ? "bg-amber-100 text-amber-700"
              : rank === 2
              ? "bg-slate-200 text-slate-600"
              : rank === 3
              ? "bg-orange-100 text-orange-700"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {rank}
        </div>

        {/* Route Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-green-500" />
              <span className="text-sm font-medium text-slate-700 truncate">
                {route.origin}
              </span>
            </div>
            <span className="text-slate-300">→</span>
            <div className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-red-500" />
              <span className="text-sm font-medium text-slate-700 truncate">
                {route.destination}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-xs text-slate-400">
              {route.trip_count} trips
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-400">
              ${route.avg_rpm?.toFixed(2)}/mi
            </span>
          </div>
        </div>

        {/* Profit */}
        <div className="text-right">
          <div className={`flex items-center gap-1 ${isProfit ? "text-green-600" : "text-red-600"}`}>
            {isProfit ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            <span className="text-sm font-bold">
              {isProfit ? "+" : "-"}${Math.abs(route.total_profit).toLocaleString()}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            avg ${route.avg_profit?.toFixed(0)}/trip
          </p>
        </div>
      </div>
    </div>
  );
}

export default RoutePerformanceCard;
