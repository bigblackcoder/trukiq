"use client";

import { Link, Navigate } from "react-router-dom";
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
import { DashboardCustomizationDialog } from "@/components/Dashboard/DashboardCustomizationDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings2 } from "lucide-react";
import { useState } from "react";

export default function TruckDashboard() {
  const { data: user, loading: userLoading } = useUser();
  const {
    trucks,
    selectedTruck,
    setSelectedTruck,
    loading: trucksLoading,
    error: trucksError,
  } = useTruckData();
  const {
    telemetryData,
    isLoading: telemetryLoading,
    error: telemetryError,
  } = useTelemetry(selectedTruck);
  const { fuelData, isLoading: fuelLoading, error: fuelError } =
    useFuelData(selectedTruck);
  const { activeDropdown, handleDropdownClick } = useDropdown();
  const [showCustomization, setShowCustomization] = useState(false);

  // Show loading state while checking authentication
  if (userLoading) {
    return <LoadingState />;
  }

  // Redirect unauthenticated users to landing page
  if (!user) {
    return <Navigate to="/landing" replace />;
  }

  // Show skeleton dashboard while loading truck data
  const isDataLoading = trucksLoading || telemetryLoading || fuelLoading;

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
      headerActions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowCustomization(true)}
          className="gap-2"
        >
          <Settings2 className="w-4 h-4" />
          Customize
        </Button>
      }
    >
      <CriticalAlertBanner alerts={criticalAlerts} />
      <HighPriorityAlertBanner alerts={highAlerts} />

      {trucksError ? (
        <Card className="m-4 md:m-6">
          <CardHeader>
            <CardTitle>We couldn&apos;t load your trucks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Please refresh. If this keeps happening, check that your account is signed in correctly.
            </p>
            <Button onClick={() => window.location.reload()}>Reload</Button>
          </CardContent>
        </Card>
      ) : !selectedTruck ? (
        <Card className="m-4 md:m-6">
          <CardHeader>
            <CardTitle>Connect your first truck</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              You don&apos;t have any trucks connected yet. Add a truck and connect your ELD to start seeing live data.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/fleet">Add a truck</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/settings/integrations">Connect ELD</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : isDataLoading ? (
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

      {(telemetryError || fuelError) && selectedTruck ? (
        <div className="px-4 md:px-6 pb-4 text-sm text-muted-foreground">
          Live data is not available yet. Connect an ELD integration to start streaming telemetry.
        </div>
      ) : null}

      <DashboardCustomizationDialog
        open={showCustomization}
        onOpenChange={setShowCustomization}
      />
    </AppShell>
  );
}
