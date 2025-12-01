/**
 * Feed Card Component
 * Story 5.3: Feed Card Component
 * Story 5.9: Feed Loading States (includes skeleton)
 *
 * Compact, scannable card for feed items showing:
 * - Route (origin → destination)
 * - Distance
 * - Predicted profit
 * - Recommendation badge
 * - Confidence indicator
 * - Quick actions
 */

import {
  MapPin,
  DollarSign,
  Truck,
  ChevronRight,
  Check,
  X,
  Star,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { RecommendationBadge } from "./RecommendationBadge";

export function FeedCard({
  item,
  onAccept,
  onReject,
  onViewDetails,
  isUpdating = false,
  compact = false,
}) {
  if (!item) return null;

  const { route, load, prediction, truck, meta } = item;
  const isProfit = prediction.profit >= 0;

  if (compact) {
    return (
      <CompactFeedCard
        item={item}
        onAccept={onAccept}
        onReject={onReject}
        isUpdating={isUpdating}
      />
    );
  }

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden hover:shadow-md transition-shadow">
      {/* Header - Route */}
      <div className="px-4 py-3 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
              <span className="text-sm font-medium text-slate-700 truncate max-w-[100px]">
                {route.origin}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0" />
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
              <span className="text-sm font-medium text-slate-700 truncate max-w-[100px]">
                {route.destination}
              </span>
            </div>
          </div>
          <RecommendationBadge recommendation={prediction.recommendation} size="sm" />
        </div>
      </div>

      {/* Body - Stats */}
      <div className="px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Left - Distance & Rate */}
          <div className="flex items-center gap-4">
            <div>
              <p className="text-xs text-slate-400">Distance</p>
              <p className="text-sm font-medium text-slate-600">
                {route.miles?.toLocaleString()} mi
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Rate</p>
              <p className="text-sm font-medium text-slate-600">
                ${load.rate_offered?.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Right - Profit */}
          <div className="text-right">
            <p className="text-xs text-slate-400">Est. Profit</p>
            <p className={`text-lg font-bold flex items-center gap-1 ${
              isProfit ? "text-green-600" : "text-red-600"
            }`}>
              {isProfit ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              {isProfit ? "+" : "-"}${Math.abs(prediction.profit).toFixed(0)}
            </p>
          </div>
        </div>

        {/* Confidence Bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-slate-400">Confidence</span>
            <span className="text-slate-500">{(prediction.confidence * 100).toFixed(0)}%</span>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                prediction.confidence >= 0.8
                  ? "bg-green-500"
                  : prediction.confidence >= 0.6
                    ? "bg-blue-500"
                    : "bg-amber-500"
              }`}
              style={{ width: `${prediction.confidence * 100}%` }}
            />
          </div>
        </div>

        {/* Preferred Corridor Badge */}
        {meta?.is_preferred_corridor && (
          <div className="mt-2 flex items-center gap-1 text-xs text-amber-600">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span>Familiar route</span>
          </div>
        )}
      </div>

      {/* Footer - Actions */}
      <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex gap-2">
        <button
          onClick={() => onAccept(item.id)}
          disabled={isUpdating}
          className="flex-1 py-2 px-3 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1"
        >
          <Check className="w-4 h-4" />
          Accept
        </button>
        <button
          onClick={() => onReject(item.id)}
          disabled={isUpdating}
          className="flex-1 py-2 px-3 bg-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1"
        >
          <X className="w-4 h-4" />
          Pass
        </button>
        <button
          onClick={() => onViewDetails(item.id)}
          className="py-2 px-3 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-white transition-colors"
        >
          Details
        </button>
      </div>
    </div>
  );
}

/**
 * Compact Feed Card - for list views
 */
function CompactFeedCard({ item, onAccept, onReject, isUpdating }) {
  const { route, prediction } = item;
  const isProfit = prediction.profit >= 0;

  return (
    <div className="bg-white rounded-lg border p-3 flex items-center justify-between gap-3">
      {/* Route */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-sm text-slate-600">
          <span className="truncate max-w-[80px]">{route.origin}</span>
          <span className="text-slate-300">→</span>
          <span className="truncate max-w-[80px]">{route.destination}</span>
        </div>
        <p className="text-xs text-slate-400 mt-0.5">
          {route.miles} mi · {(prediction.confidence * 100).toFixed(0)}% conf
        </p>
      </div>

      {/* Profit */}
      <div className={`text-right font-bold ${isProfit ? "text-green-600" : "text-red-600"}`}>
        {isProfit ? "+" : ""}${prediction.profit?.toFixed(0)}
      </div>

      {/* Quick Actions */}
      <div className="flex gap-1">
        <button
          onClick={() => onAccept(item.id)}
          disabled={isUpdating}
          className="p-1.5 rounded-full bg-green-100 text-green-600 hover:bg-green-200 disabled:opacity-50"
        >
          <Check className="w-4 h-4" />
        </button>
        <button
          onClick={() => onReject(item.id)}
          disabled={isUpdating}
          className="p-1.5 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/**
 * Skeleton Feed Card - Loading state
 */
export function FeedCardSkeleton({ compact = false }) {
  if (compact) {
    return (
      <div className="bg-white rounded-lg border p-3 animate-pulse">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1">
            <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
            <div className="h-3 bg-slate-100 rounded w-1/2"></div>
          </div>
          <div className="h-5 bg-slate-200 rounded w-16"></div>
          <div className="flex gap-1">
            <div className="w-7 h-7 bg-slate-100 rounded-full"></div>
            <div className="w-7 h-7 bg-slate-100 rounded-full"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden animate-pulse">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-4 bg-slate-200 rounded w-20"></div>
            <div className="h-4 bg-slate-100 rounded w-4"></div>
            <div className="h-4 bg-slate-200 rounded w-20"></div>
          </div>
          <div className="h-6 bg-slate-200 rounded-full w-16"></div>
        </div>
      </div>

      {/* Body */}
      <div className="px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex gap-4">
            <div>
              <div className="h-3 bg-slate-100 rounded w-12 mb-1"></div>
              <div className="h-4 bg-slate-200 rounded w-16"></div>
            </div>
            <div>
              <div className="h-3 bg-slate-100 rounded w-8 mb-1"></div>
              <div className="h-4 bg-slate-200 rounded w-14"></div>
            </div>
          </div>
          <div className="text-right">
            <div className="h-3 bg-slate-100 rounded w-14 mb-1 ml-auto"></div>
            <div className="h-6 bg-slate-200 rounded w-20"></div>
          </div>
        </div>
        <div className="mt-3">
          <div className="h-1.5 bg-slate-100 rounded-full"></div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex gap-2">
        <div className="flex-1 h-9 bg-slate-200 rounded-lg"></div>
        <div className="flex-1 h-9 bg-slate-100 rounded-lg"></div>
        <div className="w-16 h-9 bg-slate-100 rounded-lg"></div>
      </div>
    </div>
  );
}

/**
 * Empty Feed State
 */
export function FeedEmptyState({ filter = "all" }) {
  const messages = {
    all: {
      title: "No loads to review",
      subtitle: "Analyze a new load to see it in your feed",
    },
    take: {
      title: "No recommended loads",
      subtitle: "Check back later or adjust your search criteria",
    },
    consider: {
      title: "No loads to consider",
      subtitle: "All loads have been categorized as Take or Pass",
    },
    pass: {
      title: "No passed loads",
      subtitle: "You haven't passed on any loads recently",
    },
  };

  const { title, subtitle } = messages[filter] || messages.all;

  return (
    <div className="bg-white rounded-[12px] p-8 shadow-sm border text-center">
      <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
        <Truck className="w-8 h-8 text-slate-300" />
      </div>
      <p className="text-lg font-medium text-slate-600">{title}</p>
      <p className="text-sm text-slate-400 mt-1">{subtitle}</p>
      <a
        href="/load-analysis"
        className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
      >
        Analyze a Load
      </a>
    </div>
  );
}

export default FeedCard;
