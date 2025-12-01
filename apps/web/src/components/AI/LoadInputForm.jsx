/**
 * Load Input Form Component
 * Story 2.1: Load Input Form Component
 *
 * Form for entering load details to get AI profitability prediction:
 * - Origin/Destination addresses
 * - Load weight
 * - Rate offered
 * - Truck selection
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  MapPin,
  Weight,
  DollarSign,
  Truck,
  Loader2,
  AlertCircle,
} from "lucide-react";

export function LoadInputForm({
  trucks = [],
  onSubmit,
  isLoading = false,
  defaultValues = {},
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm({
    defaultValues: {
      origin_address: defaultValues.origin_address || "",
      origin_lat: defaultValues.origin_lat || "",
      origin_lng: defaultValues.origin_lng || "",
      destination_address: defaultValues.destination_address || "",
      destination_lat: defaultValues.destination_lat || "",
      destination_lng: defaultValues.destination_lng || "",
      load_weight_lbs: defaultValues.load_weight_lbs || "",
      rate_offered: defaultValues.rate_offered || "",
      truck_id: defaultValues.truck_id || trucks[0]?.id || "",
    },
  });

  const [originSuggestions, setOriginSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);

  // Validation rules
  const validationRules = {
    origin_address: {
      required: "Origin address is required",
    },
    destination_address: {
      required: "Destination address is required",
    },
    load_weight_lbs: {
      required: "Load weight is required",
      min: { value: 1000, message: "Minimum weight is 1,000 lbs" },
      max: { value: 48000, message: "Maximum weight is 48,000 lbs" },
    },
    rate_offered: {
      required: "Rate is required",
      min: { value: 100, message: "Minimum rate is $100" },
      max: { value: 50000, message: "Maximum rate is $50,000" },
    },
    truck_id: {
      required: "Please select a truck",
    },
  };

  const handleFormSubmit = (data) => {
    // Convert string values to numbers
    const formattedData = {
      ...data,
      load_weight_lbs: parseInt(data.load_weight_lbs, 10),
      rate_offered: parseFloat(data.rate_offered),
      origin: {
        lat: parseFloat(data.origin_lat) || null,
        lng: parseFloat(data.origin_lng) || null,
        address: data.origin_address,
      },
      destination: {
        lat: parseFloat(data.destination_lat) || null,
        lng: parseFloat(data.destination_lng) || null,
        address: data.destination_address,
      },
    };

    onSubmit(formattedData);
  };

  // Simple geocoding placeholder - in production would use Google Places or similar
  const handleAddressChange = async (field, value) => {
    // For now, we'll just store the address
    // Real implementation would call a geocoding API
    if (field === "origin") {
      setValue("origin_address", value);
    } else {
      setValue("destination_address", value);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="bg-white rounded-[12px] md:rounded-[14px] p-6 shadow-sm border border-transparent space-y-6"
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 rounded-full bg-blue-100">
          <Truck className="w-5 h-5 text-blue-600" />
        </div>
        <h2 className="text-lg font-semibold text-slate-700">
          Analyze Load Profitability
        </h2>
      </div>

      {/* Origin Address */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-600">
          <div className="flex items-center gap-1.5 mb-1.5">
            <MapPin className="w-4 h-4 text-green-500" />
            Origin
          </div>
        </label>
        <input
          type="text"
          placeholder="Enter pickup address or city"
          className={`w-full px-4 py-3 rounded-lg border ${
            errors.origin_address
              ? "border-red-300 focus:ring-red-500"
              : "border-slate-200 focus:ring-blue-500"
          } focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors`}
          {...register("origin_address", validationRules.origin_address)}
        />
        {errors.origin_address && (
          <p className="text-sm text-red-500 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            {errors.origin_address.message}
          </p>
        )}
        {/* Hidden lat/lng fields */}
        <input type="hidden" {...register("origin_lat")} />
        <input type="hidden" {...register("origin_lng")} />
      </div>

      {/* Destination Address */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-600">
          <div className="flex items-center gap-1.5 mb-1.5">
            <MapPin className="w-4 h-4 text-red-500" />
            Destination
          </div>
        </label>
        <input
          type="text"
          placeholder="Enter delivery address or city"
          className={`w-full px-4 py-3 rounded-lg border ${
            errors.destination_address
              ? "border-red-300 focus:ring-red-500"
              : "border-slate-200 focus:ring-blue-500"
          } focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors`}
          {...register("destination_address", validationRules.destination_address)}
        />
        {errors.destination_address && (
          <p className="text-sm text-red-500 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            {errors.destination_address.message}
          </p>
        )}
        <input type="hidden" {...register("destination_lat")} />
        <input type="hidden" {...register("destination_lng")} />
      </div>

      {/* Load Weight and Rate - Side by side on larger screens */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Load Weight */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-600">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Weight className="w-4 h-4 text-slate-500" />
              Load Weight
            </div>
          </label>
          <div className="relative">
            <input
              type="number"
              placeholder="42,000"
              className={`w-full px-4 py-3 pr-12 rounded-lg border ${
                errors.load_weight_lbs
                  ? "border-red-300 focus:ring-red-500"
                  : "border-slate-200 focus:ring-blue-500"
              } focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors`}
              {...register("load_weight_lbs", validationRules.load_weight_lbs)}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
              lbs
            </span>
          </div>
          {errors.load_weight_lbs && (
            <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {errors.load_weight_lbs.message}
            </p>
          )}
        </div>

        {/* Rate Offered */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-600">
            <div className="flex items-center gap-1.5 mb-1.5">
              <DollarSign className="w-4 h-4 text-green-500" />
              Rate Offered
            </div>
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              $
            </span>
            <input
              type="number"
              step="0.01"
              placeholder="3,200.00"
              className={`w-full pl-8 pr-4 py-3 rounded-lg border ${
                errors.rate_offered
                  ? "border-red-300 focus:ring-red-500"
                  : "border-slate-200 focus:ring-blue-500"
              } focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors`}
              {...register("rate_offered", validationRules.rate_offered)}
            />
          </div>
          {errors.rate_offered && (
            <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {errors.rate_offered.message}
            </p>
          )}
        </div>
      </div>

      {/* Truck Selection */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-600">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Truck className="w-4 h-4 text-slate-500" />
            Select Truck
          </div>
        </label>
        <select
          className={`w-full px-4 py-3 rounded-lg border ${
            errors.truck_id
              ? "border-red-300 focus:ring-red-500"
              : "border-slate-200 focus:ring-blue-500"
          } focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors bg-white`}
          {...register("truck_id", validationRules.truck_id)}
        >
          {trucks.length === 0 ? (
            <option value="">No trucks available</option>
          ) : (
            trucks.map((truck) => (
              <option key={truck.id} value={truck.id}>
                {truck.nickname || `${truck.make} ${truck.model}`} ({truck.year})
              </option>
            ))
          )}
        </select>
        {errors.truck_id && (
          <p className="text-sm text-red-500 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            {errors.truck_id.message}
          </p>
        )}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading || trucks.length === 0}
        className={`w-full py-3 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
          isLoading || trucks.length === 0
            ? "bg-slate-300 text-slate-500 cursor-not-allowed"
            : "bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.99]"
        }`}
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Analyzing...
          </>
        ) : (
          <>
            <Truck className="w-5 h-5" />
            Analyze Load
          </>
        )}
      </button>

      {trucks.length === 0 && (
        <p className="text-sm text-amber-600 text-center">
          Please add a truck profile before analyzing loads.
        </p>
      )}
    </form>
  );
}

export default LoadInputForm;
