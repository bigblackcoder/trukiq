/**
 * useTripCompletion Hook Tests
 * Tests for trip completion hooks
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useCompletedTrips,
  usePendingCompletions,
  useSubmitCompletion,
  useCancelPendingLoad,
  useTripCompletionFlow,
} from "./useTripCompletion";

// Create a wrapper with QueryClient
function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });

  return function Wrapper({ children }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe("useTripCompletion Hooks", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe("useCompletedTrips", () => {
    it("should fetch completed trips", async () => {
      const mockResponse = {
        success: true,
        data: [
          {
            id: "trip-1",
            prediction_id: "pred-1",
            actual_fuel_gallons: 55.5,
            actual_profit: 420,
          },
          {
            id: "trip-2",
            prediction_id: "pred-2",
            actual_fuel_gallons: 48.2,
            actual_profit: 380,
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve(mockResponse),
      });

      const { result } = renderHook(() => useCompletedTrips(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data.data).toHaveLength(2);
      expect(mockFetch).toHaveBeenCalledWith("/api/ai/trips/complete?limit=20&offset=0");
    });

    it("should accept pagination options", async () => {
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });

      renderHook(() => useCompletedTrips({ limit: 5, offset: 10 }), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith("/api/ai/trips/complete?limit=5&offset=10");
      });
    });

    it("should handle fetch error", async () => {
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: false, error: { message: "Server error" } }),
      });

      const { result } = renderHook(() => useCompletedTrips(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error.message).toBe("Server error");
    });
  });

  describe("usePendingCompletions", () => {
    it("should fetch pending completions", async () => {
      const mockResponse = {
        success: true,
        data: [
          {
            id: "pred-1",
            user_decision: "ACCEPTED",
            origin_address: "LA",
            destination_address: "PHX",
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve(mockResponse),
      });

      const { result } = renderHook(() => usePendingCompletions(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data.data).toHaveLength(1);
      expect(mockFetch).toHaveBeenCalledWith("/api/ai/predictions?user_decision=ACCEPTED&pending_only=true");
    });
  });

  describe("useSubmitCompletion", () => {
    it("should submit trip completion", async () => {
      const completionData = {
        prediction_id: "pred-123",
        actual_fuel_gallons: 52.3,
        actual_fuel_cost: 209.2,
        actual_time_hours: 5.5,
        notes: "Smooth trip",
      };

      const mockResponse = {
        success: true,
        data: {
          id: "trip-new",
          ...completionData,
        },
        learning: {
          retrained: true,
          new_efficiency_factor: 1.02,
        },
      };

      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve(mockResponse),
      });

      const { result } = renderHook(() => useSubmitCompletion(), {
        wrapper: createWrapper(),
      });

      let response;
      await act(async () => {
        response = await result.current.mutateAsync(completionData);
      });

      expect(response).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith("/api/ai/trips/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(completionData),
      });
    });

    it("should handle completion error", async () => {
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: false, error: { message: "Invalid data" } }),
      });

      const { result } = renderHook(() => useSubmitCompletion(), {
        wrapper: createWrapper(),
      });

      await expect(
        act(async () => {
          await result.current.mutateAsync({ invalid: "data" });
        })
      ).rejects.toThrow("Invalid data");
    });
  });

  describe("useCancelPendingLoad", () => {
    it("should cancel pending load", async () => {
      const mockResponse = {
        success: true,
        data: {
          id: "pred-123",
          user_decision: "CANCELLED",
        },
      };

      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve(mockResponse),
      });

      const { result } = renderHook(() => useCancelPendingLoad(), {
        wrapper: createWrapper(),
      });

      let response;
      await act(async () => {
        response = await result.current.mutateAsync("pred-123");
      });

      expect(response).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith("/api/ai/predictions/pred-123", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_decision: "CANCELLED" }),
      });
    });
  });

  describe("useTripCompletionFlow", () => {
    it("should provide combined data and actions", async () => {
      // Mock completed trips
      mockFetch.mockResolvedValueOnce({
        json: () =>
          Promise.resolve({
            success: true,
            data: [{ id: "trip-1", actual_profit: 400 }],
          }),
      });

      // Mock pending completions
      mockFetch.mockResolvedValueOnce({
        json: () =>
          Promise.resolve({
            success: true,
            data: [{ id: "pred-1", origin_address: "LA" }],
          }),
      });

      const { result } = renderHook(() => useTripCompletionFlow(), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoadingTrips).toBe(true);
      expect(result.current.isLoadingPending).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoadingTrips).toBe(false);
        expect(result.current.isLoadingPending).toBe(false);
      });

      expect(result.current.completedTrips).toHaveLength(1);
      expect(result.current.pendingLoads).toHaveLength(1);
    });

    it("should provide completeTrip action", async () => {
      // Initial queries
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });

      const { result } = renderHook(() => useTripCompletionFlow(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoadingTrips).toBe(false);
      });

      // Mock all subsequent calls (completion + invalidation refetches)
      mockFetch.mockResolvedValue({
        json: () =>
          Promise.resolve({
            success: true,
            data: { id: "trip-new" },
            learning: { retrained: true },
          }),
      });

      const completionData = {
        prediction_id: "pred-123",
        actual_fuel_gallons: 50,
      };

      await act(async () => {
        await result.current.completeTrip(completionData);
      });

      // Check that a POST call was made with correct data
      const postCalls = mockFetch.mock.calls.filter(
        (call) => call[1]?.method === "POST"
      );
      expect(postCalls.length).toBeGreaterThan(0);
      expect(postCalls[0][0]).toBe("/api/ai/trips/complete");
      expect(JSON.parse(postCalls[0][1].body)).toEqual(completionData);
    });

    it("should provide cancelPendingLoad action", async () => {
      // Initial queries
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });

      const { result } = renderHook(() => useTripCompletionFlow(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoadingTrips).toBe(false);
      });

      // Mock all subsequent calls (cancel + invalidation refetches)
      mockFetch.mockResolvedValue({
        json: () =>
          Promise.resolve({
            success: true,
            data: { id: "pred-123", user_decision: "CANCELLED" },
          }),
      });

      await act(async () => {
        await result.current.cancelPendingLoad("pred-123");
      });

      // Check that a PATCH call was made with correct data
      const patchCalls = mockFetch.mock.calls.filter(
        (call) => call[1]?.method === "PATCH"
      );
      expect(patchCalls.length).toBeGreaterThan(0);
      expect(patchCalls[0][0]).toBe("/api/ai/predictions/pred-123");
      expect(JSON.parse(patchCalls[0][1].body)).toEqual({ user_decision: "CANCELLED" });
    });

    it("should track submitting state", async () => {
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });

      const { result } = renderHook(() => useTripCompletionFlow(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoadingTrips).toBe(false);
      });

      expect(result.current.isSubmitting).toBe(false);
      expect(result.current.isCancelling).toBe(false);
    });

    it("should expose completion result", async () => {
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });

      const { result } = renderHook(() => useTripCompletionFlow(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoadingTrips).toBe(false);
      });

      // Initially undefined
      expect(result.current.completionResult).toBeUndefined();
    });

    it("should return empty arrays when no data", async () => {
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true }),
      });
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true }),
      });

      const { result } = renderHook(() => useTripCompletionFlow(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoadingTrips).toBe(false);
      });

      expect(result.current.completedTrips).toEqual([]);
      expect(result.current.pendingLoads).toEqual([]);
    });

    it("should expose error states", async () => {
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });

      const { result } = renderHook(() => useTripCompletionFlow(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoadingTrips).toBe(false);
      });

      expect(result.current.tripsError).toBeNull();
      expect(result.current.pendingError).toBeNull();
    });
  });
});
