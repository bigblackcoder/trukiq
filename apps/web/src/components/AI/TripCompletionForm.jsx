/**
 * Trip Completion Form Component
 * Story 3.1: Trip Completion Form Component
 *
 * Form for entering actual trip results after completing a load:
 * - Pre-filled with prediction data
 * - Actual fuel gallons/cost
 * - Actual revenue received
 * - Actual time taken
 * - Context notes and tags
 */

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Fuel,
  DollarSign,
  Clock,
  FileText,
  Tag,
  Loader2,
  AlertCircle,
  CheckCircle,
  MapPin,
  Truck,
} from "lucide-react";
import { AILearningIndicator } from "./AILearningIndicator";

const CONTEXT_TAGS = [
  { id: "weather_rain", label: "Rain/Wet Roads" },
  { id: "weather_snow", label: "Snow/Ice" },
  { id: "weather_wind", label: "Heavy Winds" },
  { id: "traffic_heavy", label: "Heavy Traffic" },
  { id: "traffic_construction", label: "Construction Delays" },
  { id: "route_detour", label: "Took Detour" },
  { id: "fuel_premium", label: "Premium Fuel Prices" },
  { id: "fuel_discount", label: "Discounted Fuel" },
  { id: "load_issue", label: "Loading/Unloading Delays" },
  { id: "mechanical", label: "Mechanical Issues" },
];

