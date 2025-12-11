import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import useUser from "@/utils/useUser";
import {
  Check,
  Truck,
  Gauge,
  Fuel,
  MapPin,
  Building2,
  DollarSign,
  ChevronRight,
  ChevronLeft,
  Users,
  Loader2,
} from "lucide-react";

const OPERATION_TYPES = [
  { id: "owner_operator", label: "Owner Operator", desc: "Single truck operation" },
  { id: "small_fleet", label: "Small Fleet", desc: "2-10 trucks" },
  { id: "medium_fleet", label: "Medium Fleet", desc: "11-50 trucks" },
  { id: "enterprise", label: "Enterprise", desc: "50+ trucks" },
];

const TRUCK_TYPES = [
  { id: "dry_van", label: "Dry Van" },
  { id: "reefer", label: "Reefer" },
  { id: "flatbed", label: "Flatbed" },
  { id: "tanker", label: "Tanker" },
  { id: "sleeper", label: "Sleeper Cab" },
  { id: "day_cab", label: "Day Cab" },
];

const TELEMATICS_PROVIDERS = [
  { id: "none", label: "None / Manual Entry", desc: "Log trips manually" },
  { id: "samsara", label: "Samsara", desc: "Connect later in settings" },
  { id: "motive", label: "Motive (KeepTruckin)", desc: "Connect later in settings" },
  { id: "geotab", label: "Geotab", desc: "Connect later in settings" },
];

const STEPS = [
  { id: 1, title: "Company", icon: Building2 },
  { id: 2, title: "First Truck", icon: Truck },
  { id: 3, title: "Costs", icon: DollarSign },
  { id: 4, title: "Routes", icon: MapPin },
];

