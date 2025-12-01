/**
 * AI Onboarding Flow Component
 * Story 6.10: Onboarding Flow
 *
 * Multi-step onboarding for AI features:
 * - Equipment setup
 * - Cost configuration
 * - Route preferences
 * - Feature tour
 */

import { useState } from "react";
import {
  Truck,
  DollarSign,
  MapPin,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";

const STEPS = [
  {
    id: "welcome",
    title: "Welcome to TrukIQ AI",
    description: "Let's set up your personalized AI predictions",
  },
  {
    id: "equipment",
    title: "Your Equipment",
    description: "Tell us about your truck",
    icon: Truck,
  },
  {
    id: "costs",
    title: "Operating Costs",
    description: "Configure your cost structure",
    icon: DollarSign,
  },
  {
    id: "routes",
    title: "Route Preferences",
    description: "Where do you like to run?",
    icon: MapPin,
  },
  {
    id: "complete",
    title: "You're All Set!",
    description: "AI is ready to help you",
    icon: Sparkles,
  },
];

export function AIOnboardingFlow({ onComplete, onSkip }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    equipment: {
      truck_class: "Class 8",
      equipment_type: "Dry Van",
      avg_mpg: "",
    },
    costs: {
      fuel_price_per_gallon: "",
      cost_per_mile: "",
    },
    routes: {
      home_base: "",
      max_deadhead_miles: "",
    },
  });

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleInputChange = (section, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const handleComplete = async () => {
    setIsSubmitting(true);

    try {
      // Save equipment settings
      await fetch("/api/ai/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "equipment", ...formData.equipment }),
      });

      // Save cost settings
      await fetch("/api/ai/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "costs", ...formData.costs }),
      });

      // Save route settings
      await fetch("/api/ai/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "routes", ...formData.routes }),
      });

      // Mark onboarding as complete
      await fetch("/api/ai/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "onboarding", completed: true }),
      });

      toast.success("AI setup complete!");
      onComplete?.();
    } catch (error) {
      toast.error("Failed to save settings");
      console.error("Onboarding error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const step = STEPS[currentStep];
  const progress = ((currentStep + 1) / STEPS.length) * 100;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
        {/* Progress Bar */}
        <div className="h-1 bg-slate-100">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-800">{step.title}</h2>
              <p className="text-sm text-slate-500">{step.description}</p>
            </div>
            {step.icon && (
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <step.icon className="w-5 h-5 text-blue-600" />
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {step.id === "welcome" && <WelcomeStep />}
          {step.id === "equipment" && (
            <EquipmentStep
              data={formData.equipment}
              onChange={(field, value) => handleInputChange("equipment", field, value)}
            />
          )}
          {step.id === "costs" && (
            <CostsStep
              data={formData.costs}
              onChange={(field, value) => handleInputChange("costs", field, value)}
            />
          )}
          {step.id === "routes" && (
            <RoutesStep
              data={formData.routes}
              onChange={(field, value) => handleInputChange("routes", field, value)}
            />
          )}
          {step.id === "complete" && <CompleteStep />}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <div>
            {currentStep > 0 && currentStep < STEPS.length - 1 && (
              <button
                onClick={handleBack}
                className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-slate-800"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {currentStep === 0 && (
              <button
                onClick={onSkip}
                className="px-4 py-2 text-slate-500 hover:text-slate-700"
              >
                Skip for now
              </button>
            )}

            {currentStep < STEPS.length - 1 ? (
              <button
                onClick={handleNext}
                className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {currentStep === 0 ? "Get Started" : "Continue"}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleComplete}
                disabled={isSubmitting}
                className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                Start Using AI
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Welcome Step
 */
function WelcomeStep() {
  const features = [
    { icon: Sparkles, text: "AI-powered load profit predictions" },
    { icon: MapPin, text: "Personalized route recommendations" },
    { icon: DollarSign, text: "Cost optimization insights" },
    { icon: Truck, text: "Network intelligence from drivers" },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mx-auto mb-4">
          <Sparkles className="w-8 h-8 text-white" />
        </div>
        <p className="text-slate-600">
          TrukIQ AI learns from your driving patterns to provide personalized predictions
          and recommendations.
        </p>
      </div>

      <div className="space-y-3">
        {features.map((feature, index) => (
          <div
            key={index}
            className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg"
          >
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
              <feature.icon className="w-4 h-4 text-blue-600" />
            </div>
            <span className="text-sm text-slate-700">{feature.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Equipment Step
 */
function EquipmentStep({ data, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Truck Class
        </label>
        <select
          value={data.truck_class}
          onChange={(e) => onChange("truck_class", e.target.value)}
          className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="Class 8">Class 8 (Over 33,000 lbs)</option>
          <option value="Class 7">Class 7 (26,001-33,000 lbs)</option>
          <option value="Class 6">Class 6 (19,501-26,000 lbs)</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Equipment Type
        </label>
        <select
          value={data.equipment_type}
          onChange={(e) => onChange("equipment_type", e.target.value)}
          className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="Dry Van">Dry Van</option>
          <option value="Reefer">Reefer</option>
          <option value="Flatbed">Flatbed</option>
          <option value="Tanker">Tanker</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Average MPG (optional)
        </label>
        <input
          type="number"
          step="0.1"
          value={data.avg_mpg}
          onChange={(e) => onChange("avg_mpg", e.target.value)}
          placeholder="e.g., 6.5"
          className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="text-xs text-slate-400 mt-1">
          AI will learn your actual MPG from completed trips
        </p>
      </div>
    </div>
  );
}

/**
 * Costs Step
 */
function CostsStep({ data, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Fuel Price ($/gallon)
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
          <input
            type="number"
            step="0.01"
            value={data.fuel_price_per_gallon}
            onChange={(e) => onChange("fuel_price_per_gallon", e.target.value)}
            placeholder="4.50"
            className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Operating Cost ($/mile)
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
          <input
            type="number"
            step="0.01"
            value={data.cost_per_mile}
            onChange={(e) => onChange("cost_per_mile", e.target.value)}
            placeholder="1.75"
            className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Include fuel, maintenance, insurance, driver pay
        </p>
      </div>

      <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
        <p className="text-sm text-blue-700">
          💡 You can fine-tune these costs later in Settings
        </p>
      </div>
    </div>
  );
}

/**
 * Routes Step
 */
function RoutesStep({ data, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Home Base Location
        </label>
        <input
          type="text"
          value={data.home_base}
          onChange={(e) => onChange("home_base", e.target.value)}
          placeholder="e.g., Dallas, TX"
          className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="text-xs text-slate-400 mt-1">
          AI will prioritize loads that bring you back home
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Max Deadhead Miles
        </label>
        <input
          type="number"
          value={data.max_deadhead_miles}
          onChange={(e) => onChange("max_deadhead_miles", e.target.value)}
          placeholder="150"
          className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="text-xs text-slate-400 mt-1">
          Maximum empty miles you're willing to drive to pick up a load
        </p>
      </div>
    </div>
  );
}

/**
 * Complete Step
 */
function CompleteStep() {
  return (
    <div className="text-center space-y-4">
      <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
        <Check className="w-8 h-8 text-green-600" />
      </div>

      <div>
        <h3 className="text-lg font-semibold text-slate-800">AI Setup Complete!</h3>
        <p className="text-sm text-slate-500 mt-1">
          Your personalized predictions are ready
        </p>
      </div>

      <div className="space-y-2 text-left">
        <p className="text-sm font-medium text-slate-700">What you can do now:</p>
        <div className="space-y-2">
          <NextAction
            icon={<Sparkles className="w-4 h-4" />}
            title="Analyze a Load"
            description="Get profit predictions for any load"
          />
          <NextAction
            icon={<MapPin className="w-4 h-4" />}
            title="Browse Your Feed"
            description="See personalized load recommendations"
          />
          <NextAction
            icon={<Truck className="w-4 h-4" />}
            title="Complete a Trip"
            description="Log actual results to improve AI accuracy"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Next Action Item
 */
function NextAction({ icon, title, description }) {
  return (
    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium text-slate-700">{title}</p>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-400" />
    </div>
  );
}

export default AIOnboardingFlow;
