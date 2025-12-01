/**
 * usePrediction Hook Tests
 * Tests for prediction hooks
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  usePrediction,
  usePredictions,
  useCreatePrediction,
  useUpdatePrediction,
  useLoadAnalysis,
} from "./usePrediction";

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

describe("usePrediction", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe("usePrediction (single)", () => {
    it("should return null when no predictionId provided", async () => {
      const { result } = renderHook(() => usePrediction(null), {
        wrapper: createWrapper(),
      });

      // Should not be loading since enabled=false
      expect(result.current.isLoading).toBe(false);
      expect(result.current.data).toBeUndefined();
    });

    it("should fetch prediction when predictionId provided", async () => {
      const mockPrediction = {
        success: true,
        data: {
          id: "pred-123",
          origin: "Los Angeles, CA",
          destination: "Phoenix, AZ",
          predicted_profit: 450,
        },
      };

      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve(mockPrediction),
      });

      const { result } = renderHook(() => usePrediction("pred-123"), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockPrediction);
      expect(mockFetch).toHaveBeenCalledWith("/api/ai/predictions/pred-123");
    });

    it("should handle fetch error", async () => {
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: false, error: { message: "Not found" } }),
      });

      const { result } = renderHook(() => usePrediction("pred-invalid"), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error.message).toBe("Not found");
    });
  });

  describe("usePredictions (list)", () => {
    it("should fetch predictions list", async () => {
      const mockResponse = {
        success: true,
        data: [
          { id: "pred-1", origin: "LA", destination: "PHX" },
          { id: "pred-2", origin: "SF", destination: "SEA" },
        ],
        pagination: { total: 2, limit: 20, offset: 0 },
      };

      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve(mockResponse),
      });

      const { result } = renderHook(() => usePredictions(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data.data).toHaveLength(2);
      expect(mockFetch).toHaveBeenCalledWith("/api/ai/predictions?limit=20&offset=0");
    });

    it("should accept pagination options", async () => {
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });

      renderHook(() => usePredictions({ limit: 10, offset: 20 }), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith("/api/ai/predictions?limit=10&offset=20");
      });
    });
  });

  describe("useCreatePrediction", () => {
    it("should create prediction", async () => {
      const newPrediction = {
        origin_address: "Los Angeles, CA",
        destination_address: "Phoenix, AZ",
        rate_offered: 1000,
      };

      const mockResponse = {
        success: true,
        data: {
          id: "pred-new",
          ...newPrediction,
          predicted_profit: 450,
        },
      };

      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve(mockResponse),
      });

      const { result } = renderHook(() => useCreatePrediction(), {
        wrapper: createWrapper(),
      });

      let response;
      await act(async () => {
        response = await result.current.mutateAsync(newPrediction);
      });

      expect(response).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith("/api/ai/predictions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPrediction),
      });
    });

    it("should handle creation error", async () => {
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: false, error: { message: "Invalid data" } }),
      });

      const { result } = renderHook(() => useCreatePrediction(), {
        wrapper: createWrapper(),
      });

      await expect(
        act(async () => {
          await result.current.mutateAsync({ invalid: "data" });
        })
      ).rejects.toThrow("Invalid data");
    });
  });

  describe("useUpdatePrediction", () => {
    it("should update prediction", async () => {
      const mockResponse = {
        success: true,
        data: {
          id: "pred-123",
          user_decision: "ACCEPTED",
        },
      };

      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve(mockResponse),
      });

      const { result } = renderHook(() => useUpdatePrediction(), {
        wrapper: createWrapper(),
      });

      let response;
      await act(async () => {
        response = await result.current.mutateAsync({ id: "pred-123", user_decision: "ACCEPTED" });
      });

      expect(response).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith("/api/ai/predictions/pred-123", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_decision: "ACCEPTED" }),
      });
    });
  });

  describe("useLoadAnalysis", () => {
    it("should provide combined loading state", async () => {
      const mockPrediction = {
        success: true,
        data: {
          id: "pred-123",
          origin: "Los Angeles, CA",
          predicted_profit: 450,
        },
      };

      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve(mockPrediction),
      });

      const { result } = renderHook(() => useLoadAnalysis("pred-123"), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.prediction).toEqual(mockPrediction);
    });

    it("should provide acceptLoad action", async () => {
      // First fetch for prediction
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: { id: "pred-123" } }),
      });

      const { result } = renderHook(() => useLoadAnalysis("pred-123"), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Mock all subsequent calls (update + invalidation refetches)
      mockFetch.mockResolvedValue({
        json: () => Promise.resolve({ success: true, data: { id: "pred-123", user_decision: "ACCEPTED" } }),
      });

      await act(async () => {
        await result.current.acceptLoad();
      });

      // Check that a PATCH call was made with correct data
      const patchCalls = mockFetch.mock.calls.filter(
        (call) => call[1]?.method === "PATCH"
      );
      expect(patchCalls.length).toBeGreaterThan(0);
      expect(patchCalls[0][0]).toBe("/api/ai/predictions/pred-123");
      expect(JSON.parse(patchCalls[0][1].body)).toEqual({ user_decision: "ACCEPTED" });
    });

    it("should provide rejectLoad action", async () => {
      // First fetch for prediction
      mockFetch.mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: { id: "pred-123" } }),
      });

      const { result } = renderHook(() => useLoadAnalysis("pred-123"), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Mock all subsequent calls (update + invalidation refetches)
      mockFetch.mockResolvedValue({
        json: () => Promise.resolve({ success: true, data: { id: "pred-123", user_decision: "REJECTED" } }),
      });

      await act(async () => {
        await result.current.rejectLoad();
      });

      // Check that a PATCH call was made with correct data
      const patchCalls = mockFetch.mock.calls.filter(
        (call) => call[1]?.method === "PATCH"
      );
      expect(patchCalls.length).toBeGreaterThan(0);
      expect(patchCalls[0][0]).toBe("/api/ai/predictions/pred-123");
      expect(JSON.parse(patchCalls[0][1].body)).toEqual({ user_decision: "REJECTED" });
    });

    it("should not call API when no predictionId for accept/reject", async () => {
      const { result } = renderHook(() => useLoadAnalysis(null), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        await result.current.acceptLoad();
        await result.current.rejectLoad();
      });

      // Only should not have made any PATCH calls
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should expose createPrediction function", async () => {
      const { result } = renderHook(() => useLoadAnalysis(null), {
        wrapper: createWrapper(),
      });

      expect(result.current.createPrediction).toBeDefined();
      expect(typeof result.current.createPrediction).toBe("function");
    });

    it("should track creating state", async () => {
      const { result } = renderHook(() => useLoadAnalysis(null), {
        wrapper: createWrapper(),
      });

      expect(result.current.isCreating).toBe(false);
    });

    it("should track updating state", async () => {
      const { result } = renderHook(() => useLoadAnalysis(null), {
        wrapper: createWrapper(),
      });

      expect(result.current.isUpdating).toBe(false);
    });
  });
});