function MainComponent() {
  const navigate = useNavigate();
  const { data: user, loading: userLoading } = useUser();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    // Step 1: Company
    companyName: "",
    fleetSize: 1,
    operationType: "owner_operator",
    // Step 2: First Truck
    truckNickname: "",
    truckMake: "",
    truckModel: "",
    truckYear: new Date().getFullYear(),
    truckType: "dry_van",
    avgMpg: "",
    telematicsProvider: "none",
    // Step 3: Costs
    fuelPricePerGallon: "3.50",
    costPerMile: "",
    driverPayPerMile: "",
    insurancePerMile: "",
    maintenancePerMile: "",
    // Step 4: Routes
    homeBaseCity: "",
    homeBaseState: "",
    maxDeadheadMiles: "100",
    preferredCorridors: [],
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const pendingCompanyName = localStorage.getItem("pendingCompanyName");
      if (pendingCompanyName && !formData.companyName) {
        setFormData((prev) => ({ ...prev, companyName: pendingCompanyName }));
      }
    }
  }, []);

  const updateFormData = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.companyName.trim().length > 0;
      case 2:
        return formData.truckNickname.trim().length > 0;
      case 3:
        return parseFloat(formData.fuelPricePerGallon) > 0;
      case 4:
        return formData.homeBaseCity.trim().length > 0;
      default:
        return true;
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    try {
      // Submit onboarding data
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: formData.companyName,
          fleetSize: formData.fleetSize,
          operationType: formData.operationType,
          firstTruck: {
            nickname: formData.truckNickname,
            make: formData.truckMake,
            model: formData.truckModel,
            year: formData.truckYear,
            type: formData.truckType,
            avg_mpg: formData.avgMpg ? parseFloat(formData.avgMpg) : null,
            telematics_provider: formData.telematicsProvider,
          },
          costs: {
            fuel_price_per_gallon: parseFloat(formData.fuelPricePerGallon),
            cost_per_mile: formData.costPerMile ? parseFloat(formData.costPerMile) : null,
            driver_pay_per_mile: formData.driverPayPerMile ? parseFloat(formData.driverPayPerMile) : null,
            insurance_per_mile: formData.insurancePerMile ? parseFloat(formData.insurancePerMile) : null,
            maintenance_per_mile: formData.maintenancePerMile ? parseFloat(formData.maintenancePerMile) : null,
          },
          routes: {
            home_base_city: formData.homeBaseCity,
            home_base_state: formData.homeBaseState,
            max_deadhead_miles: parseInt(formData.maxDeadheadMiles) || 100,
            preferred_corridors: formData.preferredCorridors,
          },
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const errorMessage = data.error || data.details || `Failed to complete onboarding (${response.status})`;
        throw new Error(errorMessage);
      }

      localStorage.removeItem("pendingCompanyName");
      setSuccess(true);

      // Use React Router navigation for better UX
      setTimeout(() => {
        navigate("/", { replace: true });
      }, 2000);
    } catch (error) {
      console.error("Onboarding error:", error);
      setError(error.message || "Failed to complete onboarding. Please try again.");
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit();
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  if (userLoading) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-[#F3F4F6]">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin h-10 w-10 border-3 border-[#2563EB] border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-slate-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-[#F3F4F6]">
        <Header />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center bg-white rounded-2xl p-10 shadow-[0_10px_30px_rgba(15,23,42,0.12)] border border-slate-100">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
              <Check className="h-10 w-10 text-green-600" strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Welcome to TrukIQ!</h1>
            <p className="text-slate-500">
              Your account is ready. Redirecting to your dashboard...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F3F4F6]">
      <Header />

      {/* Progress Steps */}
      <div className="bg-white border-b border-slate-200 px-4 py-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;

              return (
                <div key={step.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                        isCompleted
                          ? "bg-green-500 text-white"
                          : isActive
                          ? "bg-[#2563EB] text-white"
                          : "bg-slate-200 text-slate-400"
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-5 h-5" />
                      ) : (
                        <Icon className="w-5 h-5" />
                      )}
                    </div>
                    <span
                      className={`mt-1 text-xs font-medium ${
                        isActive ? "text-[#2563EB]" : "text-slate-400"
                      }`}
                    >
                      {step.title}
                    </span>
                  </div>
                  {index < STEPS.length - 1 && (
                    <div
                      className={`w-12 md:w-20 h-0.5 mx-2 ${
                        currentStep > step.id ? "bg-green-500" : "bg-slate-200"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Form Content */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-white rounded-2xl p-8 shadow-[0_10px_30px_rgba(15,23,42,0.12)] border border-slate-100">
          {currentStep === 1 && (
            <Step1Company formData={formData} updateFormData={updateFormData} />
          )}
          {currentStep === 2 && (
            <Step2Truck formData={formData} updateFormData={updateFormData} />
          )}
          {currentStep === 3 && (
            <Step3Costs formData={formData} updateFormData={updateFormData} />
          )}
          {currentStep === 4 && (
            <Step4Routes formData={formData} updateFormData={updateFormData} />
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-sm text-red-800 font-medium">Error: {error}</p>
              <p className="text-xs text-red-600 mt-1">Please check your connection and try again.</p>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex gap-3 mt-8">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={prevStep}
                disabled={loading}
                className="flex-1 rounded-xl bg-slate-100 px-4 py-3.5 text-base font-medium text-slate-700 transition-all hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5 inline mr-1" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={nextStep}
              disabled={loading || !canProceed()}
              className="flex-1 rounded-xl bg-[#2563EB] px-4 py-3.5 text-base font-medium text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] transition-all hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 inline mr-1 animate-spin" />
                  Setting up...
                </>
              ) : currentStep === 4 ? (
                "Complete Setup"
              ) : (
                <>
                  Next
                  <ChevronRight className="w-5 h-5 inline ml-1" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <footer className="py-4 text-center text-sm text-slate-500">
        <p>&copy; {new Date().getFullYear()} TrukIQ. All rights reserved.</p>
      </footer>
    </div>
  );
}

function Header() {
  return (
    <header className="bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E3A8A] px-6 py-4 shadow-[0_4px_20px_rgba(37,99,235,0.3)]">
      <div className="max-w-7xl mx-auto flex items-center">
        <img
          src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
          alt="TrukIQ Logo"
          className="w-12 h-12"
        />
        <span className="ml-3 text-xl font-bold text-white">TrukIQ</span>
      </div>
    </header>
  );
}

function Step1Company({ formData, updateFormData }) {
  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-[#2563EB]/10 flex items-center justify-center">
          <Building2 className="w-8 h-8 text-[#2563EB]" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Tell us about your business</h2>
        <p className="mt-2 text-sm text-slate-500">
          This helps us personalize your experience
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Company Name *
          </label>
          <input
            type="text"
            value={formData.companyName}
            onChange={(e) => updateFormData("companyName", e.target.value)}
            placeholder="Enter your company name"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Fleet Size
          </label>
          <input
            type="number"
            min="1"
            value={formData.fleetSize}
            onChange={(e) => updateFormData("fleetSize", parseInt(e.target.value) || 1)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Operation Type
          </label>
          <div className="grid grid-cols-2 gap-3">
            {OPERATION_TYPES.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => updateFormData("operationType", type.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  formData.operationType === type.id
                    ? "border-[#2563EB] bg-[#2563EB]/5 ring-2 ring-[#2563EB]/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="font-medium text-sm text-slate-900">{type.label}</div>
                <div className="text-xs text-slate-500">{type.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Step2Truck({ formData, updateFormData }) {
  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-[#2563EB]/10 flex items-center justify-center">
          <Truck className="w-8 h-8 text-[#2563EB]" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Add your first truck</h2>
        <p className="mt-2 text-sm text-slate-500">
          You can add more trucks later in your fleet settings
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Truck Nickname *
          </label>
          <input
            type="text"
            value={formData.truckNickname}
            onChange={(e) => updateFormData("truckNickname", e.target.value)}
            placeholder="e.g., Big Blue, Unit 101"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Make</label>
            <input
              type="text"
              value={formData.truckMake}
              onChange={(e) => updateFormData("truckMake", e.target.value)}
              placeholder="e.g., Peterbilt"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Model</label>
            <input
              type="text"
              value={formData.truckModel}
              onChange={(e) => updateFormData("truckModel", e.target.value)}
              placeholder="e.g., 579"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Year</label>
            <input
              type="number"
              min="1990"
              max={new Date().getFullYear() + 1}
              value={formData.truckYear}
              onChange={(e) => updateFormData("truckYear", parseInt(e.target.value))}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Avg MPG</label>
            <input
              type="number"
              step="0.1"
              value={formData.avgMpg}
              onChange={(e) => updateFormData("avgMpg", e.target.value)}
              placeholder="e.g., 6.5"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">Truck Type</label>
          <div className="grid grid-cols-3 gap-2">
            {TRUCK_TYPES.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => updateFormData("truckType", type.id)}
                className={`p-2.5 rounded-lg border text-sm font-medium transition-all ${
                  formData.truckType === type.id
                    ? "border-[#2563EB] bg-[#2563EB]/5 text-[#2563EB]"
                    : "border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Telematics/ELD Provider
          </label>
          <div className="space-y-2">
            {TELEMATICS_PROVIDERS.map((provider) => (
              <button
                key={provider.id}
                type="button"
                onClick={() => updateFormData("telematicsProvider", provider.id)}
                className={`w-full p-3 rounded-xl border text-left transition-all ${
                  formData.telematicsProvider === provider.id
                    ? "border-[#2563EB] bg-[#2563EB]/5 ring-2 ring-[#2563EB]/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="font-medium text-sm text-slate-900">{provider.label}</div>
                <div className="text-xs text-slate-500">{provider.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Step3Costs({ formData, updateFormData }) {
  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-[#2563EB]/10 flex items-center justify-center">
          <DollarSign className="w-8 h-8 text-[#2563EB]" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Operating costs</h2>
        <p className="mt-2 text-sm text-slate-500">
          This helps calculate accurate profit predictions
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Current Fuel Price (per gallon) *
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">$</span>
            <input
              type="number"
              step="0.01"
              value={formData.fuelPricePerGallon}
              onChange={(e) => updateFormData("fuelPricePerGallon", e.target.value)}
              placeholder="3.50"
              className="w-full pl-8 pr-4 py-3 rounded-xl border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all"
            />
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
          <p className="text-sm font-medium text-slate-700 mb-3">
            Cost per mile breakdown (optional)
          </p>
          <p className="text-xs text-slate-500 mb-4">
            If you know your costs, enter them here for more accurate predictions
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs text-slate-600">Total $/mile</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={formData.costPerMile}
                  onChange={(e) => updateFormData("costPerMile", e.target.value)}
                  placeholder="1.50"
                  className="w-full pl-7 pr-3 py-2 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all text-sm"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-600">Driver pay/mile</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={formData.driverPayPerMile}
                  onChange={(e) => updateFormData("driverPayPerMile", e.target.value)}
                  placeholder="0.55"
                  className="w-full pl-7 pr-3 py-2 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all text-sm"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-600">Insurance/mile</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={formData.insurancePerMile}
                  onChange={(e) => updateFormData("insurancePerMile", e.target.value)}
                  placeholder="0.10"
                  className="w-full pl-7 pr-3 py-2 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all text-sm"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-600">Maintenance/mile</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={formData.maintenancePerMile}
                  onChange={(e) => updateFormData("maintenancePerMile", e.target.value)}
                  placeholder="0.15"
                  className="w-full pl-7 pr-3 py-2 rounded-lg border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Step4Routes({ formData, updateFormData }) {
  const US_STATES = [
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
    "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
    "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
    "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
    "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
  ];

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-[#2563EB]/10 flex items-center justify-center">
          <MapPin className="w-8 h-8 text-[#2563EB]" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Route preferences</h2>
        <p className="mt-2 text-sm text-slate-500">
          Help us find the best loads for your operation
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Home Base Location *
          </label>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <input
                type="text"
                value={formData.homeBaseCity}
                onChange={(e) => updateFormData("homeBaseCity", e.target.value)}
                placeholder="City"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all"
              />
            </div>
            <div>
              <select
                value={formData.homeBaseState}
                onChange={(e) => updateFormData("homeBaseState", e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-all bg-white"
              >
                <option value="">State</option>
                {US_STATES.map((state) => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Maximum Deadhead Miles
          </label>
          <p className="text-xs text-slate-500 mb-2">
            How far are you willing to drive empty to pick up a load?
          </p>
          <div className="grid grid-cols-4 gap-2">
            {["50", "100", "150", "200"].map((miles) => (
              <button
                key={miles}
                type="button"
                onClick={() => updateFormData("maxDeadheadMiles", miles)}
                className={`py-2.5 rounded-lg border text-sm font-medium transition-all ${
                  formData.maxDeadheadMiles === miles
                    ? "border-[#2563EB] bg-[#2563EB]/5 text-[#2563EB]"
                    : "border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                {miles} mi
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[#2563EB]/5 border border-[#2563EB]/20 rounded-xl p-5">
          <h3 className="font-semibold text-slate-900 mb-2">You're all set!</h3>
          <p className="text-sm text-slate-600">
            After setup, you can start analyzing loads or log your past trips to help TrukIQ
            learn your driving patterns for more accurate predictions.
          </p>
        </div>
      </div>
    </div>
  );
}

export default MainComponent;
