"use client";

/**
 * Trip History Page
 * Story 3.8: Trip History View
 *
 * Shows completed trip history with:
 * - List of all completed trips
 * - Date, route, profit, AI accuracy
 * - Filtering and pagination
 * - Click to view details
 */

import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  History,
  Calendar,
  MapPin,
  DollarSign,
  Target,
  Filter,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { toast } from "sonner";

import Footer from "@/components/Footer";
import { VarianceDisplay } from "@/components/AI/VarianceDisplay";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

export default function TripHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [trips, setTrips] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, has_more: false });
  const [selectedTrip, setSelectedTrip] = useState(null);

  // Filters
  const [dateFilter, setDateFilter] = useState("all"); // all, week, month, quarter
  const [profitFilter, setProfitFilter] = useState("all"); // all, positive, negative
  const [sortBy, setSortBy] = useState("date_desc"); // date_desc, date_asc, profit_desc, profit_asc

  const limit = 20;
  const offset = parseInt(searchParams.get("offset") || "0");

  useEffect(() => {
    fetchTrips();
  }, [offset, dateFilter, profitFilter, sortBy]);

  const fetchTrips = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset),
      });

      const response = await fetch(`/api/ai/trips/complete?${params}`);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error?.message || "Failed to fetch trips");
      }

      // Apply client-side filtering/sorting for now
      let filtered = data.data;

      // Date filter
      if (dateFilter !== "all") {
        const now = new Date();
        const cutoff = new Date();
        if (dateFilter === "week") cutoff.setDate(now.getDate() - 7);
        if (dateFilter === "month") cutoff.setMonth(now.getMonth() - 1);
        if (dateFilter === "quarter") cutoff.setMonth(now.getMonth() - 3);
        filtered = filtered.filter((t) => new Date(t.created_at) >= cutoff);
      }

      // Profit filter
      if (profitFilter === "positive") {
        filtered = filtered.filter((t) => t.actual_profit > 0);
      } else if (profitFilter === "negative") {
        filtered = filtered.filter((t) => t.actual_profit < 0);
      }

      // Sort
      filtered.sort((a, b) => {
        if (sortBy === "date_desc") return new Date(b.created_at) - new Date(a.created_at);
        if (sortBy === "date_asc") return new Date(a.created_at) - new Date(b.created_at);
        if (sortBy === "profit_desc") return b.actual_profit - a.actual_profit;
        if (sortBy === "profit_asc") return a.actual_profit - b.actual_profit;
        return 0;
      });

      setTrips(filtered);
      setPagination(data.pagination);
    } catch (error) {
      console.error("Failed to fetch trips:", error);
      toast.error("Failed to load trip history");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePageChange = (newOffset) => {
    setSearchParams({ offset: String(newOffset) });
  };

  const handleViewDetails = (trip) => {
    setSelectedTrip(selectedTrip?.id === trip.id ? null : trip);
  };

  // Calculate summary stats
  const stats = calculateStats(trips);

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-inter">
      {/* Header */}
      <header className="bg-white shadow-sm border-b px-4 md:px-6 py-4">
        <div className="flex items-center justify-between">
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
                <History className="w-5 h-5 text-blue-500" />
                Trip History
              </h1>
            </div>
          </div>

          <a
            href="/load-analysis"
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            New Analysis
          </a>
        </div>
      </header>

      <main className="container mx-auto px-4 md:px-6 py-8">
        <div className="max-w-5xl mx-auto">
          {/* Summary Stats */}
          {!isLoading && trips.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <StatCard
                label="Total Trips"
                value={stats.totalTrips}
                icon={<History className="w-4 h-4 text-blue-500" />}
              />
              <StatCard
                label="Total Profit"
                value={`$${stats.totalProfit.toLocaleString()}`}
                icon={<DollarSign className="w-4 h-4 text-green-500" />}
                valueColor={stats.totalProfit >= 0 ? "text-green-600" : "text-red-600"}
              />
              <StatCard
                label="Avg Profit"
                value={`$${stats.avgProfit.toFixed(0)}`}
                icon={<TrendingUp className="w-4 h-4 text-slate-500" />}
              />
              <StatCard
                label="AI Accuracy"
                value={`${stats.avgAccuracy.toFixed(0)}%`}
                icon={<Target className="w-4 h-4 text-purple-500" />}
              />
            </div>
          )}

          {/* Filters */}
          <div className="bg-white rounded-[12px] p-4 shadow-sm border mb-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <span className="text-sm text-slate-600">Filter:</span>
              </div>

              {/* Date Filter */}
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Time</option>
                <option value="week">Last Week</option>
                <option value="month">Last Month</option>
                <option value="quarter">Last 3 Months</option>
              </select>

              {/* Profit Filter */}
              <select
                value={profitFilter}
                onChange={(e) => setProfitFilter(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Trips</option>
                <option value="positive">Profitable</option>
                <option value="negative">Unprofitable</option>
              </select>

              {/* Sort */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="date_desc">Newest First</option>
                <option value="date_asc">Oldest First</option>
                <option value="profit_desc">Highest Profit</option>
                <option value="profit_asc">Lowest Profit</option>
              </select>
            </div>
          </div>

          {/* Trip List */}
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <TripCardSkeleton key={i} />
              ))}
            </div>
          ) : trips.length === 0 ? (
            <EmptyState
              icon={History}
              title="No completed trips yet"
              description="Complete your first trip to see it here"
              action={{
                label: "Analyze a Load",
                href: "/load-analysis",
              }}
            />
          ) : (
            <div className="space-y-4">
              {trips.map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  isExpanded={selectedTrip?.id === trip.id}
                  onToggle={() => handleViewDetails(trip)}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.total > limit && (
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                onClick={() => handlePageChange(Math.max(0, offset - limit))}
                disabled={offset === 0}
                className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
              >
                Previous
              </button>
              <span className="text-sm text-slate-500">
                {offset + 1} - {Math.min(offset + limit, pagination.total)} of {pagination.total}
              </span>
              <button
                onClick={() => handlePageChange(offset + limit)}
                disabled={!pagination.has_more}
                className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

/**
 * Trip Card Component
 */
function TripCard({ trip, isExpanded, onToggle }) {
  const accuracy = 100 - Math.abs(trip.profit_variance_percent || 0);

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      {/* Header Row */}
      <button
        onClick={onToggle}
        className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-4">
          {/* Date */}
          <div className="text-center min-w-[50px]">
            <p className="text-xs text-slate-400">
              {new Date(trip.created_at).toLocaleDateString("en-US", { month: "short" })}
            </p>
            <p className="text-lg font-bold text-slate-700">
              {new Date(trip.created_at).getDate()}
            </p>
          </div>

          {/* Route */}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm text-slate-700">
              <MapPin className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
              <span className="truncate max-w-[120px]">
                {trip.origin_address?.split(",")[0] || "Origin"}
              </span>
              <span className="text-slate-400">→</span>
              <MapPin className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
              <span className="truncate max-w-[120px]">
                {trip.destination_address?.split(",")[0] || "Destination"}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {trip.route_miles?.toLocaleString()} miles
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Actual Profit */}
          <div className="text-right">
            <p className="text-xs text-slate-400">Actual Profit</p>
            <p className={`text-lg font-bold ${trip.actual_profit >= 0 ? "text-green-600" : "text-red-600"}`}>
              {trip.actual_profit >= 0 ? "+" : ""}${trip.actual_profit?.toFixed(0)}
            </p>
          </div>

          {/* Accuracy */}
          <div className="text-center">
            <p className="text-xs text-slate-400">Accuracy</p>
            <AccuracyBadge accuracy={accuracy} />
          </div>

          {/* Expand Arrow */}
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          )}
        </div>
      </button>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="px-6 pb-6 pt-2 border-t border-slate-100">
          <VarianceDisplay
            predicted={{
              profit: trip.predicted_profit,
              fuel_gallons: parseFloat(trip.predicted_fuel_gallons) || (trip.route_miles / 6),
              fuel_cost: trip.predicted_fuel_cost,
              time_hours: trip.predicted_time_hours,
              miles: trip.route_miles,
            }}
            actual={{
              profit: trip.actual_profit,
              fuel_gallons: trip.actual_fuel_gallons,
              fuel_cost: trip.actual_fuel_cost,
              mpg: trip.actual_mpg,
              time_hours: trip.actual_time_hours,
            }}
            variance={{
              profit_percent: trip.profit_variance_percent,
              fuel_percent: trip.fuel_variance_percent,
              time_percent: trip.time_variance_percent,
            }}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Stat Card Component
 */
function StatCard({ label, value, icon, valueColor = "text-slate-700" }) {
  return (
    <div className="bg-white rounded-[12px] p-4 shadow-sm border">
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-xs text-slate-500">{label}</span>
      </div>
      <p className={`text-xl font-bold ${valueColor}`}>{value}</p>
    </div>
  );
}

/**
 * Accuracy Badge Component
 */
function AccuracyBadge({ accuracy }) {
  const level = accuracy >= 90 ? "excellent" : accuracy >= 75 ? "good" : accuracy >= 50 ? "fair" : "poor";

  const styles = {
    excellent: "bg-green-100 text-green-700",
    good: "bg-blue-100 text-blue-700",
    fair: "bg-amber-100 text-amber-700",
    poor: "bg-red-100 text-red-700",
  };

  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[level]}`}>
      {Math.max(0, accuracy).toFixed(0)}%
    </span>
  );
}

/**
 * Trip Card Skeleton Component
 */
function TripCardSkeleton() {
  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      <div className="w-full px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Date skeleton */}
          <div className="text-center min-w-[50px]">
            <Skeleton className="h-3 w-8 mb-1 mx-auto" />
            <Skeleton className="h-6 w-8 mx-auto" />
          </div>

          {/* Route skeleton */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 mb-1">
              <Skeleton className="h-3.5 w-3.5 rounded-full" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-3" />
              <Skeleton className="h-3.5 w-3.5 rounded-full" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-3 w-16" />
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Profit skeleton */}
          <div className="text-right">
            <Skeleton className="h-3 w-16 mb-1" />
            <Skeleton className="h-6 w-20" />
          </div>

          {/* Accuracy skeleton */}
          <div className="text-center">
            <Skeleton className="h-3 w-12 mb-1" />
            <Skeleton className="h-6 w-12 rounded-full" />
          </div>

          {/* Arrow skeleton */}
          <Skeleton className="h-5 w-5 rounded" />
        </div>
      </div>
    </div>
  );
}

/**
 * Calculate summary stats from trips
 */
function calculateStats(trips) {
  if (!trips || trips.length === 0) {
    return { totalTrips: 0, totalProfit: 0, avgProfit: 0, avgAccuracy: 0 };
  }

  const totalTrips = trips.length;
  const totalProfit = trips.reduce((sum, t) => sum + (t.actual_profit || 0), 0);
  const avgProfit = totalProfit / totalTrips;

  const accuracies = trips.map((t) => 100 - Math.abs(t.profit_variance_percent || 0));
  const avgAccuracy = accuracies.reduce((sum, a) => sum + a, 0) / totalTrips;

  return { totalTrips, totalProfit, avgProfit, avgAccuracy };
}
