/**
 * Confidence Indicator Component
 * Story 2.5: Confidence Indicator Component
 *
 * Visual indicator showing AI prediction confidence level
 * with color coding and explanation tooltip.
 */

import { useState } from "react";
import { Info, Shield, ShieldAlert, ShieldCheck } from "lucide-react";

export function ConfidenceIndicator({ confidence, showLabel = true, size = "md" }) {
  const [showTooltip, setShowTooltip] = useState(false);

  // Ensure confidence is between 0 and 1
  const normalizedConfidence = Math.max(0, Math.min(1, confidence || 0));
  const percentage = Math.round(normalizedConfidence * 100);

  // Determine confidence level and styling
  const getConfidenceLevel = () => {
    if (normalizedConfidence >= 0.8) {
      return {
        level: "High",
        color: "text-green-600",
        bgColor: "bg-green-100",
        barColor: "bg-green-500",
        icon: ShieldCheck,
        description: "Strong historical data supports this prediction",
      };
    } else if (normalizedConfidence >= 0.6) {
      return {
        level: "Good",
        color: "text-blue-600",
        bgColor: "bg-blue-100",
        barColor: "bg-blue-500",
        icon: Shield,
        description: "Prediction is likely accurate based on available data",
      };
    } else if (normalizedConfidence >= 0.4) {
      return {
        level: "Moderate",
        color: "text-amber-600",
        bgColor: "bg-amber-100",
        barColor: "bg-amber-500",
        icon: Shield,
        description: "Limited data - actual results may vary",
      };
    } else {
      return {
        level: "Low",
        color: "text-red-600",
        bgColor: "bg-red-100",
        barColor: "bg-red-500",
        icon: ShieldAlert,
        description: "Very limited data - use caution with this estimate",
      };
    }
  };

  const config = getConfidenceLevel();
  const Icon = config.icon;

  // Size variants
  const sizeClasses = {
    sm: {
      container: "gap-1.5",
      icon: "w-3 h-3",
      text: "text-xs",
      bar: "h-1",
      barWidth: "w-12",
    },
    md: {
      container: "gap-2",
      icon: "w-4 h-4",
      text: "text-sm",
      bar: "h-1.5",
      barWidth: "w-16",
    },
    lg: {
      container: "gap-2.5",
      icon: "w-5 h-5",
      text: "text-base",
      bar: "h-2",
      barWidth: "w-24",
    },
  };

  const sizeConfig = sizeClasses[size] || sizeClasses.md;

  return (
    <div className="relative inline-flex items-center">
      <div
        className={`flex items-center ${sizeConfig.container}`}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <Icon className={`${sizeConfig.icon} ${config.color}`} />

        {showLabel && (
          <span className={`${sizeConfig.text} font-medium ${config.color}`}>
            {percentage}%
          </span>
        )}

        {/* Progress bar */}
        <div
          className={`${sizeConfig.barWidth} ${sizeConfig.bar} bg-slate-200 rounded-full overflow-hidden`}
        >
          <div
            className={`h-full ${config.barColor} rounded-full transition-all duration-300`}
            style={{ width: `${percentage}%` }}
          />
        </div>

        <button
          type="button"
          className="p-0.5 text-slate-400 hover:text-slate-600 transition-colors"
          aria-label="Confidence information"
        >
          <Info className={sizeConfig.icon} />
        </button>
      </div>

      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-10">
          <div
            className={`${config.bgColor} rounded-lg px-3 py-2 shadow-lg border border-slate-200 w-64`}
          >
            <div className="flex items-center gap-2 mb-1">
              <Icon className={`w-4 h-4 ${config.color}`} />
              <span className={`font-medium ${config.color}`}>
                {config.level} Confidence
              </span>
            </div>
            <p className="text-xs text-slate-600">{config.description}</p>
          </div>
          {/* Arrow */}
          <div
            className={`absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 ${config.bgColor} rotate-45 border-r border-b border-slate-200`}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Compact confidence badge variant
 */
export function ConfidenceBadge({ confidence }) {
  const normalizedConfidence = Math.max(0, Math.min(1, confidence || 0));
  const percentage = Math.round(normalizedConfidence * 100);

  const getBadgeColor = () => {
    if (normalizedConfidence >= 0.8) return "bg-green-100 text-green-700";
    if (normalizedConfidence >= 0.6) return "bg-blue-100 text-blue-700";
    if (normalizedConfidence >= 0.4) return "bg-amber-100 text-amber-700";
    return "bg-red-100 text-red-700";
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${getBadgeColor()}`}
    >
      <Shield className="w-3 h-3" />
      {percentage}%
    </span>
  );
}

export default ConfidenceIndicator;
