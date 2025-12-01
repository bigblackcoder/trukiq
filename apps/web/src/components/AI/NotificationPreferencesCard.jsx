/**
 * Notification Preferences Card Component
 * Story 5.8: Notification Preferences
 *
 * UI for managing notification settings:
 * - Enable/disable push notifications
 * - Category toggles (loads, reminders, network)
 * - Quiet hours configuration
 * - Profit threshold filter
 */

import { useState, useEffect } from "react";
import {
  Bell,
  BellOff,
  Sparkles,
  Clock,
  Moon,
  DollarSign,
  Loader2,
  Check,
  AlertCircle,
  Mail,
  TrendingUp,
  Users,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";

export function NotificationPreferencesCard({ onUpdate }) {
  const [preferences, setPreferences] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      const response = await fetch("/api/ai/notifications/preferences");
      const data = await response.json();

      if (data.success) {
        setPreferences(data.data);
      } else {
        setError(data.error?.message || "Failed to load preferences");
      }
    } catch (err) {
      setError("Failed to load notification preferences");
    } finally {
      setIsLoading(false);
    }
  };

  const updatePreference = async (key, value) => {
    const newPrefs = { ...preferences, [key]: value };
    setPreferences(newPrefs);
    setIsSaving(true);

    try {
      const response = await fetch("/api/ai/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: value }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Preferences updated");
        onUpdate?.(data.data);
      } else {
        toast.error("Failed to update preferences");
        setPreferences(preferences); // Revert
      }
    } catch (err) {
      toast.error("Failed to save preferences");
      setPreferences(preferences); // Revert
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-[12px] p-6 shadow-sm border animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/3 mb-4"></div>
        <div className="space-y-3">
          <div className="h-10 bg-slate-100 rounded"></div>
          <div className="h-10 bg-slate-100 rounded"></div>
          <div className="h-10 bg-slate-100 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-[12px] p-6 shadow-sm border">
        <div className="flex items-center gap-2 text-red-600">
          <AlertCircle className="w-5 h-5" />
          <span className="text-sm">{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
              <Bell className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-blue-800">
                Notification Preferences
              </h3>
              <p className="text-xs text-blue-600">
                Control how and when you receive alerts
              </p>
            </div>
          </div>
          {isSaving && (
            <div className="flex items-center gap-1.5 text-blue-600">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-xs">Saving...</span>
            </div>
          )}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Master Toggle */}
        <ToggleRow
          icon={<Bell className="w-4 h-4" />}
          label="Push Notifications"
          description="Receive push notifications on your device"
          enabled={preferences.push_enabled}
          onChange={(val) => updatePreference("push_enabled", val)}
          primary
        />

        {preferences.push_enabled && (
          <>
            {/* Notification Categories */}
            <div className="border-t border-slate-100 pt-6">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-4">
                Notification Types
              </p>

              <div className="space-y-3">
                <ToggleRow
                  icon={<Sparkles className="w-4 h-4" />}
                  label="Load Recommendations"
                  description="New loads matching your preferences"
                  enabled={preferences.load_recommendations}
                  onChange={(val) => updatePreference("load_recommendations", val)}
                />

                <ToggleRow
                  icon={<TrendingUp className="w-4 h-4" />}
                  label="High-Value Alerts"
                  description="Notify for highly profitable loads"
                  enabled={preferences.high_value_alerts}
                  onChange={(val) => updatePreference("high_value_alerts", val)}
                />

                <ToggleRow
                  icon={<Clock className="w-4 h-4" />}
                  label="Trip Reminders"
                  description="Reminders to complete trip data"
                  enabled={preferences.trip_reminders}
                  onChange={(val) => updatePreference("trip_reminders", val)}
                />

                <ToggleRow
                  icon={<Users className="w-4 h-4" />}
                  label="Network Updates"
                  description="Updates about network intelligence"
                  enabled={preferences.network_updates}
                  onChange={(val) => updatePreference("network_updates", val)}
                />
              </div>
            </div>

            {/* Quiet Hours */}
            <div className="border-t border-slate-100 pt-6">
              <ToggleRow
                icon={<Moon className="w-4 h-4" />}
                label="Quiet Hours"
                description="Pause notifications during specific times"
                enabled={preferences.quiet_hours_enabled}
                onChange={(val) => updatePreference("quiet_hours_enabled", val)}
              />

              {preferences.quiet_hours_enabled && (
                <div className="mt-4 ml-10 flex items-center gap-4">
                  <div>
                    <label className="text-xs text-slate-500 block mb-1">From</label>
                    <input
                      type="time"
                      value={preferences.quiet_hours_start}
                      onChange={(e) => updatePreference("quiet_hours_start", e.target.value)}
                      className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 block mb-1">To</label>
                    <input
                      type="time"
                      value={preferences.quiet_hours_end}
                      onChange={(e) => updatePreference("quiet_hours_end", e.target.value)}
                      className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Recommendation Filter */}
            <div className="border-t border-slate-100 pt-6">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Sparkles className="w-3.5 h-3.5 text-slate-500" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-700">
                    Recommendation Filter
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Only notify for specific recommendation types
                  </p>
                  <select
                    value={preferences.recommendation_filter}
                    onChange={(e) => updatePreference("recommendation_filter", e.target.value)}
                    className="mt-2 px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Recommendations</option>
                    <option value="take_and_consider">Take & Consider Only</option>
                    <option value="take_only">Take Only</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Profit Threshold */}
            <div className="border-t border-slate-100 pt-6">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <DollarSign className="w-3.5 h-3.5 text-slate-500" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-700">
                    Minimum Profit Threshold
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Only notify for loads above this estimated profit
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-slate-500">$</span>
                    <input
                      type="number"
                      value={preferences.min_profit_threshold}
                      onChange={(e) => updatePreference("min_profit_threshold", parseInt(e.target.value) || 0)}
                      min="0"
                      step="50"
                      className="w-24 px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Email Preferences */}
        <div className="border-t border-slate-100 pt-6">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-4">
            Email Notifications
          </p>

          <ToggleRow
            icon={<Mail className="w-4 h-4" />}
            label="Email Notifications"
            description="Receive important updates via email"
            enabled={preferences.email_enabled}
            onChange={(val) => updatePreference("email_enabled", val)}
          />

          {preferences.email_enabled && (
            <div className="mt-3 ml-10">
              <ToggleRow
                icon={<Calendar className="w-4 h-4" />}
                label="Weekly Summary"
                description="Weekly report of your activity and AI insights"
                enabled={preferences.weekly_summary}
                onChange={(val) => updatePreference("weekly_summary", val)}
                small
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Toggle Row Component
 */
function ToggleRow({ icon, label, description, enabled, onChange, primary, small }) {
  return (
    <div className={`flex items-start gap-3 ${small ? "py-2" : ""}`}>
      <div
        className={`rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
          primary
            ? "w-8 h-8 bg-blue-100 text-blue-600"
            : "w-6 h-6 bg-slate-100 text-slate-500"
        }`}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`font-medium text-slate-700 ${primary ? "text-base" : "text-sm"}`}>
          {label}
        </p>
        <p className={`text-slate-500 mt-0.5 ${small ? "text-[11px]" : "text-xs"}`}>
          {description}
        </p>
      </div>
      <button
        onClick={() => onChange(!enabled)}
        className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
          enabled ? "bg-blue-600" : "bg-slate-200"
        }`}
      >
        <div
          className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
            enabled ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export default NotificationPreferencesCard;
