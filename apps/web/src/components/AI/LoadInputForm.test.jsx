/**
 * LoadInputForm Tests
 * Tests for load input form component
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LoadInputForm } from "./LoadInputForm";

// Mock trucks data
const mockTrucks = [
  {
    id: "truck-1",
    nickname: "Big Blue",
    make: "Freightliner",
    model: "Cascadia",
    year: 2021,
  },
  {
    id: "truck-2",
    nickname: "Red Rider",
    make: "Peterbilt",
    model: "579",
    year: 2020,
  },
];

describe("LoadInputForm", () => {
  let mockOnSubmit;

  beforeEach(() => {
    mockOnSubmit = vi.fn();
  });

  describe("Rendering", () => {
    it("should render the form", () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);
      expect(screen.getByText("Analyze Load Profitability")).toBeInTheDocument();
    });

    it("should render origin input", () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);
      expect(screen.getByPlaceholderText("Enter pickup address or city")).toBeInTheDocument();
    });

    it("should render destination input", () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);
      expect(screen.getByPlaceholderText("Enter delivery address or city")).toBeInTheDocument();
    });

    it("should render load weight input", () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);
      expect(screen.getByPlaceholderText("42,000")).toBeInTheDocument();
    });

    it("should render rate input", () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);
      expect(screen.getByPlaceholderText("3,200.00")).toBeInTheDocument();
    });

    it("should render truck select with options", () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);
      expect(screen.getByText("Big Blue (2021)")).toBeInTheDocument();
      expect(screen.getByText("Red Rider (2020)")).toBeInTheDocument();
    });

    it("should render submit button", () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);
      expect(screen.getByRole("button", { name: /Analyze Load/i })).toBeInTheDocument();
    });
  });

  describe("Empty Trucks", () => {
    it("should show 'No trucks available' when no trucks", () => {
      render(<LoadInputForm trucks={[]} onSubmit={mockOnSubmit} />);
      expect(screen.getByText("No trucks available")).toBeInTheDocument();
    });

    it("should disable submit button when no trucks", () => {
      render(<LoadInputForm trucks={[]} onSubmit={mockOnSubmit} />);
      const submitBtn = screen.getByRole("button", { name: /Analyze Load/i });
      expect(submitBtn).toBeDisabled();
    });

    it("should show warning message when no trucks", () => {
      render(<LoadInputForm trucks={[]} onSubmit={mockOnSubmit} />);
      expect(screen.getByText(/Please add a truck profile/)).toBeInTheDocument();
    });
  });

  describe("Loading State", () => {
    it("should show loading spinner when isLoading is true", () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} isLoading={true} />);
      expect(screen.getByText("Analyzing...")).toBeInTheDocument();
    });

    it("should disable submit button when loading", () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} isLoading={true} />);
      const submitBtn = screen.getByRole("button", { name: /Analyzing/i });
      expect(submitBtn).toBeDisabled();
    });
  });

  describe("Default Values", () => {
    it("should populate form with default values", () => {
      const defaults = {
        origin_address: "Los Angeles, CA",
        destination_address: "Phoenix, AZ",
        load_weight_lbs: "42000",
        rate_offered: "1500",
        truck_id: "truck-2",
      };

      render(
        <LoadInputForm
          trucks={mockTrucks}
          onSubmit={mockOnSubmit}
          defaultValues={defaults}
        />
      );

      expect(screen.getByDisplayValue("Los Angeles, CA")).toBeInTheDocument();
      expect(screen.getByDisplayValue("Phoenix, AZ")).toBeInTheDocument();
      expect(screen.getByDisplayValue("42000")).toBeInTheDocument();
      expect(screen.getByDisplayValue("1500")).toBeInTheDocument();
    });
  });

  describe("Validation", () => {
    it("should show error when origin is empty", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const submitBtn = screen.getByRole("button", { name: /Analyze Load/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Origin address is required")).toBeInTheDocument();
      });
    });

    it("should show error when destination is empty", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const originInput = screen.getByPlaceholderText("Enter pickup address or city");
      fireEvent.change(originInput, { target: { value: "Los Angeles, CA" } });

      const submitBtn = screen.getByRole("button", { name: /Analyze Load/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Destination address is required")).toBeInTheDocument();
      });
    });

    it("should show error when weight is below minimum", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const originInput = screen.getByPlaceholderText("Enter pickup address or city");
      const destInput = screen.getByPlaceholderText("Enter delivery address or city");
      const weightInput = screen.getByPlaceholderText("42,000");

      fireEvent.change(originInput, { target: { value: "LA" } });
      fireEvent.change(destInput, { target: { value: "PHX" } });
      fireEvent.change(weightInput, { target: { value: "500" } });

      const submitBtn = screen.getByRole("button", { name: /Analyze Load/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Minimum weight is 1,000 lbs")).toBeInTheDocument();
      });
    });

    it("should show error when weight is above maximum", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const originInput = screen.getByPlaceholderText("Enter pickup address or city");
      const destInput = screen.getByPlaceholderText("Enter delivery address or city");
      const weightInput = screen.getByPlaceholderText("42,000");

      fireEvent.change(originInput, { target: { value: "LA" } });
      fireEvent.change(destInput, { target: { value: "PHX" } });
      fireEvent.change(weightInput, { target: { value: "60000" } });

      const submitBtn = screen.getByRole("button", { name: /Analyze Load/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Maximum weight is 48,000 lbs")).toBeInTheDocument();
      });
    });

    it("should show error when rate is below minimum", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const originInput = screen.getByPlaceholderText("Enter pickup address or city");
      const destInput = screen.getByPlaceholderText("Enter delivery address or city");
      const weightInput = screen.getByPlaceholderText("42,000");
      const rateInput = screen.getByPlaceholderText("3,200.00");

      fireEvent.change(originInput, { target: { value: "LA" } });
      fireEvent.change(destInput, { target: { value: "PHX" } });
      fireEvent.change(weightInput, { target: { value: "35000" } });
      fireEvent.change(rateInput, { target: { value: "50" } });

      const submitBtn = screen.getByRole("button", { name: /Analyze Load/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Minimum rate is $100")).toBeInTheDocument();
      });
    });

    it("should show error when rate is above maximum", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const originInput = screen.getByPlaceholderText("Enter pickup address or city");
      const destInput = screen.getByPlaceholderText("Enter delivery address or city");
      const weightInput = screen.getByPlaceholderText("42,000");
      const rateInput = screen.getByPlaceholderText("3,200.00");

      fireEvent.change(originInput, { target: { value: "LA" } });
      fireEvent.change(destInput, { target: { value: "PHX" } });
      fireEvent.change(weightInput, { target: { value: "35000" } });
      fireEvent.change(rateInput, { target: { value: "75000" } });

      const submitBtn = screen.getByRole("button", { name: /Analyze Load/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Maximum rate is $50,000")).toBeInTheDocument();
      });
    });
  });

  describe("Form Submission", () => {
    it("should call onSubmit with formatted data", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const originInput = screen.getByPlaceholderText("Enter pickup address or city");
      const destInput = screen.getByPlaceholderText("Enter delivery address or city");
      const weightInput = screen.getByPlaceholderText("42,000");
      const rateInput = screen.getByPlaceholderText("3,200.00");

      fireEvent.change(originInput, { target: { value: "Los Angeles, CA" } });
      fireEvent.change(destInput, { target: { value: "Phoenix, AZ" } });
      fireEvent.change(weightInput, { target: { value: "42000" } });
      fireEvent.change(rateInput, { target: { value: "1500" } });

      const submitBtn = screen.getByRole("button", { name: /Analyze Load/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      const callData = mockOnSubmit.mock.calls[0][0];
      expect(callData.load_weight_lbs).toBe(42000);
      expect(callData.rate_offered).toBe(1500);
      expect(callData.origin.address).toBe("Los Angeles, CA");
      expect(callData.destination.address).toBe("Phoenix, AZ");
    });

    it("should convert weight to number", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const originInput = screen.getByPlaceholderText("Enter pickup address or city");
      const destInput = screen.getByPlaceholderText("Enter delivery address or city");
      const weightInput = screen.getByPlaceholderText("42,000");
      const rateInput = screen.getByPlaceholderText("3,200.00");

      fireEvent.change(originInput, { target: { value: "LA" } });
      fireEvent.change(destInput, { target: { value: "PHX" } });
      fireEvent.change(weightInput, { target: { value: "35000" } });
      fireEvent.change(rateInput, { target: { value: "1000" } });

      fireEvent.click(screen.getByRole("button", { name: /Analyze Load/i }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      expect(typeof mockOnSubmit.mock.calls[0][0].load_weight_lbs).toBe("number");
    });

    it("should convert rate to number", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const originInput = screen.getByPlaceholderText("Enter pickup address or city");
      const destInput = screen.getByPlaceholderText("Enter delivery address or city");
      const weightInput = screen.getByPlaceholderText("42,000");
      const rateInput = screen.getByPlaceholderText("3,200.00");

      fireEvent.change(originInput, { target: { value: "LA" } });
      fireEvent.change(destInput, { target: { value: "PHX" } });
      fireEvent.change(weightInput, { target: { value: "35000" } });
      fireEvent.change(rateInput, { target: { value: "1234.56" } });

      fireEvent.click(screen.getByRole("button", { name: /Analyze Load/i }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      expect(mockOnSubmit.mock.calls[0][0].rate_offered).toBe(1234.56);
    });
  });

  describe("Truck Selection", () => {
    it("should default to first truck", () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const select = screen.getByRole("combobox");
      expect(select.value).toBe("truck-1");
    });

    it("should allow selecting different truck", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const select = screen.getByRole("combobox");
      fireEvent.change(select, { target: { value: "truck-2" } });

      expect(select.value).toBe("truck-2");
    });

    it("should include selected truck in submission", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      const select = screen.getByRole("combobox");
      fireEvent.change(select, { target: { value: "truck-2" } });

      const originInput = screen.getByPlaceholderText("Enter pickup address or city");
      const destInput = screen.getByPlaceholderText("Enter delivery address or city");
      const weightInput = screen.getByPlaceholderText("42,000");
      const rateInput = screen.getByPlaceholderText("3,200.00");

      fireEvent.change(originInput, { target: { value: "LA" } });
      fireEvent.change(destInput, { target: { value: "PHX" } });
      fireEvent.change(weightInput, { target: { value: "35000" } });
      fireEvent.change(rateInput, { target: { value: "1000" } });

      fireEvent.click(screen.getByRole("button", { name: /Analyze Load/i }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      expect(mockOnSubmit.mock.calls[0][0].truck_id).toBe("truck-2");
    });
  });

  describe("Error Styling", () => {
    it("should show error border on invalid inputs", async () => {
      render(<LoadInputForm trucks={mockTrucks} onSubmit={mockOnSubmit} />);

      fireEvent.click(screen.getByRole("button", { name: /Analyze Load/i }));

      await waitFor(() => {
        const originInput = screen.getByPlaceholderText("Enter pickup address or city");
        expect(originInput).toHaveClass("border-red-300");
      });
    });
  });
});
