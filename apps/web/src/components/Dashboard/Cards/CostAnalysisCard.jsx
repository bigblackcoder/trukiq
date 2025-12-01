import { DollarSign } from "lucide-react";
import { DropdownMenu } from "./DropdownMenu";

// Default values when data is missing
const DEFAULT_COST_ANALYSIS = {
  monthly_fuel_budget: 5000,
  potential_monthly_savings: 320,
};

const DEFAULT_EFFICIENCY = {
  speed_impact: "Maintaining 62 mph saves ~$180/month vs 70 mph",
  weight_impact: "Optimal load distribution improves MPG by 3%",
};

export function CostAnalysisCard({
  fuelData,
  activeDropdown,
  onDropdownClick,
}) {
  const costAnalysis = fuelData?.cost_analysis || DEFAULT_COST_ANALYSIS;
  const efficiency = fuelData?.efficiency_analysis || DEFAULT_EFFICIENCY;

  return (
    <article className="bg-white rounded-[12px] md:rounded-[14px] p-6 shadow-sm border border-transparent">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide flex items-center">
          <DollarSign className="w-3 h-3 mr-1" />
          Cost Analysis
        </h3>
        <DropdownMenu
          cardId="cost-analysis"
          activeDropdown={activeDropdown}
          onDropdownClick={onDropdownClick}
          options={[
            {
              label: "Monthly Report",
              action: () => console.log("Monthly report"),
            },
            {
              label: "Savings Opportunities",
              action: () => console.log("Savings"),
            },
            { label: "Budget Planning", action: () => console.log("Budget") },
          ]}
        />
      </div>

      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Monthly Budget:</span>
          <span className="font-medium text-slate-700">
            ${costAnalysis.monthly_fuel_budget?.toLocaleString() || "5,000"}
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Potential Savings:</span>
          <span className="font-medium text-green-600">
            ${costAnalysis.potential_monthly_savings?.toLocaleString() || "320"}
          </span>
        </div>

        <div className="text-xs text-slate-500 mt-3">
          {efficiency.speed_impact}
        </div>

        <div className="text-xs text-slate-500">{efficiency.weight_impact}</div>
      </div>
    </article>
  );
}
