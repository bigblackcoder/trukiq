"use client";

/**
 * Fuel Transactions Page
 * Story 8.6: View imported fuel transactions with filtering and manual matching
 *
 * Features:
 * - View all fuel card transactions
 * - Filter by date range, truck, match status
 * - Manual match/unmatch transactions to trips
 * - Summary stats (total spent, gallons, avg price)
 */

import { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Fuel,
  CreditCard,
  MapPin,
  Calendar,
  Clock,
  Filter,
  Search,
  Check,
  X,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronRight,
  Link2,
  Unlink,
  TrendingUp,
  DollarSign,
  Droplet,
  Truck,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import Footer from "@/components/Footer";

export default function FuelTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ total: 0, limit: 50, offset: 0, hasMore: false });
  const [isLoading, setIsLoading] = useState(true);
  const [trucks, setTrucks] = useState([]);

  // Filters
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    truckId: "",
    matchStatus: "",
  });
  const [showFilters, setShowFilters] = useState(false);

  // Manual matching modal
  const [matchingTransaction, setMatchingTransaction] = useState(null);
  const [availableTrips, setAvailableTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(false);

  useEffect(() => {
    fetchTransactions();
    fetchTrucks();
  }, []);

  const fetchTransactions = useCallback(async (offset = 0) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.startDate) params.set("startDate", filters.startDate);
      if (filters.endDate) params.set("endDate", filters.endDate);
      if (filters.truckId) params.set("truckId", filters.truckId);
      if (filters.matchStatus) params.set("matchStatus", filters.matchStatus);
      params.set("limit", "50");
      params.set("offset", offset.toString());

      const response = await fetch(`/api/integrations/fuel-cards/transactions?${params}`);
      const data = await response.json();

      if (data.success) {
        setTransactions(data.transactions || []);
        setStats(data.stats || null);
        setPagination(data.pagination || { total: 0, limit: 50, offset: 0, hasMore: false });
      } else {
        toast.error(data.error || "Failed to load transactions");
      }
    } catch (error) {
      console.error("Failed to fetch transactions:", error);
      toast.error("Failed to load transactions");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  const fetchTrucks = async () => {
    try {
      const response = await fetch("/api/trucks");
      if (response.ok) {
        const data = await response.json();
        setTrucks(data.trucks || []);
      }
    } catch (error) {
      console.error("Failed to fetch trucks:", error);
    }
  };

  const applyFilters = () => {
    fetchTransactions(0);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setFilters({
      startDate: "",
      endDate: "",
      truckId: "",
      matchStatus: "",
    });
    fetchTransactions(0);
    setShowFilters(false);
  };

  const loadMoreTransactions = () => {
    const newOffset = pagination.offset + pagination.limit;
    fetchTransactions(newOffset);
  };

  // Manual Matching Functions
  const openMatchingModal = async (transaction) => {
    setMatchingTransaction(transaction);
    setLoadingTrips(true);

    try {
      // Fetch recent trips for this user that could match
      const txTime = new Date(transaction.transactionTime);
      const startDate = new Date(txTime.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const endDate = new Date(txTime.getTime() + 24 * 60 * 60 * 1000).toISOString();

      const response = await fetch(
        `/api/integrations/eld/trips?status=all&startDate=${startDate}&endDate=${endDate}&limit=20`
      );
      const data = await response.json();

      if (data.success) {
        setAvailableTrips(data.trips || []);
      }
    } catch (error) {
      console.error("Failed to fetch trips:", error);
      toast.error("Failed to load trips");
    } finally {
      setLoadingTrips(false);
    }
  };

  const matchToTrip = async (tripId) => {
    if (!matchingTransaction) return;

    try {
      const response = await fetch("/api/integrations/fuel-cards/transactions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId: matchingTransaction.id,
          tripId,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Transaction matched to trip");
        setMatchingTransaction(null);
        fetchTransactions(pagination.offset);
      } else {
        toast.error(data.error || "Failed to match transaction");
      }
    } catch (error) {
      toast.error("Failed to match transaction");
    }
  };

  const unmatchTransaction = async (transactionId) => {
    try {
      const response = await fetch("/api/integrations/fuel-cards/transactions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId,
          action: "unmatch",
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Transaction unmatched");
        fetchTransactions(pagination.offset);
      } else {
        toast.error(data.error || "Failed to unmatch");
      }
    } catch (error) {
      toast.error("Failed to unmatch transaction");
    }
  };

  const ignoreTransaction = async (transactionId) => {
    try {
      const response = await fetch("/api/integrations/fuel-cards/transactions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId,
          action: "ignore",
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Transaction marked as ignored");
        fetchTransactions(pagination.offset);
      } else {
        toast.error(data.error || "Failed to ignore");
      }
    } catch (error) {
      toast.error("Failed to ignore transaction");
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getMatchStatusBadge = (status) => {
    switch (status) {
      case "auto_matched":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">
            <Check className="w-3 h-3" />
            Auto-matched
          </span>
        );
      case "manual_matched":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
            <Link2 className="w-3 h-3" />
            Matched
          </span>
        );
      case "ignored":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-500 rounded-full">
            <X className="w-3 h-3" />
            Ignored
          </span>
        );
      case "unmatched":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700 rounded-full">
            <AlertCircle className="w-3 h-3" />
            Unmatched
          </span>
        );
    }
  };

  const getProviderLabel = (provider) => {
    const labels = {
      wex: "WEX",
      efs: "EFS",
      comdata: "Comdata",
      rts: "RTS",
    };
    return labels[provider] || provider;
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-inter">
      {/* Header */}
      <header className="bg-white shadow-sm border-b px-4 md:px-6 py-4 sticky top-0 z-10">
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
                Fuel Transactions
                <Fuel className="w-5 h-5 text-amber-500" />
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-3 py-2 text-sm border rounded-lg ${
                showFilters ? "bg-blue-50 border-blue-200 text-blue-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Filter className="w-4 h-4" />
              Filters
              {(filters.startDate || filters.endDate || filters.truckId || filters.matchStatus) && (
                <span className="w-2 h-2 bg-blue-500 rounded-full" />
              )}
            </button>
            <button
              onClick={() => fetchTransactions(0)}
              disabled={isLoading}
              className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Start Date</label>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">End Date</label>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Truck</label>
                <select
                  value={filters.truckId}
                  onChange={(e) => setFilters({ ...filters, truckId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Trucks</option>
                  {trucks.map((truck) => (
                    <option key={truck.id} value={truck.id}>
                      {truck.nickname || `${truck.make} ${truck.model}`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Match Status</label>
                <select
                  value={filters.matchStatus}
                  onChange={(e) => setFilters({ ...filters, matchStatus: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Status</option>
                  <option value="unmatched">Unmatched</option>
                  <option value="auto_matched">Auto-matched</option>
                  <option value="manual_matched">Manually Matched</option>
                  <option value="ignored">Ignored</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Clear
              </button>
              <button
                onClick={applyFilters}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Apply Filters
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="container mx-auto px-4 md:px-6 py-6">
        {/* Summary Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg border p-4">
              <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                <CreditCard className="w-4 h-4" />
                Transactions
              </div>
              <p className="text-2xl font-semibold text-slate-800">{stats.totalTransactions}</p>
            </div>
            <div className="bg-white rounded-lg border p-4">
              <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                <DollarSign className="w-4 h-4" />
                Total Spent
              </div>
              <p className="text-2xl font-semibold text-slate-800">{formatCurrency(stats.totalSpent)}</p>
            </div>
            <div className="bg-white rounded-lg border p-4">
              <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                <Droplet className="w-4 h-4" />
                Total Gallons
              </div>
              <p className="text-2xl font-semibold text-slate-800">{stats.totalGallons.toFixed(1)}</p>
            </div>
            <div className="bg-white rounded-lg border p-4">
              <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                <TrendingUp className="w-4 h-4" />
                Avg Price/Gal
              </div>
              <p className="text-2xl font-semibold text-slate-800">{formatCurrency(stats.avgPricePerGallon)}</p>
            </div>
          </div>
        )}

        {/* Unmatched Alert */}
        {stats?.unmatchedCount > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-medium text-amber-800">
                  {stats.unmatchedCount} unmatched transaction{stats.unmatchedCount > 1 ? "s" : ""}
                </h3>
                <p className="text-sm text-amber-700 mt-1">
                  These transactions couldn't be auto-matched to trips. Match them manually for accurate tracking.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Transactions List */}
        {isLoading ? (
          <div className="bg-white rounded-lg border p-12">
            <div className="flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-3" />
              <p className="text-slate-500">Loading transactions...</p>
            </div>
          </div>
        ) : transactions.length === 0 ? (
          <div className="bg-white rounded-lg border p-12 text-center">
            <Fuel className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-700 mb-2">No transactions found</h3>
            <p className="text-slate-500 mb-4">
              {filters.startDate || filters.endDate || filters.truckId || filters.matchStatus
                ? "Try adjusting your filters"
                : "Connect a fuel card to import transactions automatically"}
            </p>
            {!filters.startDate && !filters.endDate && !filters.truckId && !filters.matchStatus && (
              <a
                href="/settings/integrations"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <CreditCard className="w-4 h-4" />
                Connect Fuel Card
              </a>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map((tx) => (
              <TransactionCard
                key={tx.id}
                transaction={tx}
                onMatch={() => openMatchingModal(tx)}
                onUnmatch={() => unmatchTransaction(tx.id)}
                onIgnore={() => ignoreTransaction(tx.id)}
                formatCurrency={formatCurrency}
                formatDate={formatDate}
                formatTime={formatTime}
                getMatchStatusBadge={getMatchStatusBadge}
                getProviderLabel={getProviderLabel}
              />
            ))}

            {/* Load More */}
            {pagination.hasMore && (
              <div className="flex justify-center pt-4">
                <button
                  onClick={loadMoreTransactions}
                  className="flex items-center gap-2 px-6 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg border border-blue-200"
                >
                  Load More
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            )}

            <p className="text-center text-sm text-slate-500 py-4">
              Showing {transactions.length} of {pagination.total} transactions
            </p>
          </div>
        )}
      </main>

      {/* Manual Matching Modal */}
      {matchingTransaction && (
        <MatchingModal
          transaction={matchingTransaction}
          trips={availableTrips}
          loading={loadingTrips}
          onMatch={matchToTrip}
          onClose={() => setMatchingTransaction(null)}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
          formatTime={formatTime}
        />
      )}

      <Footer />
    </div>
  );
}

/**
 * Transaction Card Component
 */
function TransactionCard({
  transaction,
  onMatch,
  onUnmatch,
  onIgnore,
  formatCurrency,
  formatDate,
  formatTime,
  getMatchStatusBadge,
  getProviderLabel,
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
      {/* Main Row */}
      <div
        className="p-4 cursor-pointer hover:bg-slate-50"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Fuel className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-slate-800">
                  {transaction.merchant?.name || "Fuel Purchase"}
                </h3>
                {getMatchStatusBadge(transaction.matchStatus)}
              </div>
              <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {transaction.merchant?.city}, {transaction.merchant?.state}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDate(transaction.transactionTime)}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatTime(transaction.transactionTime)}
                </span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold text-slate-800">
              {formatCurrency(transaction.totalAmount)}
            </p>
            <p className="text-sm text-slate-500">
              {transaction.gallons.toFixed(2)} gal @ {formatCurrency(transaction.pricePerGallon)}/gal
            </p>
          </div>
        </div>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="border-t bg-slate-50 px-4 py-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
            <div>
              <span className="text-slate-500">Provider</span>
              <p className="font-medium text-slate-700">{getProviderLabel(transaction.provider)}</p>
            </div>
            <div>
              <span className="text-slate-500">Card</span>
              <p className="font-medium text-slate-700">
                ****{transaction.cardLastFour || "----"}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Fuel Type</span>
              <p className="font-medium text-slate-700">{transaction.fuelType || "Diesel"}</p>
            </div>
            {transaction.odometerReading && (
              <div>
                <span className="text-slate-500">Odometer</span>
                <p className="font-medium text-slate-700">
                  {transaction.odometerReading.toLocaleString()} mi
                </p>
              </div>
            )}
            {transaction.truckNickname && (
              <div>
                <span className="text-slate-500">Truck</span>
                <p className="font-medium text-slate-700 flex items-center gap-1">
                  <Truck className="w-3 h-3" />
                  {transaction.truckNickname}
                </p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
            {transaction.matchStatus === "unmatched" && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onMatch();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Link2 className="w-4 h-4" />
                  Match to Trip
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onIgnore();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                  Ignore
                </button>
              </>
            )}
            {(transaction.matchStatus === "auto_matched" || transaction.matchStatus === "manual_matched") && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onUnmatch();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
              >
                <Unlink className="w-4 h-4" />
                Unmatch
              </button>
            )}
            {transaction.matchStatus === "ignored" && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMatch();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50"
              >
                <Link2 className="w-4 h-4" />
                Match to Trip
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Manual Matching Modal
 */
function MatchingModal({ transaction, trips, loading, onMatch, onClose, formatCurrency, formatDate, formatTime }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Match Transaction to Trip</h2>
            <p className="text-sm text-slate-500">
              {transaction.merchant?.name} - {formatCurrency(transaction.totalAmount)} on{" "}
              {formatDate(transaction.transactionTime)}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-3" />
              <p className="text-slate-500">Loading nearby trips...</p>
            </div>
          ) : trips.length === 0 ? (
            <div className="text-center py-12">
              <Truck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-700 mb-2">No trips found</h3>
              <p className="text-slate-500">
                No ELD trips found near this transaction time. Make sure your ELD is connected and syncing.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-600 mb-4">
                Select a trip to match this fuel transaction:
              </p>
              {trips.map((trip) => (
                <div
                  key={trip.id}
                  className="border rounded-lg p-4 hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition-colors"
                  onClick={() => onMatch(trip.id)}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            trip.status === "completed" ? "bg-green-500" : "bg-amber-500"
                          }`}
                        />
                        <span className="font-medium text-slate-800">
                          {trip.truckNickname || trip.vehicleName || "Unknown Vehicle"}
                        </span>
                        <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {trip.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                        <span>{formatDate(trip.startTime)}</span>
                        <span>
                          {formatTime(trip.startTime)} - {trip.endTime ? formatTime(trip.endTime) : "ongoing"}
                        </span>
                      </div>
                      {trip.startLocation?.address && (
                        <p className="text-sm text-slate-500 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {trip.startLocation.address}
                          {trip.endLocation?.address && ` → ${trip.endLocation.address}`}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      {trip.metrics?.totalMiles && (
                        <p className="text-sm font-medium text-slate-700">
                          {trip.metrics.totalMiles.toFixed(0)} miles
                        </p>
                      )}
                      {trip.metrics?.calculatedMpg && (
                        <p className="text-xs text-slate-500">
                          {trip.metrics.calculatedMpg.toFixed(1)} MPG
                        </p>
                      )}
                      <ChevronRight className="w-5 h-5 text-slate-400 ml-auto mt-2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t bg-slate-50">
          <button
            onClick={onClose}
            className="w-full py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
