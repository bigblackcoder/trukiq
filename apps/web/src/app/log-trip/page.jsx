import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import useUser from "@/utils/useUser";
import {
  Truck,
  MapPin,
  Fuel,
  DollarSign,
  Clock,
  Weight,
  FileText,
  Tag,
  Loader2,
  CheckCircle,
  AlertCircle,
  ChevronLeft,
  Calendar,
  TrendingUp,
  Brain,
} from "lucide-react";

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

function MainComponent() {
  const { data: user, loading: userLoading } = useUser();
  const [trucks, setTrucks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedTags, setSelectedTags] = useState([]);
  const [error, setError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    reset,
  } = useForm({
    defaultValues: {
      truck_id: "",
      origin_address: "",
      destination_address: "",
      route_miles: "",
      load_weight_lbs: "",
      actual_fuel_gallons: "",
      actual_fuel_cost: "",
      actual_revenue: "",
      actual_time_hours: "",
      trip_date: new Date().toISOString().split("T")[0],
      notes: "",
    },
  });

  // Watch form values for calculations
  const watchFuelGallons = watch("actual_fuel_gallons");
  const watchFuelCost = watch("actual_fuel_cost");
  const watchRevenue = watch("actual_revenue");
  const watchMiles = watch("route_miles");

  // Calculate derived values
  const estimatedProfit = watchRevenue && watchFuelCost
    ? parseFloat(watchRevenue) - parseFloat(watchFuelCost)
    : null;

  const estimatedMpg = watchMiles && watchFuelGallons
    ? (parseFloat(watchMiles) / parseFloat(watchFuelGallons)).toFixed(1)
    : null;

  // Fetch user's trucks
  useEffect(() => {
    async function fetchTrucks() {
      try {
        const response = await fetch("/api/trucks");
        if (response.ok) {
          const data = await response.json();
          setTrucks(data.trucks || []);
        }
      } catch (error) {
        console.error("Failed to fetch trucks:", error);
      }
    }

    if (user) {
      fetchTrucks();
    }
  }, [user]);

  const toggleTag = (tagId) => {
    setSelectedTags((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId]
    );
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/ai/trips/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          truck_id: data.truck_id,
          origin_address: data.origin_address,
          destination_address: data.destination_address,
          route_miles: parseFloat(data.route_miles),
          load_weight_lbs: data.load_weight_lbs ? parseInt(data.load_weight_lbs) : null,
          actual_fuel_gallons: parseFloat(data.actual_fuel_gallons),
          actual_fuel_cost: parseFloat(data.actual_fuel_cost),
          actual_revenue: parseFloat(data.actual_revenue),
          actual_time_hours: data.actual_time_hours ? parseFloat(data.actual_time_hours) : null,
          trip_date: data.trip_date,
          notes: data.notes || null,
          context_tags: selectedTags,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error?.message || "Failed to log trip");
      }

      setResult(result.data);
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogAnother = () => {
    reset();
    setSelectedTags([]);
    setSuccess(false);
    setResult(null);
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-[#F3F4F6] flex items-center justify-center">
        <div className="animate-spin h-10 w-10 border-3 border-[#2563EB] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (success && result) {
    return (
      <div className="min-h-screen bg-[#F3F4F6] p-4">
        <div className="max-w-lg mx-auto">
          <div className="bg-white rounded-2xl p-8 shadow-lg border border-slate-100">
            <div className="text-center mb-6">
              <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">Trip Logged!</h2>
              <p className="text-slate-500 mt-2">Your trip data has been saved</p>
            </div>

            {/* Trip Summary */}
            <div className="bg-slate-50 rounded-xl p-4 mb-6">
              <h3 className="font-semibold text-slate-900 mb-3">Trip Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Route</span>
                  <span className="text-slate-900">{result.trip.miles} miles</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fuel Used</span>
                  <span className="text-slate-900">{result.trip.fuel_gallons} gal</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">MPG</span>
                  <span className="text-slate-900">{result.trip.mpg.toFixed(1)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Revenue</span>
                  <span className="text-green-600 font-medium">${result.trip.revenue.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fuel Cost</span>
                  <span className="text-red-600 font-medium">-${result.trip.fuel_cost.toFixed(2)}</span>
                </div>
                <div className="border-t border-slate-200 pt-2 mt-2 flex justify-between">
                  <span className="font-medium text-slate-700">Profit</span>
                  <span className={`font-bold ${result.trip.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    ${result.trip.profit.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Learning Status */}
            {result.learning && (
              <div className={`rounded-xl p-4 mb-6 ${
                result.learning.retrained
                  ? 'bg-purple-50 border border-purple-200'
                  : 'bg-blue-50 border border-blue-200'
              }`}>
                <div className="flex items-start gap-3">
                  <Brain className={`w-5 h-5 mt-0.5 ${
                    result.learning.retrained ? 'text-purple-600' : 'text-blue-600'
                  }`} />
                  <div>
                    <h4 className={`font-medium ${
                      result.learning.retrained ? 'text-purple-900' : 'text-blue-900'
                    }`}>
                      {result.learning.retrained ? 'AI Model Updated!' : 'Building Your Profile'}
                    </h4>
                    <p className={`text-sm mt-1 ${
                      result.learning.retrained ? 'text-purple-700' : 'text-blue-700'
                    }`}>
                      {result.learning.retrained
                        ? `Based on ${result.learning.trip_count} trips. Predictions improving!`
                        : result.learning.reason
                      }
                    </p>
                    {result.learning.improvement && (
                      <div className="flex items-center gap-1 mt-2">
                        <TrendingUp className="w-4 h-4 text-green-600" />
                        <span className="text-sm text-green-700">
                          {result.learning.improvement}% efficiency improvement
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Quality Score */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex-1 bg-slate-100 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${
                    result.quality.score >= 0.8 ? 'bg-green-500' :
                    result.quality.score >= 0.5 ? 'bg-amber-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${result.quality.score * 100}%` }}
                />
              </div>
              <span className="text-sm text-slate-600">
                Data Quality: {(result.quality.score * 100).toFixed(0)}%
              </span>
            </div>

            <div className="flex gap-3">
              <a
                href="/"
                className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-center font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4 inline mr-1" />
                Dashboard
              </a>
              <button
                onClick={handleLogAnother}
                className="flex-1 py-3 px-4 rounded-xl bg-[#2563EB] text-white font-medium hover:bg-[#1D4ED8] transition-colors"
              >
                Log Another Trip
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F4F6] p-4 pb-24">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <a href="/" className="p-2 hover:bg-slate-200 rounded-lg transition-colors">
            <ChevronLeft className="w-5 h-5 text-slate-600" />
          </a>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Log a Trip</h1>
            <p className="text-sm text-slate-500">Train AI with your actual trip data</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Truck Selection */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
              <Truck className="w-4 h-4 text-[#2563EB]" />
              Select Truck *
            </label>
            <select
              {...register("truck_id", { required: "Please select a truck" })}
              className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none bg-white"
            >
              <option value="">Choose a truck...</option>
              {trucks.map((truck) => (
                <option key={truck.id} value={truck.id}>
                  {truck.nickname} {truck.make && truck.model ? `(${truck.make} ${truck.model})` : ''}
                </option>
              ))}
            </select>
            {errors.truck_id && (
              <p className="text-sm text-red-500 mt-1">{errors.truck_id.message}</p>
            )}
          </div>

          {/* Route Info */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-3">
              <MapPin className="w-4 h-4 text-[#2563EB]" />
              Route Details
            </label>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Origin (e.g., Chicago, IL)"
                {...register("origin_address", { required: "Origin is required" })}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none"
              />
              <input
                type="text"
                placeholder="Destination (e.g., Dallas, TX)"
                {...register("destination_address", { required: "Destination is required" })}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Miles"
                    {...register("route_miles", { required: "Miles required", min: 1 })}
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none"
                  />
                </div>
                <div className="relative">
                  <input
                    type="number"
                    placeholder="Load weight"
                    {...register("load_weight_lbs")}
                    className="w-full px-4 py-3 pr-12 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">lbs</span>
                </div>
              </div>
            </div>
          </div>

          {/* Fuel Info */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-3">
              <Fuel className="w-4 h-4 text-amber-500" />
              Fuel Used
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  placeholder="Gallons"
                  {...register("actual_fuel_gallons", { required: "Required", min: 0.1 })}
                  className="w-full px-4 py-3 pr-12 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">gal</span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Total cost"
                  {...register("actual_fuel_cost", { required: "Required", min: 0.01 })}
                  className="w-full pl-7 pr-4 py-3 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none"
                />
              </div>
            </div>
            {estimatedMpg && (
              <p className="text-xs text-slate-500 mt-2">
                Calculated MPG: <span className="font-medium text-slate-700">{estimatedMpg}</span>
              </p>
            )}
          </div>

          {/* Revenue */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
              <DollarSign className="w-4 h-4 text-green-500" />
              Revenue Received *
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">$</span>
              <input
                type="number"
                step="0.01"
                placeholder="Total revenue from this load"
                {...register("actual_revenue", { required: "Revenue required", min: 1 })}
                className="w-full pl-8 pr-4 py-3 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none"
              />
            </div>
            {estimatedProfit !== null && (
              <div className="mt-3 p-3 bg-slate-50 rounded-lg flex items-center justify-between">
                <span className="text-sm text-slate-600">Estimated Profit</span>
                <span className={`font-bold ${estimatedProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ${estimatedProfit.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {/* Time & Date */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                  <Clock className="w-4 h-4 text-blue-500" />
                  Trip Hours
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Total hours"
                  {...register("actual_time_hours")}
                  className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                  <Calendar className="w-4 h-4 text-purple-500" />
                  Trip Date
                </label>
                <input
                  type="date"
                  {...register("trip_date")}
                  className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Context Tags */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-3">
              <Tag className="w-4 h-4 text-purple-500" />
              Trip Conditions (optional)
            </label>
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
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
              <FileText className="w-4 h-4 text-slate-500" />
              Notes (optional)
            </label>
            <textarea
              placeholder="Any details about this trip..."
              rows={3}
              {...register("notes")}
              className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none resize-none"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 px-4 rounded-xl bg-[#2563EB] text-white font-medium shadow-lg shadow-blue-500/30 hover:bg-[#1D4ED8] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Saving Trip...
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                Log This Trip
              </>
            )}
          </button>

          <p className="text-center text-xs text-slate-500 mt-2">
            This data helps TrukIQ learn your driving patterns for more accurate predictions
          </p>
        </form>
      </div>
    </div>
  );
}

export default MainComponent;
