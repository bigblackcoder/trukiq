"use client";

/**
 * Insights Dashboard Page
 * Story 6.1: Insights Dashboard Page
 *
 * Comprehensive dashboard showing:
 * - Profit trends over time
 * - Route performance analysis
 * - AI prediction accuracy
 * - Personal benchmarks vs network
 * - Goal progress tracking
 */

import { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  BarChart3,
  Target,
  Download,
  RefreshCw,
  Calendar,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout";
import { ProfitTrendChart } from "@/components/AI/ProfitTrendChart";
import { RoutePerformanceCard } from "@/components/AI/RoutePerformanceCard";
import { AIAccuracyMetrics } from "@/components/AI/AIAccuracyMetrics";
import { PersonalBenchmarksCard } from "@/components/AI/PersonalBenchmarksCard";
import { GoalSettingCard } from "@/components/AI/GoalSettingCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WobbleCard } from "@/components/aceternity/wobble-card";

const TIME_RANGES = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "12m", label: "Last 12 Months" },
  { value: "all", label: "All Time" },
];

export default function InsightsDashboard() {
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState("30d");
  const [showRangeDropdown, setShowRangeDropdown] = useState(false);

  const fetchSummary = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const response = await fetch(`/api/ai/insights/summary?range=${timeRange}`);
      const data = await response.json();

      if (data.success) {
        setSummary(data.data);
      } else {
        toast.error("Failed to load insights");
      }
    } catch (error) {
      console.error("Insights error:", error);
      toast.error("Failed to load insights data");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchSummary(false);
  };

  const handleExport = async () => {
    try {
      const response = await fetch(`/api/ai/insights/export?range=${timeRange}`);
      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `trukiq-insights-${timeRange}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast.success("Report exported successfully");
    } catch (error) {
      toast.error("Failed to export report");
    }
  };

  const selectedRange = TIME_RANGES.find((r) => r.value === timeRange);

  return (
    <AppShell title="Insights Dashboard">
      <div className="p-4 md:p-6 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">Insights Dashboard</h1>
            <Badge variant="default" className="bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 dark:text-purple-400">
              <Sparkles className="w-3 h-3 mr-1" />
              AI Powered
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            {/* Time Range Selector */}
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-[160px]">
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                {TIME_RANGES.map((range) => (
                  <SelectItem key={range.value} value={range.value}>
                    {range.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Export Button */}
            <Button variant="outline" onClick={handleExport}>
              <Download className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Export</span>
            </Button>

            {/* Refresh Button */}
            <Button
              variant="outline"
              size="icon"
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        {isLoading ? (
          <DashboardSkeleton />
        ) : (
          <div className="space-y-6">
            {/* Summary Stats Row with WobbleCard */}
            <WobbleCard containerClassName="w-full">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-2">
                <SummaryStatCard
                  label="Total Trips"
                  value={summary?.total_trips || 0}
                  change={summary?.trips_change}
                  icon={<BarChart3 className="w-5 h-5" />}
                  color="blue"
                />
                <SummaryStatCard
                  label="Total Profit"
                  value={`$${(summary?.total_profit || 0).toLocaleString()}`}
                  change={summary?.profit_change}
                  icon={<TrendingUp className="w-5 h-5" />}
                  color="green"
                />
                <SummaryStatCard
                  label="Avg. $/Mile"
                  value={`$${(summary?.avg_rate_per_mile || 0).toFixed(2)}`}
                  change={summary?.rpm_change}
                  icon={<Target className="w-5 h-5" />}
                  color="purple"
                />
                <SummaryStatCard
                  label="AI Accuracy"
                  value={`${(summary?.ai_accuracy || 0).toFixed(0)}%`}
                  change={summary?.accuracy_change}
                  icon={<Sparkles className="w-5 h-5" />}
                  color="amber"
                />
              </div>
            </WobbleCard>

            {/* Main Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <ProfitTrendChart
                  data={summary?.profit_trend}
                  timeRange={timeRange}
                  isLoading={isLoading}
                />
              </Card>
              <Card>
                <AIAccuracyMetrics
                  data={summary?.accuracy_metrics}
                  isLoading={isLoading}
                />
              </Card>
            </div>

            {/* Route Performance */}
            <Card>
              <RoutePerformanceCard
                routes={summary?.top_routes}
                isLoading={isLoading}
              />
            </Card>

            {/* Benchmarks and Goals Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <PersonalBenchmarksCard
                  benchmarks={summary?.benchmarks}
                  isLoading={isLoading}
                />
              </Card>
              <Card>
                <GoalSettingCard
                  goals={summary?.goals}
                  isLoading={isLoading}
                />
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

/**
 * Summary Stat Card - Updated with dark mode support
 */
function SummaryStatCard({ label, value, change, icon, color }) {
  const colorStyles = {
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    green: "bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400",
    purple: "bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
  };

  const isPositive = change >= 0;

  return (
    <div className="bg-card rounded-xl p-4 border border-border">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${colorStyles[color]}`}>
          {icon}
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      {change !== undefined && change !== null && (
        <p className={`text-xs mt-1 ${isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
          {isPositive ? "+" : ""}{change.toFixed(1)}% vs prev period
        </p>
      )}
    </div>
  );
}

/**
 * Dashboard Skeleton - Updated with dark mode support
 */
function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-card rounded-xl p-4 border border-border">
            <div className="h-4 bg-muted rounded w-1/2 mb-3"></div>
            <div className="h-8 bg-muted rounded w-2/3"></div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 h-80">
          <div className="h-full bg-muted rounded"></div>
        </Card>
        <Card className="p-6 h-80">
          <div className="h-full bg-muted rounded"></div>
        </Card>
      </div>
      <Card className="p-6 h-64">
        <div className="h-full bg-muted rounded"></div>
      </Card>
    </div>
  );
}
