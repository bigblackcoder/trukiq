/**
 * useTripCompletion Hook
 * Epic 3: Trip Completion & Learning Loop
 *
 * React hooks for managing trip completion state using TanStack Query.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const TRIP_KEYS = {
  all: ["trips"],
  completions: () => [...TRIP_KEYS.all, "completions"],
  completion: (id) => [...TRIP_KEYS.completions(), id],
  pending: () => [...TRIP_KEYS.all, "pending"],
};

/**
 * Fetch list of completed trips
 */
export function useCompletedTrips(options = {}) {
  const { limit = 20, offset = 0 } = options;

  return useQuery({
    queryKey: TRIP_KEYS.completions(),
    queryFn: async () => {
      const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
      const res = await fetch(`/api/ai/trips/complete?${params}`);
      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error?.message || "Failed to fetch completed trips");
      }

      return json;
    },
    staleTime: 30 * 1000, // 30 seconds
  });
}

/**
 * Fetch pending completions (accepted loads without completion)
 */
export function usePendingCompletions() {
  return useQuery({
    queryKey: TRIP_KEYS.pending(),
    queryFn: async () => {
      // Query predictions where user_decision = 'ACCEPTED' but no completion
      const res = await fetch("/api/ai/predictions?user_decision=ACCEPTED&pending_only=true");
      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error?.message || "Failed to fetch pending completions");
      }

      return json;
    },
    staleTime: 60 * 1000, // 1 minute
  });
}

/**
 * Submit trip completion
 */
export function useSubmitCompletion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      const res = await fetch("/api/ai/trips/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error?.message || "Failed to complete trip");
      }

      return json;
    },
    onSuccess: () => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.completions() });
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.pending() });
      queryClient.invalidateQueries({ queryKey: ["predictions"] });
    },
  });
}

/**
 * Cancel a pending load (mark as didn't take)
 */
export function useCancelPendingLoad() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (predictionId) => {
      const res = await fetch(`/api/ai/predictions/${predictionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_decision: "CANCELLED" }),
      });

      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error?.message || "Failed to cancel load");
      }

      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.pending() });
      queryClient.invalidateQueries({ queryKey: ["predictions"] });
    },
  });
}

/**
 * Combined hook for trip completion page
 */
export function useTripCompletionFlow(predictionId) {
  const completedTrips = useCompletedTrips();
  const pendingLoads = usePendingCompletions();
  const submitCompletion = useSubmitCompletion();
  const cancelLoad = useCancelPendingLoad();

  const handleComplete = async (completionData) => {
    return submitCompletion.mutateAsync(completionData);
  };

  const handleCancel = async (loadId) => {
    return cancelLoad.mutateAsync(loadId);
  };

  return {
    // Data
    completedTrips: completedTrips.data?.data || [],
    pendingLoads: pendingLoads.data?.data || [],

    // Loading states
    isLoadingTrips: completedTrips.isLoading,
    isLoadingPending: pendingLoads.isLoading,
    isSubmitting: submitCompletion.isPending,
    isCancelling: cancelLoad.isPending,

    // Errors
    tripsError: completedTrips.error,
    pendingError: pendingLoads.error,

    // Actions
    completeTrip: handleComplete,
    cancelPendingLoad: handleCancel,

    // Mutation results
    completionResult: submitCompletion.data,
  };
}

export default useTripCompletionFlow;
