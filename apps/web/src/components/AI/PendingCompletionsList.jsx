/**
 * Pending Completions List Component
 * Story 3.7: Pending Completions List
 *
 * Shows loads that have been accepted but not yet completed:
 * - Load summary (route, rate, days since)
 * - Complete Trip button
 * - Cancel/dismiss option
 * - Badge on dashboard
 */

import { useState } from "react";
import {
  Clock,
  MapPin,
  DollarSign,
  ChevronRight,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Truck,
} from "lucide-react";

export function PendingCompletionsList({
  pendingLoads = [],
  onComplete,
  onCancel,
  isLoading = false,
}) {
  const [expandedId, setExpandedId] = useState(null);

  if (isLoading) {
    return (
      <div className="bg-white rounded-[12px] p-6 shadow-sm border">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-slate-200 rounded w-1/3"></div>
          <div className="h-16 bg-slate-100 rounded"></div>
          <div className="h-16 bg-slate-100 rounded"></div>
        </div>
      </div>
    );
  }

  if (!pendingLoads || pendingLoads.length === 0) {
    return null; // Don't render if no pending items
  }

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-amber-800">
              Pending Completions
            </h3>
            <p className="text-xs text-amber-600">
              {pendingLoads.length} load{pendingLoads.length !== 1 ? "s" : ""} awaiting results
            </p>
          </div>
        </div>
        <PendingBadge count={pendingLoads.length} />
      </div>

      {/* List */}
      <div className="divide-y divide-slate-100">
        {pendingLoads.map((load) => (
          <PendingLoadItem
            key={load.id}
            load={load}
            isExpanded={expandedId === load.id}
            onExpand={() => setExpandedId(expandedId === load.id ? null : load.id)}
            onComplete={() => onComplete(load)}
            onCancel={() => onCancel(load.id)}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Individual Pending Load Item
 */
function PendingLoadItem({ load, isExpanded, onExpand, onComplete, onCancel }) {
  const daysSince = getDaysSince(load.decision_at || load.created_at);
  const isOverdue = daysSince > 7;
  const isWarning = daysSince > 3 && daysSince <= 7;

  return (
    <div className="px-6 py-4">
      {/* Main Row */}
      <button
        onClick={onExpand}
        className="w-full flex items-center justify-between text-left hover:bg-slate-50 -mx-2 px-2 py-1 rounded transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          {/* Status Indicator */}
          <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
            isOverdue ? "bg-red-500" : isWarning ? "bg-amber-500" : "bg-green-500"
          }`} />

          {/* Route */}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm text-slate-700">
              <MapPin className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
              <span className="truncate max-w-[100px]">
                {load.origin_address?.split(",")[0] || "Origin"}
              </span>
              <span className="text-slate-400">→</span>
              <MapPin className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
              <span className="truncate max-w-[100px]">
                {load.destination_address?.split(",")[0] || "Destination"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Days Since */}
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            isOverdue
              ? "bg-red-100 text-red-700"
              : isWarning
                ? "bg-amber-100 text-amber-700"
                : "bg-slate-100 text-slate-600"
          }`}>
            {daysSince === 0 ? "Today" : daysSince === 1 ? "Yesterday" : `${daysSince}d ago`}
          </span>

          {/* Expand Arrow */}
          <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${
            isExpanded ? "rotate-90" : ""
          }`} />
        </div>
      </button>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          {/* Details Grid */}
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <p className="text-xs text-slate-500">Distance</p>
              <p className="text-sm font-medium text-slate-700">
                {load.route_miles?.toLocaleString() || "—"} mi
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Rate</p>
              <p className="text-sm font-medium text-slate-700">
                ${load.rate_offered?.toLocaleString() || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Predicted Profit</p>
              <p className={`text-sm font-medium ${
                load.predicted_profit >= 0 ? "text-green-600" : "text-red-600"
              }`}>
                {load.predicted_profit >= 0 ? "+" : ""}${load.predicted_profit?.toFixed(0) || "—"}
              </p>
            </div>
          </div>

          {/* Overdue Warning */}
          {isOverdue && (
            <div className="flex items-center gap-2 p-2 bg-red-50 rounded-lg mb-3">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <p className="text-xs text-red-600">
                This load is {daysSince} days old. Please complete or cancel it.
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              onClick={onComplete}
              className="flex-1 py-2 px-3 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              Complete Trip
            </button>
            <button
              onClick={onCancel}
              className="py-2 px-3 bg-slate-100 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-200 transition-colors flex items-center justify-center gap-1.5"
            >
              <XCircle className="w-4 h-4" />
              Didn't Take
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Badge Component for Dashboard/Navigation
 */
export function PendingBadge({ count }) {
  if (!count || count === 0) return null;

  return (
    <span className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold rounded-full ${
      count > 5 ? "bg-red-500 text-white" : "bg-amber-500 text-white"
    }`}>
      {count > 99 ? "99+" : count}
    </span>
  );
}

/**
 * Compact list variant for sidebars
 */
export function PendingCompletionsCompact({ pendingLoads = [], onComplete }) {
  if (!pendingLoads || pendingLoads.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
          Pending
        </span>
        <PendingBadge count={pendingLoads.length} />
      </div>
      <div className="space-y-1">
        {pendingLoads.slice(0, 3).map((load) => (
          <button
            key={load.id}
            onClick={() => onComplete(load)}
            className="w-full p-2 text-left bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-600 truncate">
                {load.origin_address?.split(",")[0]} → {load.destination_address?.split(",")[0]}
              </span>
              <Clock className="w-3 h-3 text-amber-500" />
            </div>
          </button>
        ))}
        {pendingLoads.length > 3 && (
          <p className="text-xs text-slate-400 text-center py-1">
            +{pendingLoads.length - 3} more
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Helper: Calculate days since a date
 */
function getDaysSince(dateString) {
  if (!dateString) return 0;
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = now - date;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

export default PendingCompletionsList;
