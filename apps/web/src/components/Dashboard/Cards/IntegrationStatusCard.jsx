"use client";

import { useState, useEffect } from "react";
import {
  Plug,
  CheckCircle2,
  AlertCircle,
  Clock,
  Truck,
  CreditCard,
  RefreshCw,
  Settings,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/**
 * Integration Status Card
 *
 * Shows ELD and Fuel Card connection status:
 * - Connection health
 * - Last sync time
 * - Recent auto-completed trips
 * - Quick link to settings
 */
export function IntegrationStatusCard({ onSettingsClick }) {
  const [loading, setLoading] = useState(true);
  const [eldStatus, setEldStatus] = useState(null);
  const [fuelCardStatus, setFuelCardStatus] = useState(null);
  const [autoCompletions, setAutoCompletions] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchIntegrationStatus();
  }, []);

  const fetchIntegrationStatus = async () => {
    try {
      setLoading(true);

      // Fetch ELD connections
      const eldResponse = await fetch("/api/integrations/eld");
      const eldData = eldResponse.ok ? await eldResponse.json() : { connections: [] };

      // Fetch Fuel Card connections
      const fuelResponse = await fetch("/api/integrations/fuel-cards");
      const fuelData = fuelResponse.ok ? await fuelResponse.json() : { connections: [] };

      // Fetch auto-completion stats
      const completionResponse = await fetch("/api/integrations/auto-complete");
      const completionData = completionResponse.ok
        ? await completionResponse.json()
        : { stats: {}, pendingTrips: 0 };

      // Process ELD status
      const activeEld = eldData.connections?.filter(c => c.status === "active") || [];
      setEldStatus({
        connected: activeEld.length > 0,
        count: activeEld.length,
        provider: activeEld[0]?.provider || null,
        lastSync: activeEld[0]?.lastSyncAt || null,
        vehicleCount: activeEld.reduce((sum, c) => sum + (c.vehicleCount || 0), 0),
      });

      // Process Fuel Card status
      const activeFuel = fuelData.connections?.filter(c => c.status === "active") || [];
      setFuelCardStatus({
        connected: activeFuel.length > 0,
        count: activeFuel.length,
        provider: activeFuel[0]?.provider || null,
        lastSync: activeFuel[0]?.lastSyncAt || null,
      });

      // Process auto-completion stats
      setAutoCompletions({
        totalAutoCompleted: completionData.stats?.totalAutoCompletions || 0,
        thisWeek: completionData.stats?.completionsThisWeek || 0,
        profitThisWeek: completionData.stats?.profitThisWeek || 0,
        avgAccuracy: completionData.stats?.avgAccuracyPct || null,
        pendingTrips: completionData.pendingTrips || 0,
      });

      setError(null);
    } catch (err) {
      console.error("Failed to fetch integration status:", err);
      setError("Failed to load integration status");
    } finally {
      setLoading(false);
    }
  };

  const formatLastSync = (timestamp) => {
    if (!timestamp) return "Never";
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return date.toLocaleDateString();
  };

  const formatCurrency = (amount) => {
    if (!amount) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getProviderLabel = (provider) => {
    const labels = {
      samsara: "Samsara",
      motive: "Motive",
      wex: "WEX",
      comdata: "Comdata",
      efs: "EFS",
      rts: "RTS",
    };
    return labels[provider] || provider;
  };

  if (loading) {
    return (
      <Card className="animate-pulse">
        <CardHeader className="pb-3">
          <div className="h-5 bg-slate-200 rounded w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-16 bg-slate-100 rounded" />
          <div className="h-16 bg-slate-100 rounded" />
        </CardContent>
      </Card>
    );
  }

  const hasAnyConnection = eldStatus?.connected || fuelCardStatus?.connected;
  const allHealthy =
    (eldStatus?.connected || !eldStatus) && (fuelCardStatus?.connected || !fuelCardStatus);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Plug className="w-4 h-4 text-slate-500" />
            Integrations
          </CardTitle>
          {hasAnyConnection && (
            <Badge
              variant={allHealthy ? "default" : "destructive"}
              className={allHealthy ? "bg-green-100 text-green-700" : ""}
            >
              {allHealthy ? "Connected" : "Issue"}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* ELD Connection */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-full ${
                eldStatus?.connected ? "bg-green-100" : "bg-slate-200"
              }`}
            >
              <Truck
                className={`w-4 h-4 ${
                  eldStatus?.connected ? "text-green-600" : "text-slate-400"
                }`}
              />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700">
                {eldStatus?.connected ? getProviderLabel(eldStatus.provider) : "ELD"}{" "}
                {eldStatus?.connected && eldStatus.vehicleCount > 0 && (
                  <span className="text-slate-500 font-normal">
                    ({eldStatus.vehicleCount} vehicles)
                  </span>
                )}
              </p>
              <p className="text-xs text-slate-500">
                {eldStatus?.connected ? (
                  <>
                    <Clock className="w-3 h-3 inline mr-1" />
                    {formatLastSync(eldStatus.lastSync)}
                  </>
                ) : (
                  "Not connected"
                )}
              </p>
            </div>
          </div>
          {eldStatus?.connected ? (
            <CheckCircle2 className="w-5 h-5 text-green-500" />
          ) : (
            <AlertCircle className="w-5 h-5 text-slate-300" />
          )}
        </div>

        {/* Fuel Card Connection */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-full ${
                fuelCardStatus?.connected ? "bg-green-100" : "bg-slate-200"
              }`}
            >
              <CreditCard
                className={`w-4 h-4 ${
                  fuelCardStatus?.connected ? "text-green-600" : "text-slate-400"
                }`}
              />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700">
                {fuelCardStatus?.connected
                  ? getProviderLabel(fuelCardStatus.provider)
                  : "Fuel Card"}
              </p>
              <p className="text-xs text-slate-500">
                {fuelCardStatus?.connected ? (
                  <>
                    <Clock className="w-3 h-3 inline mr-1" />
                    {formatLastSync(fuelCardStatus.lastSync)}
                  </>
                ) : (
                  "Not connected"
                )}
              </p>
            </div>
          </div>
          {fuelCardStatus?.connected ? (
            <CheckCircle2 className="w-5 h-5 text-green-500" />
          ) : (
            <AlertCircle className="w-5 h-5 text-slate-300" />
          )}
        </div>

        {/* Auto-Completion Stats (only show if we have connections) */}
        {hasAnyConnection && autoCompletions && (
          <div className="border-t pt-3 mt-3">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">
              Zero-Entry Tracking
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="text-center p-2 bg-slate-50 rounded">
                <p className="text-lg font-semibold text-slate-700">
                  {autoCompletions.thisWeek}
                </p>
                <p className="text-xs text-slate-500">Trips this week</p>
              </div>
              <div className="text-center p-2 bg-slate-50 rounded">
                <p className="text-lg font-semibold text-green-600">
                  {formatCurrency(autoCompletions.profitThisWeek)}
                </p>
                <p className="text-xs text-slate-500">Tracked profit</p>
              </div>
            </div>
            {autoCompletions.pendingTrips > 0 && (
              <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                <RefreshCw className="w-3 h-3" />
                {autoCompletions.pendingTrips} trips pending completion
              </p>
            )}
            {autoCompletions.avgAccuracy && (
              <p className="text-xs text-slate-500 mt-1">
                {autoCompletions.avgAccuracy}% prediction accuracy
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="pt-2">
          {hasAnyConnection ? (
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-between"
              onClick={onSettingsClick || (() => (window.location.href = "/settings/integrations"))}
            >
              <span className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Manage Integrations
              </span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="w-full"
              onClick={onSettingsClick || (() => (window.location.href = "/settings/integrations"))}
            >
              <Plug className="w-4 h-4 mr-2" />
              Connect Your ELD & Fuel Card
            </Button>
          )}
        </div>

        {/* Not connected prompt */}
        {!hasAnyConnection && (
          <p className="text-xs text-slate-500 text-center">
            Connect your ELD and fuel card to enable zero-entry trip tracking
          </p>
        )}
      </CardContent>
    </Card>
  );
}
