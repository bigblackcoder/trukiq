/**
 * useUsageLimit Hook
 * Tracks and manages freemium usage limits for AI analyses
 * Free tier: 3 analyses per month
 * 
 * Now uses subscription context instead of hardcoded plan parameter
 */

import { useState, useEffect, useCallback } from "react";
import { useSubscription } from "@/contexts/SubscriptionContext";

const STORAGE_KEY = "trukiq_usage";
const FREE_TIER_LIMIT = 3;

// Get the current month key (e.g., "2025-11")
const getCurrentMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

// Get stored usage data
const getStoredUsage = () => {
  if (typeof window === "undefined") return { month: getCurrentMonthKey(), count: 0 };

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return { month: getCurrentMonthKey(), count: 0 };

    const data = JSON.parse(stored);
    const currentMonth = getCurrentMonthKey();

    // Reset if it's a new month
    if (data.month !== currentMonth) {
      return { month: currentMonth, count: 0 };
    }

    return data;
  } catch {
    return { month: getCurrentMonthKey(), count: 0 };
  }
};

// Save usage data
const saveUsage = (data) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

export function useUsageLimit() {
  const { plan: userPlan, isLoading: planLoading } = useSubscription();
  const [usage, setUsage] = useState({ month: getCurrentMonthKey(), count: 0 });
  const [isLoaded, setIsLoaded] = useState(false);

  // Load usage on mount
  useEffect(() => {
    const stored = getStoredUsage();
    setUsage(stored);
    setIsLoaded(true);
  }, []);

  // Check if user has reached their limit
  const isPro = userPlan === "pro" || userPlan === "fleet";
  const limit = isPro ? Infinity : FREE_TIER_LIMIT;
  const remaining = Math.max(0, limit - usage.count);
  const hasReachedLimit = !isPro && usage.count >= FREE_TIER_LIMIT;

  // Increment usage count
  const incrementUsage = useCallback(() => {
    if (isPro) return true; // Pro users have unlimited

    const currentMonth = getCurrentMonthKey();
    const newUsage = {
      month: currentMonth,
      count: usage.month === currentMonth ? usage.count + 1 : 1,
    };

    setUsage(newUsage);
    saveUsage(newUsage);

    return newUsage.count <= FREE_TIER_LIMIT;
  }, [usage, isPro]);

  // Check if user can perform an analysis
  const canAnalyze = useCallback(() => {
    if (isPro) return true;
    return usage.count < FREE_TIER_LIMIT;
  }, [usage.count, isPro]);

  // Reset usage (for testing or admin purposes)
  const resetUsage = useCallback(() => {
    const newUsage = { month: getCurrentMonthKey(), count: 0 };
    setUsage(newUsage);
    saveUsage(newUsage);
  }, []);

  return {
    // Usage stats
    usageCount: usage.count,
    limit: isPro ? "Unlimited" : FREE_TIER_LIMIT,
    remaining: isPro ? "Unlimited" : remaining,
    hasReachedLimit,
    isLoaded: isLoaded && !planLoading, // Wait for both usage and plan to load

    // User plan
    isPro,
    userPlan,

    // Actions
    incrementUsage,
    canAnalyze,
    resetUsage,
  };
}

export default useUsageLimit;
