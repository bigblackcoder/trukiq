/**
 * ConfidenceIndicator Tests
 * Tests for confidence visualization component
 */

import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ConfidenceIndicator, ConfidenceBadge } from "./ConfidenceIndicator";

describe("ConfidenceIndicator", () => {
  describe("Rendering", () => {
    it("should render without crashing", () => {
      render(<ConfidenceIndicator confidence={0.75} />);
      expect(screen.getByText("75%")).toBeInTheDocument();
    });

    it("should display percentage label by default", () => {
      render(<ConfidenceIndicator confidence={0.85} />);
      expect(screen.getByText("85%")).toBeInTheDocument();
    });

    it("should hide label when showLabel is false", () => {
      render(<ConfidenceIndicator confidence={0.85} showLabel={false} />);
      expect(screen.queryByText("85%")).not.toBeInTheDocument();
    });

    it("should render info button", () => {
      render(<ConfidenceIndicator confidence={0.5} />);
      expect(screen.getByRole("button", { name: /confidence information/i })).toBeInTheDocument();
    });
  });

  describe("Confidence Levels", () => {
    it("should show High confidence for 80%+", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.85} />);
      // High confidence should have green styling
      expect(container.querySelector(".text-green-600")).toBeInTheDocument();
    });

    it("should show Good confidence for 60-79%", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.7} />);
      // Good confidence should have blue styling
      expect(container.querySelector(".text-blue-600")).toBeInTheDocument();
    });

    it("should show Moderate confidence for 40-59%", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.5} />);
      // Moderate confidence should have amber styling
      expect(container.querySelector(".text-amber-600")).toBeInTheDocument();
    });

    it("should show Low confidence for <40%", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.25} />);
      // Low confidence should have red styling
      expect(container.querySelector(".text-red-600")).toBeInTheDocument();
    });
  });

  describe("Value Normalization", () => {
    it("should normalize confidence > 1 to 100%", () => {
      render(<ConfidenceIndicator confidence={1.5} />);
      expect(screen.getByText("100%")).toBeInTheDocument();
    });

    it("should normalize confidence < 0 to 0%", () => {
      render(<ConfidenceIndicator confidence={-0.5} />);
      expect(screen.getByText("0%")).toBeInTheDocument();
    });

    it("should handle null confidence", () => {
      render(<ConfidenceIndicator confidence={null} />);
      expect(screen.getByText("0%")).toBeInTheDocument();
    });

    it("should handle undefined confidence", () => {
      render(<ConfidenceIndicator confidence={undefined} />);
      expect(screen.getByText("0%")).toBeInTheDocument();
    });

    it("should round to nearest integer", () => {
      render(<ConfidenceIndicator confidence={0.756} />);
      expect(screen.getByText("76%")).toBeInTheDocument();
    });
  });

  describe("Size Variants", () => {
    it("should render small size", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.7} size="sm" />);
      expect(container.querySelector(".text-xs")).toBeInTheDocument();
    });

    it("should render medium size by default", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.7} />);
      expect(container.querySelector(".text-sm")).toBeInTheDocument();
    });

    it("should render large size", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.7} size="lg" />);
      expect(container.querySelector(".text-base")).toBeInTheDocument();
    });

    it("should fall back to medium for unknown size", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.7} size="xl" />);
      expect(container.querySelector(".text-sm")).toBeInTheDocument();
    });
  });

  describe("Tooltip", () => {
    it("should not show tooltip by default", () => {
      render(<ConfidenceIndicator confidence={0.85} />);
      expect(screen.queryByText("High Confidence")).not.toBeInTheDocument();
    });

    it("should show tooltip on mouse enter", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.85} />);
      const indicator = container.firstChild.firstChild;

      fireEvent.mouseEnter(indicator);
      expect(screen.getByText("High Confidence")).toBeInTheDocument();
    });

    it("should hide tooltip on mouse leave", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.85} />);
      const indicator = container.firstChild.firstChild;

      fireEvent.mouseEnter(indicator);
      expect(screen.getByText("High Confidence")).toBeInTheDocument();

      fireEvent.mouseLeave(indicator);
      expect(screen.queryByText("High Confidence")).not.toBeInTheDocument();
    });

    it("should show appropriate description for high confidence", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.9} />);
      fireEvent.mouseEnter(container.firstChild.firstChild);
      expect(screen.getByText(/strong historical data/i)).toBeInTheDocument();
    });

    it("should show appropriate description for low confidence", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.2} />);
      fireEvent.mouseEnter(container.firstChild.firstChild);
      expect(screen.getByText(/very limited data/i)).toBeInTheDocument();
    });
  });

  describe("Progress Bar", () => {
    it("should render progress bar", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.75} />);
      const progressBar = container.querySelector(".bg-slate-200");
      expect(progressBar).toBeInTheDocument();
    });

    it("should set progress bar width based on confidence", () => {
      const { container } = render(<ConfidenceIndicator confidence={0.6} />);
      const innerBar = container.querySelector("[style*='width']");
      expect(innerBar).toHaveStyle({ width: "60%" });
    });
  });
});

describe("ConfidenceBadge", () => {
  describe("Rendering", () => {
    it("should render without crashing", () => {
      render(<ConfidenceBadge confidence={0.75} />);
      expect(screen.getByText("75%")).toBeInTheDocument();
    });

    it("should display as a badge", () => {
      const { container } = render(<ConfidenceBadge confidence={0.75} />);
      expect(container.querySelector(".rounded-full")).toBeInTheDocument();
    });
  });

  describe("Color Coding", () => {
    it("should show green for high confidence", () => {
      const { container } = render(<ConfidenceBadge confidence={0.9} />);
      expect(container.querySelector(".bg-green-100")).toBeInTheDocument();
    });

    it("should show blue for good confidence", () => {
      const { container } = render(<ConfidenceBadge confidence={0.7} />);
      expect(container.querySelector(".bg-blue-100")).toBeInTheDocument();
    });

    it("should show amber for moderate confidence", () => {
      const { container } = render(<ConfidenceBadge confidence={0.5} />);
      expect(container.querySelector(".bg-amber-100")).toBeInTheDocument();
    });

    it("should show red for low confidence", () => {
      const { container } = render(<ConfidenceBadge confidence={0.2} />);
      expect(container.querySelector(".bg-red-100")).toBeInTheDocument();
    });
  });

  describe("Value Normalization", () => {
    it("should normalize values above 1", () => {
      render(<ConfidenceBadge confidence={1.5} />);
      expect(screen.getByText("100%")).toBeInTheDocument();
    });

    it("should normalize values below 0", () => {
      render(<ConfidenceBadge confidence={-0.5} />);
      expect(screen.getByText("0%")).toBeInTheDocument();
    });

    it("should handle null", () => {
      render(<ConfidenceBadge confidence={null} />);
      expect(screen.getByText("0%")).toBeInTheDocument();
    });
  });
});
