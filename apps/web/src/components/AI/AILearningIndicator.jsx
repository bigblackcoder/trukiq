/**
 * AI Learning Indicator Component
 * Story 3.5: AI Learning Indicator
 *
 * Shows when the AI is learning from user data:
 * - Animated "learning" state during model update
 * - Confirmation with new efficiency factor after completion
 * - Visual feedback that the system is improving
 */

import { useState, useEffect } from "react";
import {
  Brain,
  Sparkles,
  TrendingUp,
  CheckCircle,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

export function AILearningIndicator({
  isLearning = false,
  result = null,
  showAlways = false,
}) {
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (result?.retrained && !isLearning) {
      setShowSuccess(true);
      // Auto-hide after 5 seconds
      const timer = setTimeout(() => {
        setShowSuccess(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [result, isLearning]);

  // Learning in progress
  if (isLearning) {
    return (
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 animate-pulse">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <Brain className="w-5 h-5 text-blue-600 animate-pulse" />
            </div>
            <div className="absolute -top-1 -right-1">
              <Sparkles className="w-4 h-4 text-blue-500 animate-bounce" />
            </div>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-blue-700">
              AI is learning from your trip...
            </p>
            <p className="text-xs text-blue-500 mt-0.5">
              Updating your personalized predictions
            </p>
          </div>
          <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
        </div>
      </div>
    );
  }

  // Show success result
  if (showSuccess && result?.retrained) {
    return (
      <LearningSuccessCard result={result} onDismiss={() => setShowSuccess(false)} />
    );
  }

  // Show static result if requested
  if (showAlways && result) {
    if (result.retrained) {
      return <LearningSuccessCard result={result} onDismiss={() => {}} showDismiss={false} />;
    }
    return <NoRetrainingCard result={result} />;
  }

  return null;
}

/**
 * Success Card - Shows when model was updated
 */
function LearningSuccessCard({ result, onDismiss, showDismiss = true }) {
  const { new_efficiency_factor, previous_efficiency_factor, trip_count, improvement, first_model } = result;

  const efficiencyChange = new_efficiency_factor - (previous_efficiency_factor || 1);
  const isImproved = efficiencyChange > 0;

  return (
    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4 relative">
      {showDismiss && (
        <button
          onClick={onDismiss}
          className="absolute top-2 right-2 text-green-400 hover:text-green-600"
        >
          ×
        </button>
      )}
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle className="w-5 h-5 text-green-600" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-green-700 flex items-center gap-1">
            {first_model ? "AI Model Created!" : "AI Updated Successfully!"}
            <Sparkles className="w-3 h-3 text-green-500" />
          </p>
          <p className="text-xs text-green-600 mt-1">
            {first_model
              ? `Personalized model created from ${trip_count} trips`
              : `Model improved using ${trip_count} recent trips`
            }
          </p>

          {/* Efficiency Factor Display */}
          {!first_model && previous_efficiency_factor && (
            <div className="mt-3 flex items-center gap-4">
              <div className="text-xs">
                <span className="text-green-500">Efficiency Factor:</span>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-slate-500">{previous_efficiency_factor?.toFixed(3)}</span>
                  <span className="text-slate-400">→</span>
                  <span className={`font-semibold ${isImproved ? "text-green-600" : "text-amber-600"}`}>
                    {new_efficiency_factor?.toFixed(3)}
                  </span>
                  <span className={`flex items-center text-xs ${isImproved ? "text-green-500" : "text-amber-500"}`}>
                    {isImproved ? (
                      <>
                        <ArrowUpRight className="w-3 h-3" />
                        +{(efficiencyChange * 100).toFixed(1)}%
                      </>
                    ) : (
                      <>
                        <ArrowDownRight className="w-3 h-3" />
                        {(efficiencyChange * 100).toFixed(1)}%
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          {first_model && (
            <div className="mt-3">
              <div className="text-xs">
                <span className="text-green-500">Initial Efficiency Factor:</span>
                <span className="font-semibold text-green-600 ml-2">
                  {result.efficiency_factor?.toFixed(3)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Progress indicator for learning progress */}
      <div className="mt-3 pt-3 border-t border-green-200">
        <div className="flex items-center justify-between text-xs text-green-600">
          <span>{trip_count}/20 trips in learning window</span>
          <span>{Math.min(100, Math.round((trip_count / 20) * 100))}% learned</span>
        </div>
        <div className="mt-1.5 h-1.5 bg-green-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all"
            style={{ width: `${Math.min(100, (trip_count / 20) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * No Retraining Card - Shows when model wasn't updated
 */
function NoRetrainingCard({ result }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
          <Brain className="w-5 h-5 text-slate-400" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-600">
            Trip Recorded
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {result.reason || "Not enough data to update model yet."}
          </p>
          {result.trip_count && (
            <p className="text-xs text-slate-400 mt-1">
              {result.trip_count}/3 trips needed for personalization
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Compact variant for use in lists
 */
export function AILearningBadge({ isLearning = false, result = null }) {
  if (isLearning) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
        <Loader2 className="w-3 h-3 animate-spin" />
        Learning...
      </span>
    );
  }

  if (result?.retrained) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-medium">
        <CheckCircle className="w-3 h-3" />
        Model Updated
      </span>
    );
  }

  return null;
}

export default AILearningIndicator;
