/**
 * Prediction Display Component
 * Story 2.4: Prediction Display Component
 *
 * Displays AI prediction results including:
 * - Profit headline
 * - Recommendation badge
 * - Confidence indicator
 * - Cost breakdown
 * - Explanations
 * - Route info
 */

import {
  DollarSign,
  Fuel,
  Clock,
  MapPin,
  TrendingUp,
  TrendingDown,
  Info,
  ChevronDown,
  ChevronUp,
  Mountain,
  Users,
} from "lucide-react";
import { useState } from "react";
import { ConfidenceIndicator } from "./ConfidenceIndicator";
import { RecommendationBadge } from "./RecommendationBadge";

export function PredictionDisplay({ prediction, onAccept, onReject, isUpdating = false }) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showExplanation, setShowExplanation] = useState(true);

  if (!prediction) return null;

  const { data } = prediction;
  const profit = data.prediction?.profit || 0;
  const isProfit = profit >= 0;

  return (
    <div className="bg-white rounded-[12px] md:rounded-[14px] shadow-sm border border-transparent overflow-hidden">
      {/* Header - Profit Headline */}
      <div
        className={`p-6 ${isProfit ? "bg-gradient-to-r from-green-50 to-emerald-50" : "bg-gradient-to-r from-red-50 to-orange-50"}`}
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500 mb-1">Estimated Profit</p>
            <div className="flex items-center gap-3">
              <span
                className={`text-4xl font-bold ${isProfit ? "text-green-600" : "text-red-600"}`}
              >
                {isProfit ? "+" : "-"}${Math.abs(profit).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              {isProfit ? (
                <TrendingUp className="w-8 h-8 text-green-500" />
              ) : (
                <TrendingDown className="w-8 h-8 text-red-500" />
              )}
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2">
            <RecommendationBadge recommendation={data.prediction?.recommendation} size="lg" />
            <ConfidenceIndicator confidence={data.prediction?.confidence} />
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 border-b border-slate-100">
        <MetricItem
          icon={<DollarSign className="w-4 h-4 text-green-500" />}
          label="Revenue"
          value={`$${data.revenue?.toLocaleString() || "0"}`}
        />
        <MetricItem
          icon={<Fuel className="w-4 h-4 text-amber-500" />}
          label="Fuel Cost"
          value={`$${data.prediction?.fuel_cost?.toLocaleString() || "0"}`}
        />
        <MetricItem
          icon={<Clock className="w-4 h-4 text-blue-500" />}
          label="Est. Time"
          value={`${data.prediction?.time_hours?.toFixed(1) || "0"} hrs`}
        />
        <MetricItem
          icon={<MapPin className="w-4 h-4 text-purple-500" />}
          label="Distance"
          value={`${data.route?.miles?.toLocaleString() || "0"} mi`}
        />
      </div>

      {/* Route Summary */}
      {data.route && (
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100">
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <div className="flex items-center gap-1.5">
              <Mountain className="w-4 h-4 text-slate-400" />
              <span>
                {data.route.elevation_gain_ft?.toLocaleString() || "0"} ft elevation
              </span>
            </div>
            {data.network_insight?.corridor_trips > 0 && (
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-slate-400" />
                <span>
                  {data.network_insight.corridor_trips} drivers on this route
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Explanation */}
      {data.explanation && data.explanation.length > 0 && (
        <div className="px-6 py-4 border-b border-slate-100">
          <button
            onClick={() => setShowExplanation(!showExplanation)}
            className="flex items-center justify-between w-full text-left"
          >
            <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-500" />
              Why this recommendation?
            </span>
            {showExplanation ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showExplanation && (
            <ul className="mt-3 space-y-2">
              {data.explanation.map((item, index) => (
                <li
                  key={index}
                  className="text-sm text-slate-600 flex items-start gap-2"
                >
                  <span className="text-blue-400 mt-1">•</span>
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Cost Breakdown (collapsible) */}
      <div className="px-6 py-4 border-b border-slate-100">
        <button
          onClick={() => setShowBreakdown(!showBreakdown)}
          className="flex items-center justify-between w-full text-left"
        >
          <span className="text-sm font-medium text-slate-700">
            Cost Breakdown
          </span>
          {showBreakdown ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showBreakdown && data.costs && (
          <div className="mt-3 space-y-2">
            <BreakdownRow label="Fuel Cost" value={data.costs.fuel_cost} />
            {data.costs.toll_cost > 0 && (
              <BreakdownRow label="Estimated Tolls" value={data.costs.toll_cost} />
            )}
            {data.costs.other > 0 && (
              <BreakdownRow label="Other Costs" value={data.costs.other} />
            )}
            <div className="pt-2 border-t border-slate-200">
              <BreakdownRow
                label="Total Costs"
                value={data.costs.total_costs}
                bold
              />
            </div>
          </div>
        )}

        {showBreakdown && data.breakdown && (
          <div className="mt-4 pt-4 border-t border-slate-200">
            <p className="text-xs font-medium text-slate-500 mb-2">
              MPG Analysis
            </p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-slate-50 rounded p-2">
                <p className="text-slate-500">Physics</p>
                <p className="font-medium text-slate-700">
                  {data.breakdown.physics_mpg?.toFixed(1)} mpg
                </p>
              </div>
              <div className="bg-slate-50 rounded p-2">
                <p className="text-slate-500">Personal</p>
                <p className="font-medium text-slate-700">
                  {data.breakdown.personalized_mpg?.toFixed(1)} mpg
                </p>
              </div>
              <div className="bg-blue-50 rounded p-2">
                <p className="text-blue-500">Final</p>
                <p className="font-medium text-blue-700">
                  {data.breakdown.final_mpg?.toFixed(1)} mpg
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="p-6 flex flex-col sm:flex-row gap-3">
        <button
          onClick={onAccept}
          disabled={isUpdating}
          className="flex-1 py-3 px-4 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          Accept Load
        </button>
        <button
          onClick={onReject}
          disabled={isUpdating}
          className="flex-1 py-3 px-4 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          Pass
        </button>
      </div>
    </div>
  );
}

function MetricItem({ icon, label, value }) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-xs text-slate-500">{label}</span>
      </div>
      <span className="text-lg font-semibold text-slate-700">{value}</span>
    </div>
  );
}

function BreakdownRow({ label, value, bold = false }) {
  return (
    <div className="flex justify-between text-sm">
      <span className={bold ? "font-medium text-slate-700" : "text-slate-600"}>
        {label}
      </span>
      <span className={bold ? "font-semibold text-slate-700" : "text-slate-700"}>
        ${value?.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
      </span>
    </div>
  );
}

export default PredictionDisplay;
