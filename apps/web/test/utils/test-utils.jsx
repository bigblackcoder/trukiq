/**
 * Test Utilities
 * Custom render function with providers and testing helpers
 */

import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";

/**
 * Create a fresh QueryClient for each test
 */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
        staleTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

/**
 * Mock Session Provider for auth testing
 */
export function MockSessionProvider({ children, session = null }) {
  const mockSession = session || {
    user: {
      id: "test-user-123",
      email: "test@example.com",
      name: "Test User",
    },
    expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };

  return (
    <div data-testid="session-provider" data-session={JSON.stringify(mockSession)}>
      {children}
    </div>
  );
}

/**
 * All Providers wrapper for component testing
 */
export function AllProviders({ children, session = null }) {
  const queryClient = createTestQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <MockSessionProvider session={session}>
        {children}
      </MockSessionProvider>
    </QueryClientProvider>
  );
}

/**
 * Custom render with all providers
 */
export function renderWithProviders(ui, options = {}) {
  const { session, ...renderOptions } = options;

  return render(ui, {
    wrapper: ({ children }) => (
      <AllProviders session={session}>{children}</AllProviders>
    ),
    ...renderOptions,
  });
}

/**
 * Mock fetch helper
 */
export function mockFetch(responses = {}) {
  const mockFn = vi.fn((url, options) => {
    const path = typeof url === "string" ? url : url.pathname;

    // Find matching response
    for (const [pattern, response] of Object.entries(responses)) {
      if (path.includes(pattern)) {
        return Promise.resolve({
          ok: response.ok !== false,
          status: response.status || 200,
          json: () => Promise.resolve(response.data || response),
          text: () => Promise.resolve(JSON.stringify(response.data || response)),
        });
      }
    }

    // Default 404 response
    return Promise.resolve({
      ok: false,
      status: 404,
      json: () => Promise.resolve({ error: "Not found" }),
      text: () => Promise.resolve("Not found"),
    });
  });

  global.fetch = mockFn;
  return mockFn;
}

/**
 * Reset all mocks helper
 */
export function resetMocks() {
  vi.clearAllMocks();
  vi.resetAllMocks();
}

/**
 * Wait for async operations
 */
export async function waitForAsync(ms = 0) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

// Re-export everything from testing-library
export * from "@testing-library/react";

// Export custom render as the default render
export { renderWithProviders as render };
