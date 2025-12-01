/**
 * Network Settings Card Component
 * Story 4.8: Network Contribution Opt-Out
 *
 * UI for controlling network contribution preferences:
 * - Main opt-in/out toggle
 * - Privacy settings
 * - Contribution stats
 * - Privacy information
 */

import { useState, useEffect } from "react";
import {
  Cloud,
  CloudOff,
  Shield,
  Users,
  Info,
  Check,
  X,
  Loader2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";

export function NetworkSettingsCard({ onSettingsChange }) {
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/ai/settings/network");
      const data = await response.json();

      if (data.success) {
        setSettings(data.data);
      } else {
        toast.error("Failed to load network settings");
      }
    } catch (error) {
      console.error("Error fetching network settings:", error);
      toast.error("Error loading settings");
    } finally {
      setIsLoading(false);
    }
  };

  const updateSettings = async (updates) => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/ai/settings/network", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      const data = await response.json();

      if (data.success) {
        setSettings((prev) => ({
          ...prev,
          ...data.data,
        }));
        toast.success(data.data.message || "Settings updated");
        onSettingsChange?.(data.data);
      } else {
        toast.error("Failed to update settings");
      }
    } catch (error) {
      console.error("Error updating network settings:", error);
      toast.error("Error saving settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleContribution = () => {
    updateSettings({
      network_contribution_enabled: !settings.network_contribution_enabled,
    });
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-[12px] p-6 shadow-sm border">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      </div>
    );
  }

  if (!settings) {
    return null;
  }

  const isEnabled = settings.network_contribution_enabled;

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      {/* Header */}
      <div className={`px-6 py-4 border-b ${isEnabled ? "bg-indigo-50 border-indigo-100" : "bg-slate-50 border-slate-100"}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              isEnabled ? "bg-indigo-100" : "bg-slate-200"
            }`}>
              {isEnabled ? (
                <Cloud className="w-5 h-5 text-indigo-600" />
              ) : (
                <CloudOff className="w-5 h-5 text-slate-400" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-medium text-slate-700">
                Network Intelligence
              </h3>
              <p className="text-xs text-slate-500">
                {isEnabled
                  ? "Contributing anonymized data"
                  : "Not contributing data"}
              </p>
            </div>
          </div>

          {/* Main Toggle */}
          <button
            onClick={handleToggleContribution}
            disabled={isSaving}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              isEnabled ? "bg-indigo-600" : "bg-slate-300"
            } ${isSaving ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-4">
        {/* Stats */}
        {settings.stats && (
          <div className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-lg">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-400" />
              <span className="text-sm text-slate-600">Your Contributions</span>
            </div>
            <span className="text-sm font-medium text-slate-700">
              {settings.stats.contributed_trips} / {settings.stats.total_trips} trips
            </span>
          </div>
        )}

        {/* Benefits (when enabled) */}
        {isEnabled && settings.benefits && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              Benefits
            </p>
            <ul className="space-y-1.5">
              {settings.benefits.map((benefit, index) => (
                <li key={index} className="flex items-center gap-2 text-sm text-slate-600">
                  <Check className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Privacy Info (collapsible) */}
        <div>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center justify-between w-full py-2 text-left"
          >
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium text-slate-700">
                Privacy Details
              </span>
            </div>
            {showDetails ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showDetails && settings.privacy_info && (
            <div className="mt-3 space-y-4">
              {/* What IS shared */}
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs font-medium text-slate-500">
                    What is anonymized & shared
                  </span>
                </div>
                <ul className="space-y-1 pl-5">
                  {settings.privacy_info.what_is_shared.map((item, index) => (
                    <li
                      key={index}
                      className="text-xs text-slate-500 list-disc"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* What is NOT shared */}
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <EyeOff className="w-3.5 h-3.5 text-green-500" />
                  <span className="text-xs font-medium text-green-600">
                    Never shared
                  </span>
                </div>
                <ul className="space-y-1 pl-5">
                  {settings.privacy_info.what_is_not_shared.map((item, index) => (
                    <li
                      key={index}
                      className="text-xs text-slate-500 list-disc"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Note when disabled */}
        {!isEnabled && (
          <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg">
            <Info className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700">
              You can still view network insights when available, but your trips
              won't contribute to improving predictions for other drivers.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Compact toggle for settings page integration
 */
export function NetworkContributionToggle({ enabled, onChange, isLoading }) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="flex items-center gap-3">
        {enabled ? (
          <Cloud className="w-5 h-5 text-indigo-500" />
        ) : (
          <CloudOff className="w-5 h-5 text-slate-400" />
        )}
        <div>
          <p className="text-sm font-medium text-slate-700">
            Contribute to Network
          </p>
          <p className="text-xs text-slate-500">
            Help improve predictions for all drivers
          </p>
        </div>
      </div>

      <button
        onClick={() => onChange(!enabled)}
        disabled={isLoading}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          enabled ? "bg-indigo-600" : "bg-slate-300"
        } ${isLoading ? "opacity-50" : ""}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            enabled ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export default NetworkSettingsCard;
