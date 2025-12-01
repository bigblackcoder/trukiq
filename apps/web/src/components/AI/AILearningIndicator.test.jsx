/**
 * AILearningIndicator Tests
 * Tests for AI learning indicator component
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { AILearningIndicator, AILearningBadge } from "./AILearningIndicator";

describe("AILearningIndicator", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Default State", () => {
    it("should render nothing when not learning and no result", () => {
      const { container } = render(<AILearningIndicator />);
      expect(container.firstChild).toBeNull();
    });

    it("should render nothing when isLearning is false and no result", () => {
      const { container } = render(
        <AILearningIndicator isLearning={false} result={null} />
      );
      expect(container.firstChild).toBeNull();
    });
  });

  describe("Learning State", () => {
    it("should render learning indicator when isLearning is true", () => {
      render(<AILearningIndicator isLearning={true} />);
      expect(screen.getByText("AI is learning from your trip...")).toBeInTheDocument();
    });

    it("should show updating message", () => {
      render(<AILearningIndicator isLearning={true} />);
      expect(screen.getByText("Updating your personalized predictions")).toBeInTheDocument();
    });

    it("should have animated pulse effect", () => {
      const { container } = render(<AILearningIndicator isLearning={true} />);
      expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
    });

    it("should show spinner icon", () => {
      const { container } = render(<AILearningIndicator isLearning={true} />);
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("should have blue gradient background", () => {
      const { container } = render(<AILearningIndicator isLearning={true} />);
      expect(container.querySelector(".from-blue-50")).toBeInTheDocument();
    });
  });

  describe("Success State - Model Updated", () => {
    const successResult = {
      retrained: true,
      new_efficiency_factor: 1.05,
      previous_efficiency_factor: 1.02,
      trip_count: 8,
      improvement: true,
    };

    it("should show success message when model was updated", () => {
      render(<AILearningIndicator result={successResult} showAlways={true} />);
      expect(screen.getByText("AI Updated Successfully!")).toBeInTheDocument();
    });

    it("should show trip count in message", () => {
      render(<AILearningIndicator result={successResult} showAlways={true} />);
      expect(screen.getByText(/8 recent trips/)).toBeInTheDocument();
    });

    it("should display efficiency factor change", () => {
      render(<AILearningIndicator result={successResult} showAlways={true} />);
      expect(screen.getByText("1.020")).toBeInTheDocument();
      expect(screen.getByText("1.050")).toBeInTheDocument();
    });

    it("should show positive change indicator for improvement", () => {
      render(<AILearningIndicator result={successResult} showAlways={true} />);
      expect(screen.getByText(/\+3\.0%/)).toBeInTheDocument();
    });

    it("should have green gradient background", () => {
      const { container } = render(
        <AILearningIndicator result={successResult} showAlways={true} />
      );
      expect(container.querySelector(".from-green-50")).toBeInTheDocument();
    });

    it("should show progress bar", () => {
      const { container } = render(
        <AILearningIndicator result={successResult} showAlways={true} />
      );
      expect(container.querySelector(".bg-green-500")).toBeInTheDocument();
    });

    it("should show learning progress percentage", () => {
      render(<AILearningIndicator result={successResult} showAlways={true} />);
      expect(screen.getByText("8/20 trips in learning window")).toBeInTheDocument();
      expect(screen.getByText("40% learned")).toBeInTheDocument();
    });
  });

  describe("Success State - First Model", () => {
    const firstModelResult = {
      retrained: true,
      first_model: true,
      efficiency_factor: 1.03,
      trip_count: 5,
    };

    it("should show model created message for first model", () => {
      render(<AILearningIndicator result={firstModelResult} showAlways={true} />);
      expect(screen.getByText("AI Model Created!")).toBeInTheDocument();
    });

    it("should show initial efficiency factor", () => {
      render(<AILearningIndicator result={firstModelResult} showAlways={true} />);
      expect(screen.getByText("Initial Efficiency Factor:")).toBeInTheDocument();
      expect(screen.getByText("1.030")).toBeInTheDocument();
    });

    it("should show personalized model message", () => {
      render(<AILearningIndicator result={firstModelResult} showAlways={true} />);
      expect(screen.getByText(/Personalized model created from 5 trips/)).toBeInTheDocument();
    });
  });

  describe("Success State - Efficiency Decrease", () => {
    const decreaseResult = {
      retrained: true,
      new_efficiency_factor: 0.98,
      previous_efficiency_factor: 1.02,
      trip_count: 10,
    };

    it("should show negative change indicator", () => {
      render(<AILearningIndicator result={decreaseResult} showAlways={true} />);
      // (0.98 - 1.02) * 100 = -4.0%
      expect(screen.getByText(/-4\.0%/)).toBeInTheDocument();
    });

    it("should use amber color for decrease", () => {
      const { container } = render(
        <AILearningIndicator result={decreaseResult} showAlways={true} />
      );
      expect(container.querySelector(".text-amber-600")).toBeInTheDocument();
    });
  });

  describe("No Retraining State", () => {
    const noRetrainResult = {
      retrained: false,
      reason: "Need more trips for reliable model",
      trip_count: 2,
    };

    it("should show trip recorded message", () => {
      render(<AILearningIndicator result={noRetrainResult} showAlways={true} />);
      expect(screen.getByText("Trip Recorded")).toBeInTheDocument();
    });

    it("should show reason message", () => {
      render(<AILearningIndicator result={noRetrainResult} showAlways={true} />);
      expect(screen.getByText("Need more trips for reliable model")).toBeInTheDocument();
    });

    it("should show trips needed", () => {
      render(<AILearningIndicator result={noRetrainResult} showAlways={true} />);
      expect(screen.getByText("2/3 trips needed for personalization")).toBeInTheDocument();
    });

    it("should have slate background", () => {
      const { container } = render(
        <AILearningIndicator result={noRetrainResult} showAlways={true} />
      );
      expect(container.querySelector(".bg-slate-50")).toBeInTheDocument();
    });
  });

  describe("Dismiss Behavior", () => {
    // Note: The component has two rendering paths:
    // 1. When showSuccess=true (set by useEffect when result.retrained=true) - shows dismiss button
    // 2. When showAlways=true and !showSuccess - shows without dismiss button
    // The useEffect runs immediately, so with retrained=true, showSuccess becomes true
    // and the first path is taken (with dismiss button)

    it("should show dismiss button when auto-showing success", () => {
      // When result.retrained=true, useEffect sets showSuccess=true
      // This renders the card WITH dismiss button (via first code path)
      const result = { retrained: true, trip_count: 5, efficiency_factor: 1.0 };
      render(<AILearningIndicator result={result} />);
      expect(screen.getByText("×")).toBeInTheDocument();
    });

    it("should dismiss card when dismiss button clicked", () => {
      const result = { retrained: true, trip_count: 5, first_model: true, efficiency_factor: 1.0 };
      render(<AILearningIndicator result={result} />);

      // Card should be visible
      expect(screen.getByText("AI Model Created!")).toBeInTheDocument();

      // Click dismiss
      fireEvent.click(screen.getByText("×"));

      // Card should be hidden
      expect(screen.queryByText("AI Model Created!")).not.toBeInTheDocument();
    });
  });

  describe("showAlways Prop", () => {
    it("should always show result when showAlways is true", () => {
      const result = { retrained: true, trip_count: 5, first_model: true, efficiency_factor: 1.0 };
      render(<AILearningIndicator result={result} showAlways={true} />);
      expect(screen.getByText("AI Model Created!")).toBeInTheDocument();
    });

    it("should show no-retrain card when showAlways is true and not retrained", () => {
      const result = { retrained: false, trip_count: 2 };
      render(<AILearningIndicator result={result} showAlways={true} />);
      expect(screen.getByText("Trip Recorded")).toBeInTheDocument();
    });
  });
});

describe("AILearningBadge", () => {
  describe("Default State", () => {
    it("should render nothing when not learning and no result", () => {
      const { container } = render(<AILearningBadge />);
      expect(container.firstChild).toBeNull();
    });
  });

  describe("Learning State", () => {
    it("should show Learning... text when learning", () => {
      render(<AILearningBadge isLearning={true} />);
      expect(screen.getByText("Learning...")).toBeInTheDocument();
    });

    it("should have blue styling when learning", () => {
      const { container } = render(<AILearningBadge isLearning={true} />);
      expect(container.querySelector(".bg-blue-100")).toBeInTheDocument();
      expect(container.querySelector(".text-blue-700")).toBeInTheDocument();
    });

    it("should show spinner when learning", () => {
      const { container } = render(<AILearningBadge isLearning={true} />);
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("should be rounded-full", () => {
      const { container } = render(<AILearningBadge isLearning={true} />);
      expect(container.querySelector(".rounded-full")).toBeInTheDocument();
    });
  });

  describe("Model Updated State", () => {
    const result = { retrained: true };

    it("should show Model Updated text", () => {
      render(<AILearningBadge result={result} />);
      expect(screen.getByText("Model Updated")).toBeInTheDocument();
    });

    it("should have green styling", () => {
      const { container } = render(<AILearningBadge result={result} />);
      expect(container.querySelector(".bg-green-100")).toBeInTheDocument();
      expect(container.querySelector(".text-green-700")).toBeInTheDocument();
    });
  });

  describe("No Update State", () => {
    it("should render nothing when result exists but not retrained", () => {
      const { container } = render(<AILearningBadge result={{ retrained: false }} />);
      expect(container.firstChild).toBeNull();
    });
  });
});
