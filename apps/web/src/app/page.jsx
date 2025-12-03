"use client";

import { Navigate } from "react-router-dom";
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

  // Redirect unauthenticated users to landing page
  if (!user) {
    return <Navigate to="/landing" replace />;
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
