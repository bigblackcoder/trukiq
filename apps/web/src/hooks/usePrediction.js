/**
 * usePrediction Hook
 * Story 2.7: usePrediction Hook
 *
 * React hooks for managing prediction state using TanStack Query.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const PREDICTION_KEYS = {
  all: ["predictions"],
  lists: () => [...PREDICTION_KEYS.all, "list"],
  list: (filters) => [...PREDICTION_KEYS.lists(), filters],
  details: () => [...PREDICTION_KEYS.all, "detail"],
  detail: (id) => [...PREDICTION_KEYS.details(), id],
};

/**
 * Fetch a single prediction by ID
 */
export function usePrediction(predictionId) {
  return useQuery({
    queryKey: PREDICTION_KEYS.detail(predictionId),
    queryFn: async () => {
      if (!predictionId) return null;

      const res = await fetch(`/api/ai/predictions/${predictionId}`);
      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error?.message || "Failed to fetch prediction");
      }

      return json;
    },
    enabled: !!predictionId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Fetch list of predictions with pagination
 */
export function usePredictions(options = {}) {
  const { limit = 20, offset = 0 } = options;

  return useQuery({
    queryKey: PREDICTION_KEYS.list({ limit, offset }),
    queryFn: async () => {
      const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
      const res = await fetch(`/api/ai/predictions?${params}`);
      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error?.message || "Failed to fetch predictions");
      }

      return json;
    },
    staleTime: 30 * 1000, // 30 seconds
  });
}

/**
 * Create a new prediction
 */
export function useCreatePrediction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      const res = await fetch("/api/ai/predictions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error?.message || "Failed to create prediction");
      }

      return json;
    },
    onSuccess: (data) => {
      // Invalidate predictions list
      queryClient.invalidateQueries({ queryKey: PREDICTION_KEYS.lists() });

      // Pre-populate the detail cache
      if (data.data?.id) {
        queryClient.setQueryData(PREDICTION_KEYS.detail(data.data.id), data);
      }
    },
  });
}

/**
 * Update prediction (e.g., user decision)
 */
export function useUpdatePrediction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...data }) => {
      const res = await fetch(`/api/ai/predictions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error?.message || "Failed to update prediction");
      }

      return json;
    },
    onSuccess: (data, variables) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: PREDICTION_KEYS.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: PREDICTION_KEYS.lists() });
    },
  });
}

/**
 * Combined hook for load analysis page
 */
export function useLoadAnalysis(predictionId) {
  const prediction = usePrediction(predictionId);
  const createPrediction = useCreatePrediction();
  const updatePrediction = useUpdatePrediction();

  const acceptLoad = async () => {
    if (!predictionId) return;
    return updatePrediction.mutateAsync({ id: predictionId, user_decision: "ACCEPTED" });
  };

  const rejectLoad = async () => {
    if (!predictionId) return;
    return updatePrediction.mutateAsync({ id: predictionId, user_decision: "REJECTED" });
  };

  return {
    // Query state
    prediction: prediction.data,
    isLoading: prediction.isLoading,
    isError: prediction.isError,
    error: prediction.error,

    // Mutations
    createPrediction: createPrediction.mutateAsync,
    isCreating: createPrediction.isPending,
    createError: createPrediction.error,

    // Actions
    acceptLoad,
    rejectLoad,
    isUpdating: updatePrediction.isPending,
  };
}

export default usePrediction;
