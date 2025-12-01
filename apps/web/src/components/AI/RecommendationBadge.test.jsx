/**
 * RecommendationBadge Tests
 * Tests for recommendation badge component
 */

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RecommendationBadge } from "./RecommendationBadge";

describe("RecommendationBadge", () => {
  describe("TAKE Recommendation", () => {
    it("should render TAKE badge", () => {
      render(<RecommendationBadge recommendation="TAKE" />);
      expect(screen.getByText("Take This Load")).toBeInTheDocument();
    });

    it("should show green styling for TAKE", () => {
      const { container } = render(<RecommendationBadge recommendation="TAKE" />);
      expect(container.querySelector(".bg-green-100")).toBeInTheDocument();
      expect(container.querySelector(".text-green-700")).toBeInTheDocument();
    });

    it("should show short label for small size", () => {
      render(<RecommendationBadge recommendation="TAKE" size="sm" />);
      expect(screen.getByText("Take")).toBeInTheDocument();
      expect(screen.queryByText("Take This Load")).not.toBeInTheDocument();
    });
  });

  describe("PASS Recommendation", () => {
    it("should render PASS badge", () => {
      render(<RecommendationBadge recommendation="PASS" />);
      expect(screen.getByText("Pass on This Load")).toBeInTheDocument();
    });

    it("should show red styling for PASS", () => {
      const { container } = render(<RecommendationBadge recommendation="PASS" />);
      expect(container.querySelector(".bg-red-100")).toBeInTheDocument();
      expect(container.querySelector(".text-red-700")).toBeInTheDocument();
    });

    it("should show short label for small size", () => {
      render(<RecommendationBadge recommendation="PASS" size="sm" />);
      expect(screen.getByText("Pass")).toBeInTheDocument();
    });
  });

  describe("CONSIDER Recommendation", () => {
    it("should render CONSIDER badge", () => {
      render(<RecommendationBadge recommendation="CONSIDER" />);
      expect(screen.getByText("Consider Carefully")).toBeInTheDocument();
    });

    it("should show amber styling for CONSIDER", () => {
      const { container } = render(<RecommendationBadge recommendation="CONSIDER" />);
      expect(container.querySelector(".bg-amber-100")).toBeInTheDocument();
      expect(container.querySelector(".text-amber-700")).toBeInTheDocument();
    });

    it("should show short label for small size", () => {
      render(<RecommendationBadge recommendation="CONSIDER" size="sm" />);
      expect(screen.getByText("Consider")).toBeInTheDocument();
    });
  });

  describe("Default/Unknown Recommendation", () => {
    it("should default to CONSIDER for unknown value", () => {
      render(<RecommendationBadge recommendation="UNKNOWN" />);
      expect(screen.getByText("Consider Carefully")).toBeInTheDocument();
    });

    it("should default to CONSIDER for null", () => {
      render(<RecommendationBadge recommendation={null} />);
      expect(screen.getByText("Consider Carefully")).toBeInTheDocument();
    });

    it("should default to CONSIDER for undefined", () => {
      render(<RecommendationBadge recommendation={undefined} />);
      expect(screen.getByText("Consider Carefully")).toBeInTheDocument();
    });
  });

  describe("Size Variants", () => {
    it("should render small size", () => {
      const { container } = render(<RecommendationBadge recommendation="TAKE" size="sm" />);
      expect(container.querySelector(".text-xs")).toBeInTheDocument();
      expect(container.querySelector(".px-2")).toBeInTheDocument();
    });

    it("should render medium size by default", () => {
      const { container } = render(<RecommendationBadge recommendation="TAKE" />);
      expect(container.querySelector(".text-sm")).toBeInTheDocument();
      expect(container.querySelector(".px-3")).toBeInTheDocument();
    });

    it("should render large size", () => {
      const { container } = render(<RecommendationBadge recommendation="TAKE" size="lg" />);
      expect(container.querySelector(".text-base")).toBeInTheDocument();
      expect(container.querySelector(".px-4")).toBeInTheDocument();
    });

    it("should fall back to medium for unknown size", () => {
      const { container } = render(<RecommendationBadge recommendation="TAKE" size="xl" />);
      expect(container.querySelector(".text-sm")).toBeInTheDocument();
    });
  });

  describe("Styling", () => {
    it("should have rounded-full class", () => {
      const { container } = render(<RecommendationBadge recommendation="TAKE" />);
      expect(container.querySelector(".rounded-full")).toBeInTheDocument();
    });

    it("should have border", () => {
      const { container } = render(<RecommendationBadge recommendation="TAKE" />);
      expect(container.querySelector(".border")).toBeInTheDocument();
      expect(container.querySelector(".border-green-200")).toBeInTheDocument();
    });

    it("should be inline-flex", () => {
      const { container } = render(<RecommendationBadge recommendation="TAKE" />);
      expect(container.querySelector(".inline-flex")).toBeInTheDocument();
    });
  });

  describe("Icon Rendering", () => {
    it("should render icon for TAKE", () => {
      const { container } = render(<RecommendationBadge recommendation="TAKE" />);
      const svg = container.querySelector("svg");
      expect(svg).toBeInTheDocument();
    });

    it("should render icon for PASS", () => {
      const { container } = render(<RecommendationBadge recommendation="PASS" />);
      const svg = container.querySelector("svg");
      expect(svg).toBeInTheDocument();
    });

    it("should render icon for CONSIDER", () => {
      const { container } = render(<RecommendationBadge recommendation="CONSIDER" />);
      const svg = container.querySelector("svg");
      expect(svg).toBeInTheDocument();
    });

    it("should have correct icon color for TAKE", () => {
      const { container } = render(<RecommendationBadge recommendation="TAKE" />);
      expect(container.querySelector(".text-green-600")).toBeInTheDocument();
    });

    it("should have correct icon color for PASS", () => {
      const { container } = render(<RecommendationBadge recommendation="PASS" />);
      expect(container.querySelector(".text-red-600")).toBeInTheDocument();
    });
  });
});
