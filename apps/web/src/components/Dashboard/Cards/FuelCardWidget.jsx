"use client";

/**
 * Fuel Card Dashboard Widget
 * Story 8.10: Show fuel card summary on dashboard
 *
 * Displays:
 * - Total fuel spend (this week/month)
 * - Average price per gallon
 * - Total gallons
 * - Quick link to transaction list
 */

import { useState, useEffect } from "react";
import {
  CreditCard,
  Fuel,
  DollarSign,
  Droplet,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  AlertCircle,
  Loader2,
  Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function FuelCardWidget() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState("week"); // week, month
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchFuelData();
  }, [period]);

  const fetchFuelData = async () => {
    try {
      setLoading(true);

      // Calculate date range based on period
      const endDate = new Date();
      const startDate = new Date();
      if (period === "week") {
        startDate.setDate(startDate.getDate() - 7);
      } else {
        startDate.setMonth(startDate.getMonth() - 1);
      }

      const params = new URLSearchParams({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });

      const response = await fetch(`/api/integrations/fuel-cards/transactions?${params}`);
      const result = await response.json();

      if (result.success) {
        setData({
          stats: result.stats,
          recentTransactions: result.transactions?.slice(0, 3) || [],
          connected: result.stats?.totalTransactions > 0 || false,
        });
        setError(null);
      } else {
        // No connection or no data
        setData({ connected: false, stats: null, recentTransactions: [] });
      }
    } catch (err) {
      console.error("Failed to fetch fuel card data:", err);
      setError("Failed to load fuel data");
      setData({ connected: false, stats: null, recentTransactions: [] });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatCurrencyPrecise = (amount) => {
    if (!amount && amount !== 0) return "$0.00";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 3,
    }).format(amount);
  };

  if (loading) {
    return (
      <Card className="animate-pulse">
        <CardHeader className="pb-3">
          <div className="h-5 bg-slate-200 rounded w-24" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-20 bg-slate-100 rounded" />
          <div className="h-16 bg-slate-100 rounded" />
        </CardContent>
      </Card>
    );
  }

  // Not connected state
  if (!data?.connected && !data?.stats?.totalTransactions) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-slate-500" />
            Fuel Card
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <CreditCard className="w-6 h-6 text-slate-400" />
            </div>
            <p className="text-sm text-slate-600 mb-3">
              Connect your fuel card to track spending
            </p>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => (window.location.href = "/settings/integrations")}
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Connect Fuel Card
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const stats = data.stats || {};

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-amber-500" />
            Fuel Spending
          </CardTitle>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPeriod("week")}
              className={`px-2 py-1 text-xs rounded ${
                period === "week"
                  ? "bg-blue-100 text-blue-700"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              7D
            </button>
            <button
              onClick={() => setPeriod("month")}
              className={`px-2 py-1 text-xs rounded ${
                period === "month"
                  ? "bg-blue-100 text-blue-700"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              30D
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Main Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-amber-50 rounded-lg p-3">
            <div className="flex items-center gap-1 text-amber-600 text-xs mb-1">
              <DollarSign className="w-3 h-3" />
              Total Spent
            </div>
            <p className="text-xl font-bold text-slate-800">
              {formatCurrency(stats.totalSpent || 0)}
            </p>
          </div>
          <div className="bg-blue-50 rounded-lg p-3">
            <div className="flex items-center gap-1 text-blue-600 text-xs mb-1">
              <Droplet className="w-3 h-3" />
              Gallons
            </div>
            <p className="text-xl font-bold text-slate-800">
              {(stats.totalGallons || 0).toFixed(0)}
            </p>
          </div>
        </div>

        {/* Secondary Stats */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
          <div className="flex items-center gap-2">
            <Fuel className="w-4 h-4 text-slate-500" />
            <span className="text-sm text-slate-600">Avg Price/Gallon</span>
          </div>
          <span className="text-sm font-semibold text-slate-800">
            {formatCurrencyPrecise(stats.avgPricePerGallon || 0)}
          </span>
        </div>

        {/* Unmatched Alert */}
        {stats.unmatchedCount > 0 && (
          <div className="flex items-center gap-2 p-2 bg-amber-50 rounded-lg border border-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <span className="text-xs text-amber-700">
              {stats.unmatchedCount} transaction{stats.unmatchedCount > 1 ? "s" : ""} need matching
            </span>
          </div>
        )}

        {/* Recent Transactions Preview */}
        {data.recentTransactions?.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              Recent
            </p>
            {data.recentTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between text-sm py-1 border-b border-slate-100 last:border-0"
              >
                <div className="flex items-center gap-2">
                  <Fuel className="w-3 h-3 text-amber-500" />
                  <span className="text-slate-700 truncate max-w-[120px]">
                    {tx.merchant?.name || "Fuel"}
                  </span>
                </div>
                <span className="font-medium text-slate-800">
                  {formatCurrency(tx.totalAmount)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* View All Link */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-between text-slate-600 hover:text-slate-800"
          onClick={() => (window.location.href = "/fuel/transactions")}
        >
          <span className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            View All Transactions
          </span>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
