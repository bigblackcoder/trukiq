"use client";

/**
 * Feed Page
 * Story 5.1: Feed Page (Web)
 *
 * Dedicated page for browsing load recommendations:
 * - Filter by recommendation type
 * - Sort by relevance, profit, recency, distance
 * - Quick accept/reject actions
 * - Pull to refresh
 * - Freemium usage limits (3 analyses/month for free users)
 */

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Sparkles,
  Filter,
  RefreshCw,
  TrendingUp,
  Clock,
  Map,
} from "lucide-react";
import { toast } from "sonner";

import { useUsageLimit } from "@/hooks/useUsageLimit";
import { PaywallModal } from "@/components/PaywallModal";
import { UsageBadge } from "@/components/UsageBadge";

import { AppShell } from "@/components/layout";
import { FeedCard, FeedCardSkeleton, FeedEmptyState } from "@/components/AI/FeedCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { WobbleCard } from "@/components/aceternity/wobble-card";

const FILTERS = [
  { value: "all", label: "All Loads" },
  { value: "take", label: "Recommended" },
  { value: "consider", label: "Consider" },
  { value: "pass", label: "Pass" },
];

const SORTS = [
  { value: "relevance", label: "Relevance", icon: Sparkles },
  { value: "profit", label: "Highest Profit", icon: TrendingUp },
  { value: "recent", label: "Most Recent", icon: Clock },
  { value: "distance", label: "Shortest Distance", icon: Map },
];

