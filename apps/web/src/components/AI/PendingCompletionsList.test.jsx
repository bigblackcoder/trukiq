/**
 * PendingCompletionsList Tests
 * Tests for pending completions list component
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  PendingCompletionsList,
  PendingBadge,
  PendingCompletionsCompact,
} from "./PendingCompletionsList";

// Mock pending loads data
const mockPendingLoads = [
  {
    id: "load-1",
    origin_address: "Los Angeles, CA",
    destination_address: "Phoenix, AZ",
    route_miles: 372,
    rate_offered: 1076,
    predicted_profit: 450,
    decision_at: new Date().toISOString(), // Today
  },
  {
    id: "load-2",
    origin_address: "Denver, CO",
    destination_address: "Salt Lake City, UT",
    route_miles: 525,
    rate_offered: 1450,
    predicted_profit: 620,
    decision_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
  },
  {
    id: "load-3",
    origin_address: "Seattle, WA",
    destination_address: "Portland, OR",
    route_miles: 175,
    rate_offered: 525,
    predicted_profit: -50,
    decision_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago (overdue)
  },
];

describe("PendingCompletionsList", () => {
  let mockOnComplete;
  let mockOnCancel;

  beforeEach(() => {
    mockOnComplete = vi.fn();
    mockOnCancel = vi.fn();
  });

  describe("Empty State", () => {
    it("should return null when pendingLoads is empty", () => {
      const { container } = render(
        <PendingCompletionsList
          pendingLoads={[]}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );
      expect(container.firstChild).toBeNull();
    });

    it("should return null when pendingLoads is undefined", () => {
      const { container } = render(
        <PendingCompletionsList
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );
      expect(container.firstChild).toBeNull();
    });
  });

  describe("Loading State", () => {
    it("should show skeleton when loading", () => {
      const { container } = render(
        <PendingCompletionsList
          isLoading={true}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );
      expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
    });

    it("should show placeholder elements when loading", () => {
      const { container } = render(
        <PendingCompletionsList
          isLoading={true}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );
      expect(container.querySelectorAll(".bg-slate-200, .bg-slate-100").length).toBeGreaterThan(0);
    });
  });

  describe("Header", () => {
    it("should display Pending Completions header", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );
      expect(screen.getByText("Pending Completions")).toBeInTheDocument();
    });

    it("should show correct count for single load", () => {
      render(
        <PendingCompletionsList
          pendingLoads={[mockPendingLoads[0]]}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );
      expect(screen.getByText("1 load awaiting results")).toBeInTheDocument();
    });

    it("should show correct count for multiple loads", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );
      expect(screen.getByText("3 loads awaiting results")).toBeInTheDocument();
    });

    it("should have amber background", () => {
      const { container } = render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );
      expect(container.querySelector(".bg-amber-50")).toBeInTheDocument();
    });
  });

  describe("Load Items", () => {
    it("should render all pending loads", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );
      expect(screen.getByText("Los Angeles")).toBeInTheDocument();
      expect(screen.getByText("Phoenix")).toBeInTheDocument();
      expect(screen.getByText("Denver")).toBeInTheDocument();
    });

    it("should show days since indicator", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );
      expect(screen.getByText("Today")).toBeInTheDocument();
      expect(screen.getByText("5d ago")).toBeInTheDocument();
      expect(screen.getByText("10d ago")).toBeInTheDocument();
    });
  });

  describe("Expand/Collapse", () => {
    it("should expand item when clicked", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      // Find and click the first item
      const firstItem = screen.getByText("Los Angeles").closest("button");
      fireEvent.click(firstItem);

      // Should show expanded details
      expect(screen.getByText("Distance")).toBeInTheDocument();
      expect(screen.getByText("Rate")).toBeInTheDocument();
      expect(screen.getByText("Predicted Profit")).toBeInTheDocument();
    });

    it("should show load details when expanded", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      const firstItem = screen.getByText("Los Angeles").closest("button");
      fireEvent.click(firstItem);

      expect(screen.getByText(/372/)).toBeInTheDocument();
      expect(screen.getByText(/1,076/)).toBeInTheDocument();
      // Profit is rendered as "+$450"
      expect(screen.getByText(/\+\$450/)).toBeInTheDocument();
    });

    it("should collapse item when clicked again", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      const firstItem = screen.getByText("Los Angeles").closest("button");

      // Expand
      fireEvent.click(firstItem);
      expect(screen.getByText("Distance")).toBeInTheDocument();

      // Collapse
      fireEvent.click(firstItem);
      expect(screen.queryByText("Distance")).not.toBeInTheDocument();
    });

    it("should only expand one item at a time", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      // Expand first item
      const firstItem = screen.getByText("Los Angeles").closest("button");
      fireEvent.click(firstItem);
      expect(screen.getByText("372 mi")).toBeInTheDocument();

      // Expand second item - should collapse first
      const secondItem = screen.getByText("Denver").closest("button");
      fireEvent.click(secondItem);
      expect(screen.getByText("525 mi")).toBeInTheDocument();
      expect(screen.queryByText("372 mi")).not.toBeInTheDocument();
    });
  });

  describe("Action Buttons", () => {
    it("should show Complete Trip button when expanded", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      const firstItem = screen.getByText("Los Angeles").closest("button");
      fireEvent.click(firstItem);

      expect(screen.getByText("Complete Trip")).toBeInTheDocument();
    });

    it("should show Didn't Take button when expanded", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      const firstItem = screen.getByText("Los Angeles").closest("button");
      fireEvent.click(firstItem);

      expect(screen.getByText("Didn't Take")).toBeInTheDocument();
    });

    it("should call onComplete with load when Complete Trip clicked", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      const firstItem = screen.getByText("Los Angeles").closest("button");
      fireEvent.click(firstItem);

      const completeButton = screen.getByText("Complete Trip");
      fireEvent.click(completeButton);

      expect(mockOnComplete).toHaveBeenCalledWith(mockPendingLoads[0]);
    });

    it("should call onCancel with load id when Didn't Take clicked", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      const firstItem = screen.getByText("Los Angeles").closest("button");
      fireEvent.click(firstItem);

      const cancelButton = screen.getByText("Didn't Take");
      fireEvent.click(cancelButton);

      expect(mockOnCancel).toHaveBeenCalledWith("load-1");
    });
  });

  describe("Overdue Warning", () => {
    it("should show overdue warning for loads older than 7 days", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      // Expand the overdue item
      const overdueItem = screen.getByText("Seattle").closest("button");
      fireEvent.click(overdueItem);

      expect(screen.getByText(/This load is 10 days old/)).toBeInTheDocument();
    });

    it("should have red status indicator for overdue loads", () => {
      const { container } = render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      expect(container.querySelector(".bg-red-500")).toBeInTheDocument();
    });

    it("should have amber status indicator for warning loads (3-7 days)", () => {
      const { container } = render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      expect(container.querySelector(".bg-amber-500")).toBeInTheDocument();
    });

    it("should have green status indicator for recent loads", () => {
      const { container } = render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      expect(container.querySelector(".bg-green-500")).toBeInTheDocument();
    });
  });

  describe("Negative Profit Display", () => {
    it("should show negative profit in red", () => {
      render(
        <PendingCompletionsList
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      // Expand the item with negative profit
      const negativeItem = screen.getByText("Seattle").closest("button");
      fireEvent.click(negativeItem);

      const profitElement = screen.getByText(/-50/);
      expect(profitElement).toHaveClass("text-red-600");
    });
  });
});

describe("PendingBadge", () => {
  describe("Zero/Null Count", () => {
    it("should return null when count is 0", () => {
      const { container } = render(<PendingBadge count={0} />);
      expect(container.firstChild).toBeNull();
    });

    it("should return null when count is undefined", () => {
      const { container } = render(<PendingBadge />);
      expect(container.firstChild).toBeNull();
    });

    it("should return null when count is null", () => {
      const { container } = render(<PendingBadge count={null} />);
      expect(container.firstChild).toBeNull();
    });
  });

  describe("Count Display", () => {
    it("should display count", () => {
      render(<PendingBadge count={3} />);
      expect(screen.getByText("3")).toBeInTheDocument();
    });

    it("should show 99+ for counts over 99", () => {
      render(<PendingBadge count={150} />);
      expect(screen.getByText("99+")).toBeInTheDocument();
    });
  });

  describe("Styling", () => {
    it("should have amber background for count <= 5", () => {
      const { container } = render(<PendingBadge count={3} />);
      expect(container.querySelector(".bg-amber-500")).toBeInTheDocument();
    });

    it("should have red background for count > 5", () => {
      const { container } = render(<PendingBadge count={7} />);
      expect(container.querySelector(".bg-red-500")).toBeInTheDocument();
    });

    it("should be rounded-full", () => {
      const { container } = render(<PendingBadge count={3} />);
      expect(container.querySelector(".rounded-full")).toBeInTheDocument();
    });

    it("should have white text", () => {
      const { container } = render(<PendingBadge count={3} />);
      expect(container.querySelector(".text-white")).toBeInTheDocument();
    });
  });
});

describe("PendingCompletionsCompact", () => {
  let mockOnComplete;

  beforeEach(() => {
    mockOnComplete = vi.fn();
  });

  describe("Empty State", () => {
    it("should return null when pendingLoads is empty", () => {
      const { container } = render(
        <PendingCompletionsCompact pendingLoads={[]} onComplete={mockOnComplete} />
      );
      expect(container.firstChild).toBeNull();
    });

    it("should return null when pendingLoads is undefined", () => {
      const { container } = render(
        <PendingCompletionsCompact onComplete={mockOnComplete} />
      );
      expect(container.firstChild).toBeNull();
    });
  });

  describe("Header", () => {
    it("should show Pending label", () => {
      render(
        <PendingCompletionsCompact
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
        />
      );
      expect(screen.getByText("Pending")).toBeInTheDocument();
    });

    it("should show badge with count", () => {
      render(
        <PendingCompletionsCompact
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
        />
      );
      expect(screen.getByText("3")).toBeInTheDocument();
    });
  });

  describe("Load Items", () => {
    it("should show first 3 loads max", () => {
      const manyLoads = [
        ...mockPendingLoads,
        {
          id: "load-4",
          origin_address: "Chicago, IL",
          destination_address: "Detroit, MI",
          decision_at: new Date().toISOString(),
        },
      ];

      render(
        <PendingCompletionsCompact
          pendingLoads={manyLoads}
          onComplete={mockOnComplete}
        />
      );

      expect(screen.getByText("+1 more")).toBeInTheDocument();
    });

    it("should display route summary", () => {
      render(
        <PendingCompletionsCompact
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
        />
      );
      expect(screen.getByText(/Los Angeles → Phoenix/)).toBeInTheDocument();
    });

    it("should call onComplete when load is clicked", () => {
      render(
        <PendingCompletionsCompact
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
        />
      );

      const loadButton = screen.getByText(/Los Angeles → Phoenix/).closest("button");
      fireEvent.click(loadButton);

      expect(mockOnComplete).toHaveBeenCalledWith(mockPendingLoads[0]);
    });
  });

  describe("More Items Indicator", () => {
    it("should not show more indicator when 3 or fewer items", () => {
      render(
        <PendingCompletionsCompact
          pendingLoads={mockPendingLoads}
          onComplete={mockOnComplete}
        />
      );
      expect(screen.queryByText(/more/)).not.toBeInTheDocument();
    });

    it("should show correct count of additional items", () => {
      const manyLoads = [
        ...mockPendingLoads,
        { id: "load-4", origin_address: "A", destination_address: "B", decision_at: new Date().toISOString() },
        { id: "load-5", origin_address: "C", destination_address: "D", decision_at: new Date().toISOString() },
      ];

      render(
        <PendingCompletionsCompact
          pendingLoads={manyLoads}
          onComplete={mockOnComplete}
        />
      );

      expect(screen.getByText("+2 more")).toBeInTheDocument();
    });
  });
});