export function TripCompletionForm({
  prediction,
  onSubmit,
  isLoading = false,
  learningResult = null,
}) {
  const [selectedTags, setSelectedTags] = useState([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    defaultValues: {
      actual_fuel_gallons: "",
      actual_fuel_cost: "",
      actual_revenue: prediction?.data?.revenue?.toString() || "",
      actual_time_hours: "",
      notes: "",
    },
  });

  // Pre-calculate estimated values from prediction
  const predictedData = prediction?.data;
  const predictedFuelGallons = predictedData?.prediction?.fuel_gallons || 0;
  const predictedFuelCost = predictedData?.prediction?.fuel_cost || 0;
  const predictedTimeHours = predictedData?.prediction?.time_hours || 0;
  const predictedRevenue = predictedData?.revenue || 0;
  const routeMiles = predictedData?.route?.miles || 0;

  // Validation rules
  const validationRules = {
    actual_fuel_gallons: {
      required: "Fuel gallons is required",
      min: { value: 1, message: "Minimum 1 gallon" },
      max: { value: 1000, message: "Maximum 1,000 gallons" },
    },
    actual_fuel_cost: {
      required: "Fuel cost is required",
      min: { value: 1, message: "Minimum $1" },
      max: { value: 10000, message: "Maximum $10,000" },
    },
    actual_revenue: {
      required: "Revenue is required",
      min: { value: 100, message: "Minimum $100" },
      max: { value: 100000, message: "Maximum $100,000" },
    },
    actual_time_hours: {
      required: "Time is required",
      min: { value: 0.5, message: "Minimum 0.5 hours" },
      max: { value: 100, message: "Maximum 100 hours" },
    },
  };

  const toggleTag = (tagId) => {
    setSelectedTags((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId]
    );
  };

  const handleFormSubmit = (data) => {
    const formattedData = {
      prediction_id: prediction?.data?.id,
      actual_fuel_gallons: parseFloat(data.actual_fuel_gallons),
      actual_fuel_cost: parseFloat(data.actual_fuel_cost),
      actual_revenue: parseFloat(data.actual_revenue),
      actual_time_hours: parseFloat(data.actual_time_hours),
      notes: data.notes?.trim() || null,
      context_tags: selectedTags,
    };

    onSubmit(formattedData);
  };

  if (!prediction?.data) {
    return (
      <div className="bg-white rounded-[12px] p-6 shadow-sm border text-center">
        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
        <p className="text-slate-600">No prediction data found.</p>
        <p className="text-sm text-slate-400 mt-1">
          Please select a load to complete.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="bg-white rounded-[12px] md:rounded-[14px] p-6 shadow-sm border border-transparent space-y-6"
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 rounded-full bg-green-100">
          <CheckCircle className="w-5 h-5 text-green-600" />
        </div>
        <h2 className="text-lg font-semibold text-slate-700">
          Complete Trip
        </h2>
      </div>

      {/* Route Summary */}
      <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
        <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
          <MapPin className="w-4 h-4 text-green-500" />
          <span className="font-medium">
            {predictedData?.origin_address?.split(",")[0] || "Origin"}
          </span>
          <span className="text-slate-400">→</span>
          <MapPin className="w-4 h-4 text-red-500" />
          <span className="font-medium">
            {predictedData?.destination_address?.split(",")[0] || "Destination"}
          </span>
        </div>
        <div className="flex gap-4 text-xs text-slate-500">
          <span>{routeMiles.toLocaleString()} miles</span>
          <span>•</span>
          <span>Predicted: ${predictedData?.prediction?.profit?.toFixed(2)} profit</span>
        </div>
      </div>

      {/* Actual Fuel - Side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Actual Fuel Gallons */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-600">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Fuel className="w-4 h-4 text-amber-500" />
              Actual Fuel Used
            </div>
          </label>
          <div className="relative">
            <input
              type="number"
              step="0.1"
              placeholder={predictedFuelGallons.toFixed(1)}
              className={`w-full px-4 py-3 pr-16 rounded-lg border ${
                errors.actual_fuel_gallons
                  ? "border-red-300 focus:ring-red-500"
                  : "border-slate-200 focus:ring-blue-500"
              } focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors`}
              {...register("actual_fuel_gallons", validationRules.actual_fuel_gallons)}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
              gallons
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Predicted: {predictedFuelGallons.toFixed(1)} gal
          </p>
          {errors.actual_fuel_gallons && (
            <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {errors.actual_fuel_gallons.message}
            </p>
          )}
        </div>

        {/* Actual Fuel Cost */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-600">
            <div className="flex items-center gap-1.5 mb-1.5">
              <DollarSign className="w-4 h-4 text-amber-500" />
              Actual Fuel Cost
            </div>
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              $
            </span>
            <input
              type="number"
              step="0.01"
              placeholder={predictedFuelCost.toFixed(2)}
              className={`w-full pl-8 pr-4 py-3 rounded-lg border ${
                errors.actual_fuel_cost
                  ? "border-red-300 focus:ring-red-500"
                  : "border-slate-200 focus:ring-blue-500"
              } focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors`}
              {...register("actual_fuel_cost", validationRules.actual_fuel_cost)}
            />
          </div>
          <p className="text-xs text-slate-400">
            Predicted: ${predictedFuelCost.toFixed(2)}
          </p>
          {errors.actual_fuel_cost && (
            <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {errors.actual_fuel_cost.message}
            </p>
          )}
        </div>
      </div>

      {/* Actual Revenue and Time */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Actual Revenue */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-600">
            <div className="flex items-center gap-1.5 mb-1.5">
              <DollarSign className="w-4 h-4 text-green-500" />
              Actual Revenue Received
            </div>
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              $
            </span>
            <input
              type="number"
              step="0.01"
              placeholder={predictedRevenue.toFixed(2)}
              className={`w-full pl-8 pr-4 py-3 rounded-lg border ${
                errors.actual_revenue
                  ? "border-red-300 focus:ring-red-500"
                  : "border-slate-200 focus:ring-blue-500"
              } focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors`}
              {...register("actual_revenue", validationRules.actual_revenue)}
            />
          </div>
          <p className="text-xs text-slate-400">
            Offered: ${predictedRevenue.toFixed(2)}
          </p>
          {errors.actual_revenue && (
            <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {errors.actual_revenue.message}
            </p>
          )}
        </div>

        {/* Actual Time */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-600">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Clock className="w-4 h-4 text-blue-500" />
              Actual Trip Time
            </div>
          </label>
          <div className="relative">
            <input
              type="number"
              step="0.1"
              placeholder={predictedTimeHours.toFixed(1)}
              className={`w-full px-4 py-3 pr-14 rounded-lg border ${
                errors.actual_time_hours
                  ? "border-red-300 focus:ring-red-500"
                  : "border-slate-200 focus:ring-blue-500"
              } focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors`}
              {...register("actual_time_hours", validationRules.actual_time_hours)}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
              hours
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Predicted: {predictedTimeHours.toFixed(1)} hrs
          </p>
          {errors.actual_time_hours && (
            <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {errors.actual_time_hours.message}
            </p>
          )}
        </div>
      </div>

      {/* Context Tags */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-600">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Tag className="w-4 h-4 text-purple-500" />
            Trip Context (optional)
          </div>
        </label>
        <p className="text-xs text-slate-400 mb-2">
          Select any conditions that affected this trip
        </p>
        <div className="flex flex-wrap gap-2">
          {CONTEXT_TAGS.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => toggleTag(tag.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                selectedTags.includes(tag.id)
                  ? "bg-purple-100 text-purple-700 border border-purple-300"
                  : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
              }`}
            >
              {tag.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-600">
          <div className="flex items-center gap-1.5 mb-1.5">
            <FileText className="w-4 h-4 text-slate-500" />
            Additional Notes (optional)
          </div>
        </label>
        <textarea
          placeholder="Any additional details about this trip..."
          rows={3}
          className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition-colors resize-none"
          {...register("notes")}
        />
      </div>

      {/* AI Learning Indicator */}
      {learningResult && (
        <AILearningIndicator
          isLearning={isLoading}
          result={learningResult}
        />
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className={`w-full py-3 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
          isLoading
            ? "bg-slate-300 text-slate-500 cursor-not-allowed"
            : "bg-green-600 text-white hover:bg-green-700 active:scale-[0.99]"
        }`}
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <CheckCircle className="w-5 h-5" />
            Complete Trip
          </>
        )}
      </button>
    </form>
  );
}

export default TripCompletionForm;