export default function FeedPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [feedItems, setFeedItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ total: 0, has_more: false });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [showPaywall, setShowPaywall] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    predictionId: null,
    action: null, // 'accept' | 'reject'
  });

  // Freemium usage tracking - now uses subscription context
  const { usageCount, limit, hasReachedLimit, incrementUsage, canAnalyze, isPro } = useUsageLimit();

  // Filter and sort state - read from URL params
  const filter = searchParams.get("filter") || "all";
  const sort = searchParams.get("sort") || "relevance";
  const offset = parseInt(searchParams.get("offset") || "0");

  const fetchFeed = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const params = new URLSearchParams({
        filter,
        sort,
        offset: String(offset),
        limit: "20",
      });

      const response = await fetch(`/api/ai/feed?${params}`);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error?.message || "Failed to load feed");
      }

      setFeedItems(data.data);
      setStats(data.stats);
      setPagination(data.pagination);
    } catch (error) {
      console.error("Feed error:", error);
      toast.error("Failed to load feed");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [filter, sort, offset]);

  // Re-fetch when URL params change (filter, sort, offset)
  useEffect(() => {
    fetchFeed();
  }, [filter, sort, offset, fetchFeed]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchFeed(false);
  };

  const handleFilterChange = (newFilter) => {
    setSearchParams({ filter: newFilter, sort, offset: "0" });
  };

  const handleSortChange = (newSort) => {
    setSearchParams({ filter, sort: newSort, offset: "0" });
  };

  const handleAccept = async (predictionId) => {
    // Check if user can analyze (freemium limit)
    if (!canAnalyze()) {
      setShowPaywall(true);
      return;
    }

    // Optimistic UI update - show loading immediately
    setActionLoading(predictionId);
    
    // Store original state for rollback
    const originalItems = [...feedItems];
    
    // Optimistically remove from feed
    setFeedItems((prev) => prev.filter((item) => item.id !== predictionId));

    try {
      const response = await fetch("/api/ai/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept", prediction_id: predictionId }),
      });

      const data = await response.json();
      if (data.success) {
        // Increment usage count on successful action
        incrementUsage();
        toast.success("Load accepted!", {
          description: "Remember to complete the trip when done to improve AI accuracy.",
          duration: 5000,
        });
      } else {
        // Rollback on error
        setFeedItems(originalItems);
        toast.error("Failed to accept load", {
          description: data.error?.message || "Please try again.",
        });
      }
    } catch (error) {
      // Rollback on error
      setFeedItems(originalItems);
      toast.error("Error accepting load", {
        description: "Network error. Please check your connection and try again.",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (predictionId) => {
    // Show confirmation dialog for reject action
    setConfirmDialog({
      open: true,
      predictionId,
      action: "reject",
    });
  };

  const confirmReject = async () => {
    const { predictionId } = confirmDialog;
    if (!predictionId) return;

    // Optimistic UI update
    setActionLoading(predictionId);
    
    // Store original state for rollback
    const originalItems = [...feedItems];
    
    // Optimistically remove from feed
    setFeedItems((prev) => prev.filter((item) => item.id !== predictionId));

    try {
      const response = await fetch("/api/ai/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", prediction_id: predictionId }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Load passed", {
          description: "This load has been removed from your feed.",
        });
      } else {
        // Rollback on error
        setFeedItems(originalItems);
        toast.error("Failed to pass load", {
          description: data.error?.message || "Please try again.",
        });
      }
    } catch (error) {
      // Rollback on error
      setFeedItems(originalItems);
      toast.error("Error passing load", {
        description: "Network error. Please check your connection and try again.",
      });
    } finally {
      setActionLoading(null);
      setConfirmDialog({ open: false, predictionId: null, action: null });
    }
  };

  const handleViewDetails = (predictionId) => {
    navigate(`/load-analysis?id=${predictionId}`);
  };

  const handlePageChange = (newOffset) => {
    setSearchParams({ filter, sort, offset: String(newOffset) });
  };

  // Get the item being confirmed for dialog context
  const confirmItem = feedItems.find((item) => item.id === confirmDialog.predictionId);

  return (
    <AppShell title="Load Feed">
      {/* Paywall Modal */}
      <PaywallModal
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        usageCount={usageCount}
        limit={typeof limit === "number" ? limit : 3}
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}
        title="Pass on this load?"
        description={
          confirmItem
            ? `Are you sure you want to pass on the load from ${confirmItem.route?.origin || "origin"} to ${confirmItem.route?.destination || "destination"}? This action cannot be undone.`
            : "Are you sure you want to pass on this load? This action cannot be undone."
        }
        confirmLabel="Yes, Pass"
        cancelLabel="Cancel"
        onConfirm={confirmReject}
        destructive={false}
      />

      <div className="p-4 md:p-6 space-y-6">
        {/* Page Header with AI Badge and Usage Counter */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">Load Feed</h1>
            <Badge variant="default" className="bg-primary/10 text-primary hover:bg-primary/20">
              <Sparkles className="w-3 h-3 mr-1" />
              AI Powered
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            {/* Usage Badge */}
            <UsageBadge
              usageCount={usageCount}
              limit={typeof limit === "number" ? limit : 3}
              isPro={isPro}
            />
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

        <div className="max-w-3xl mx-auto space-y-6">
          {/* Stats Summary with WobbleCard */}
          {stats && !isLoading && (
            <WobbleCard containerClassName="w-full">
              <div className="grid grid-cols-3 gap-4 p-2">
                <StatBadge
                  label="Recommended"
                  value={stats.take_count}
                  color="green"
                  active={filter === "take"}
                  onClick={() => handleFilterChange("take")}
                />
                <StatBadge
                  label="Consider"
                  value={stats.consider_count}
                  color="amber"
                  active={filter === "consider"}
                  onClick={() => handleFilterChange("consider")}
                />
                <StatBadge
                  label="Pass"
                  value={stats.pass_count}
                  color="slate"
                  active={filter === "pass"}
                  onClick={() => handleFilterChange("pass")}
                />
              </div>
            </WobbleCard>
          )}

          {/* Filters & Sort Card */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center gap-4">
                {/* Filter */}
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <Select value={filter} onValueChange={handleFilterChange}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue placeholder="Filter" />
                    </SelectTrigger>
                    <SelectContent>
                      {FILTERS.map((f) => (
                        <SelectItem key={f.value} value={f.value}>
                          {f.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Sort */}
                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-sm text-muted-foreground">Sort:</span>
                  <div className="flex gap-1">
                    {SORTS.map((s) => {
                      const Icon = s.icon;
                      return (
                        <Button
                          key={s.value}
                          variant={sort === s.value ? "secondary" : "ghost"}
                          size="icon"
                          onClick={() => handleSortChange(s.value)}
                          title={s.label}
                          className="h-8 w-8"
                        >
                          <Icon className="w-4 h-4" />
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Feed List */}
          <ScrollArea className="h-auto">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <FeedCardSkeleton key={i} />
                ))}
              </div>
            ) : feedItems.length === 0 ? (
              <FeedEmptyState filter={filter} />
            ) : (
              <div className="space-y-4">
                {feedItems.map((item) => (
                  <Card key={item.id} className="overflow-hidden">
                    <FeedCard
                      item={item}
                      onAccept={handleAccept}
                      onReject={handleReject}
                      onViewDetails={handleViewDetails}
                      isUpdating={actionLoading === item.id}
                    />
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Pagination */}
          {pagination.total > 20 && (
            <div className="flex items-center justify-center gap-4">
              <Button
                variant="outline"
                onClick={() => handlePageChange(Math.max(0, offset - 20))}
                disabled={offset === 0}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                {offset + 1} - {Math.min(offset + 20, pagination.total)} of {pagination.total}
              </span>
              <Button
                variant="outline"
                onClick={() => handlePageChange(offset + 20)}
                disabled={!pagination.has_more}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

/**
 * Stat Badge Component - Updated with shadcn styling
 */
function StatBadge({ label, value, color, active, onClick }) {
  const colorVariants = {
    green: active
      ? "bg-green-100 border-green-300 text-green-700 dark:bg-green-900/30 dark:border-green-700 dark:text-green-400"
      : "bg-green-50 border-green-200 text-green-600 dark:bg-green-900/20 dark:border-green-800 dark:text-green-500",
    amber: active
      ? "bg-amber-100 border-amber-300 text-amber-700 dark:bg-amber-900/30 dark:border-amber-700 dark:text-amber-400"
      : "bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-500",
    slate: active
      ? "bg-slate-200 border-slate-400 text-slate-700 dark:bg-slate-700 dark:border-slate-500 dark:text-slate-300"
      : "bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400",
  };

  return (
    <button
      onClick={onClick}
      className={`px-4 py-3 rounded-xl border-2 text-center transition-all duration-200 ${colorVariants[color]} ${
        active ? "ring-2 ring-offset-2 ring-primary" : "hover:scale-105"
      }`}
    >
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs font-medium mt-0.5">{label}</p>
    </button>
  );
}
