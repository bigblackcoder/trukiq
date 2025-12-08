"use client";

/**
 * Personalization Settings Page
 * Story 6.9: Personalization Settings Page
 *
 * Centralized settings for AI personalization:
 * - Truck/equipment profile
 * - Operating costs configuration
 * - Preferred routes/corridors
 * - Notification preferences
 * - Network contribution settings
 */

import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Settings,
  Truck,
  DollarSign,
  MapPin,
  Bell,
  Users,
  Save,
  Loader2,
  Check,
} from "lucide-react";
import { toast } from "sonner";

import Footer from "@/components/Footer";
import { NetworkSettingsCard } from "@/components/AI/NetworkSettingsCard";
import { NotificationPreferencesCard } from "@/components/AI/NotificationPreferencesCard";
import { TeamManagementCard } from "@/components/AI/TeamManagementCard";
import { Building2 } from "lucide-react";

import { Link2 } from "lucide-react";

const TABS = [
  { id: "team", label: "Team", icon: Building2 },
  { id: "integrations", label: "Integrations", icon: Link2, href: "/settings/integrations" },
  { id: "equipment", label: "Equipment", icon: Truck },
  { id: "costs", label: "Operating Costs", icon: DollarSign },
  { id: "routes", label: "Preferred Routes", icon: MapPin },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "network", label: "Network", icon: Users },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("equipment");
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/ai/settings");
      const data = await response.json();

      if (data.success) {
        setSettings(data.data);
      }
    } catch (error) {
      console.error("Settings fetch error:", error);
      toast.error("Failed to load settings");
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async (section, values) => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/ai/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, ...values }),
      });

      const data = await response.json();

      if (data.success) {
        setSettings(data.data);
        toast.success("Settings saved!");
      } else {
        toast.error("Failed to save settings");
      }
    } catch (error) {
      toast.error("Error saving settings");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-inter">
      {/* Header */}
      <header className="bg-white shadow-sm border-b px-4 md:px-6 py-4 sticky top-0 z-10">
        <div className="flex items-center">
          <a href="/" className="mr-4">
            <ArrowLeft className="w-6 h-6 text-slate-500 hover:text-slate-700" />
          </a>
          <div className="flex items-center">
            <img
              src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
              alt="TrukIQ Logo"
              className="w-8 h-8 mr-2"
            />
            <h1 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
              AI Settings
              <Settings className="w-5 h-5 text-slate-400" />
            </h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 md:px-6 py-6">
        <div className="max-w-4xl mx-auto">
          {/* Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-4 mb-6">
            {TABS.map((tab) => {
              const Icon = tab.icon;

              // If tab has href, render as link
              if (tab.href) {
                return (
                  <a
                    key={tab.id}
                    href={tab.href}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors bg-white text-slate-600 hover:bg-slate-50 border"
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </a>
                );
              }

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === tab.id
                      ? "bg-blue-100 text-blue-700"
                      : "bg-white text-slate-600 hover:bg-slate-50 border"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {activeTab === "team" && (
            <TeamManagementCard />
          )}

          {isLoading && activeTab !== "team" ? (
            <div className="bg-white rounded-[12px] p-8 shadow-sm border">
              <div className="flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              </div>
            </div>
          ) : (
            <>
              {activeTab === "equipment" && (
                <EquipmentSettings
                  settings={settings?.equipment}
                  onSave={(values) => saveSettings("equipment", values)}
                  isSaving={isSaving}
                />
              )}

              {activeTab === "costs" && (
                <CostSettings
                  settings={settings?.costs}
                  onSave={(values) => saveSettings("costs", values)}
                  isSaving={isSaving}
                />
              )}

              {activeTab === "routes" && (
                <RouteSettings
                  settings={settings?.routes}
                  onSave={(values) => saveSettings("routes", values)}
                  isSaving={isSaving}
                />
              )}

              {activeTab === "notifications" && (
                <NotificationPreferencesCard />
              )}

              {activeTab === "network" && (
                <NetworkSettingsCard />
              )}
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

/**
 * Equipment Settings Section
 */
function EquipmentSettings({ settings = {}, onSave, isSaving }) {
  const [values, setValues] = useState({
    truck_class: settings.truck_class || "Class 8",
    equipment_type: settings.equipment_type || "Dry Van",
    engine_size: settings.engine_size || "",
    year: settings.year || "",
    avg_mpg: settings.avg_mpg || "",
  });

  const handleChange = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="text-lg font-medium text-slate-800">Equipment Profile</h2>
        <p className="text-sm text-slate-500">
          Configure your truck details for accurate predictions
        </p>
      </div>

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Truck Class
            </label>
            <select
              value={values.truck_class}
              onChange={(e) => handleChange("truck_class", e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Class 8">Class 8 (Over 33,000 lbs)</option>
              <option value="Class 7">Class 7 (26,001-33,000 lbs)</option>
              <option value="Class 6">Class 6 (19,501-26,000 lbs)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Equipment Type
            </label>
            <select
              value={values.equipment_type}
              onChange={(e) => handleChange("equipment_type", e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Dry Van">Dry Van</option>
              <option value="Reefer">Reefer</option>
              <option value="Flatbed">Flatbed</option>
              <option value="Tanker">Tanker</option>
              <option value="Stepdeck">Stepdeck</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Engine Size (optional)
            </label>
            <input
              type="text"
              value={values.engine_size}
              onChange={(e) => handleChange("engine_size", e.target.value)}
              placeholder="e.g., 13L, 15L"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Model Year (optional)
            </label>
            <input
              type="number"
              value={values.year}
              onChange={(e) => handleChange("year", e.target.value)}
              placeholder="e.g., 2022"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Average MPG (optional)
            </label>
            <input
              type="number"
              step="0.1"
              value={values.avg_mpg}
              onChange={(e) => handleChange("avg_mpg", e.target.value)}
              placeholder="e.g., 6.5"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-slate-400 mt-1">
              Leave blank to use AI-calculated average based on your trip history
            </p>
          </div>
        </div>
      </div>

      <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
        <button
          onClick={() => onSave(values)}
          disabled={isSaving}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Changes
        </button>
      </div>
    </div>
  );
}

/**
 * Cost Settings Section
 */
function CostSettings({ settings = {}, onSave, isSaving }) {
  const [values, setValues] = useState({
    fuel_price_per_gallon: settings.fuel_price_per_gallon || "",
    cost_per_mile: settings.cost_per_mile || "",
    driver_pay_per_mile: settings.driver_pay_per_mile || "",
    insurance_per_mile: settings.insurance_per_mile || "",
    maintenance_per_mile: settings.maintenance_per_mile || "",
  });

  const handleChange = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="text-lg font-medium text-slate-800">Operating Costs</h2>
        <p className="text-sm text-slate-500">
          Configure your cost structure for accurate profit calculations
        </p>
      </div>

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Fuel Price ($/gallon)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
              <input
                type="number"
                step="0.01"
                value={values.fuel_price_per_gallon}
                onChange={(e) => handleChange("fuel_price_per_gallon", e.target.value)}
                placeholder="4.50"
                className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Total Cost Per Mile
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
              <input
                type="number"
                step="0.01"
                value={values.cost_per_mile}
                onChange={(e) => handleChange("cost_per_mile", e.target.value)}
                placeholder="1.75"
                className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Or break down below for detailed tracking
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Driver Pay ($/mile)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
              <input
                type="number"
                step="0.01"
                value={values.driver_pay_per_mile}
                onChange={(e) => handleChange("driver_pay_per_mile", e.target.value)}
                placeholder="0.55"
                className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Insurance ($/mile)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
              <input
                type="number"
                step="0.01"
                value={values.insurance_per_mile}
                onChange={(e) => handleChange("insurance_per_mile", e.target.value)}
                placeholder="0.10"
                className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Maintenance ($/mile)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
              <input
                type="number"
                step="0.01"
                value={values.maintenance_per_mile}
                onChange={(e) => handleChange("maintenance_per_mile", e.target.value)}
                placeholder="0.15"
                className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
        <button
          onClick={() => onSave(values)}
          disabled={isSaving}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Changes
        </button>
      </div>
    </div>
  );
}

/**
 * Route Settings Section
 */
function RouteSettings({ settings = {}, onSave, isSaving }) {
  const [values, setValues] = useState({
    home_base: settings.home_base || "",
    preferred_corridors: settings.preferred_corridors || [],
    max_deadhead_miles: settings.max_deadhead_miles || "",
    avoid_regions: settings.avoid_regions || [],
  });

  const handleChange = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="text-lg font-medium text-slate-800">Route Preferences</h2>
        <p className="text-sm text-slate-500">
          Configure your preferred routes and operating area
        </p>
      </div>

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Home Base Location
            </label>
            <input
              type="text"
              value={values.home_base}
              onChange={(e) => handleChange("home_base", e.target.value)}
              placeholder="e.g., Dallas, TX"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-slate-400 mt-1">
              AI will prioritize routes that return you home
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Max Deadhead Miles
            </label>
            <input
              type="number"
              value={values.max_deadhead_miles}
              onChange={(e) => handleChange("max_deadhead_miles", e.target.value)}
              placeholder="e.g., 150"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-slate-400 mt-1">
              Maximum empty miles to pick up a load
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Preferred Corridors
            </label>
            <input
              type="text"
              value={values.preferred_corridors.join(", ")}
              onChange={(e) =>
                handleChange(
                  "preferred_corridors",
                  e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                )
              }
              placeholder="e.g., I-35, I-10, I-40"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-slate-400 mt-1">
              Comma-separated list of preferred highways
            </p>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Regions to Avoid (optional)
            </label>
            <input
              type="text"
              value={values.avoid_regions.join(", ")}
              onChange={(e) =>
                handleChange(
                  "avoid_regions",
                  e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                )
              }
              placeholder="e.g., Northeast, California"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
        <button
          onClick={() => onSave(values)}
          disabled={isSaving}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Changes
        </button>
      </div>
    </div>
  );
}
