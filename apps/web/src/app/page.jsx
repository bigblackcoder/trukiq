"use client";

import useUser from "@/utils/useUser";
import { useTruckData } from "@/hooks/useTruckData";
import { useTelemetry } from "@/hooks/useTelemetry";
import { useFuelData } from "@/hooks/useFuelData";
import { useDropdown } from "@/hooks/useDropdown";
import { LoadingState, DashboardSkeleton } from "@/components/Dashboard/LoadingState";
import {
  CriticalAlertBanner,
  HighPriorityAlertBanner,
} from "@/components/Dashboard/AlertBanner";
import { DashboardGrid } from "@/components/Dashboard/DashboardGrid";
import { AppShell } from "@/components/layout";
import { Button } from "@/components/ui/button";

export default function TruckDashboard() {
  const { data: user, loading: userLoading } = useUser();
  const { trucks, selectedTruck, setSelectedTruck, loading } = useTruckData();
  const telemetryData = useTelemetry(selectedTruck);
  const fuelData = useFuelData(selectedTruck);
  const { activeDropdown, handleDropdownClick } = useDropdown();

  // Show loading state while checking authentication
  if (userLoading) {
    return <LoadingState />;
  }

  // If user is not authenticated, show sign in prompt
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 shadow-2xl text-center max-w-md w-full">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-indigo-600">
            <svg
              className="h-8 w-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-4">
            Welcome to TrukIQ
          </h1>
          <p className="text-gray-600 mb-8">
            Sign in to access your fleet dashboard and real-time truck data.
          </p>
          <div className="space-y-3">
            <a
              href="/account/signin"
              className="block w-full rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-base font-medium text-white transition-all hover:from-blue-700 hover:to-indigo-700"
            >
              Sign In
            </a>
            <a
              href="/account/signup"
              className="block w-full rounded-lg border border-gray-300 px-4 py-3 text-base font-medium text-gray-700 transition-all hover:bg-gray-50"
            >
              Create Account
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Show skeleton dashboard while loading truck data
  const isDataLoading = loading || (!telemetryData && selectedTruck);

  const criticalAlerts =
    telemetryData?.alerts?.filter((alert) => alert.priority === "critical") ||
    [];
  const highAlerts =
    telemetryData?.alerts?.filter((alert) => alert.priority === "high") || [];

  return (
    <AppShell
      user={user}
      trucks={trucks}
      selectedTruck={selectedTruck}
      onTruckChange={setSelectedTruck}
      criticalAlerts={criticalAlerts}
      highAlerts={highAlerts}
      title="Dashboard"
    >
      <CriticalAlertBanner alerts={criticalAlerts} />
      <HighPriorityAlertBanner alerts={highAlerts} />

      {isDataLoading ? (
        <DashboardSkeleton />
      ) : (
        <DashboardGrid
          telemetryData={telemetryData}
          fuelData={fuelData}
          selectedTruck={selectedTruck}
          activeDropdown={activeDropdown}
          handleDropdownClick={handleDropdownClick}
        />
      )}
    </AppShell>
  );
}
