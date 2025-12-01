/**
 * Personal Benchmarks Card Component
 * Story 6.6: Personal Benchmarks Card
 *
 * Compares user metrics to network averages:
 * - MPG comparison
 * - Rate per mile
 * - Average profit
 * - Visual benchmarking
 */

import {
  Users,
  User,
  Fuel,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
} from "lucide-react";

export function PersonalBenchmarksCard({ benchmarks, isLoading }) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-[12px] p-6 shadow-sm border animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/3 mb-4"></div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-slate-100 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!benchmarks) {
    return (
      <div className="bg-white rounded-[12px] p-6 shadow-sm border">
        <div className="text-center py-8 text-slate-400">
          <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Not enough data for benchmarks</p>
        </div>
      </div>
    );
  }

  const mpgComparison = benchmarks.user_mpg && benchmarks.network_mpg
    ? ((benchmarks.user_mpg - benchmarks.network_mpg) / benchmarks.network_mpg) * 100
    : 0;

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-slate-800">
              Your Performance vs Network
            </h3>
            <p className="text-xs text-slate-500">
              Based on {benchmarks.trip_count} completed trips
            </p>
          </div>
        </div>
      </div>

      {/* Benchmarks */}
      <div className="p-6 space-y-5">
        {/* MPG Comparison */}
        <BenchmarkRow
          icon={<Fuel className="w-4 h-4" />}
          label="Fuel Efficiency"
          userValue={benchmarks.user_mpg?.toFixed(1)}
          networkValue={benchmarks.network_mpg?.toFixed(1)}
          unit="mpg"
          difference={mpgComparison}
          higherIsBetter={true}
        />

        {/* Average $/Mile */}
        <BenchmarkRow
          icon={<DollarSign className="w-4 h-4" />}
          label="Average Rate"
          userValue={benchmarks.user_rpm?.toFixed(2)}
          networkValue="2.50"
          unit="$/mi"
          difference={benchmarks.user_rpm ? ((benchmarks.user_rpm - 2.5) / 2.5) * 100 : 0}
          higherIsBetter={true}
        />

        {/* Average Profit */}
        <BenchmarkRow
          icon={<TrendingUp className="w-4 h-4" />}
          label="Avg Profit/Trip"
          userValue={`$${benchmarks.user_avg_profit?.toFixed(0) || 0}`}
          networkValue="$350"
          difference={benchmarks.user_avg_profit ? ((benchmarks.user_avg_profit - 350) / 350) * 100 : 0}
          higherIsBetter={true}
          showUnit={false}
        />
      </div>

      {/* Summary */}
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-50 to-purple-50 border-t border-indigo-100">
        <PerformanceSummary benchmarks={benchmarks} mpgComparison={mpgComparison} />
      </div>
    </div>
  );
}

/**
 * Benchmark Row
 */
function BenchmarkRow({
  icon,
  label,
  userValue,
  networkValue,
  unit = "",
  difference,
  higherIsBetter,
  showUnit = true,
}) {
  const isBetter = higherIsBetter ? difference > 0 : difference < 0;
  const isNeutral = Math.abs(difference) < 2;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
            {icon}
          </div>
          <span className="text-sm text-slate-600">{label}</span>
        </div>
        <DifferenceBadge difference={difference} isBetter={isBetter} isNeutral={isNeutral} />
      </div>

      {/* Comparison Bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <User className="w-3 h-3 text-blue-500" />
            <span className="text-xs text-slate-500">You</span>
          </div>
          <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`absolute left-0 top-0 h-full rounded-full ${
                isBetter ? "bg-green-500" : isNeutral ? "bg-blue-500" : "bg-amber-500"
              }`}
              style={{ width: `${Math.min(100, (parseFloat(userValue) / parseFloat(networkValue)) * 50)}%` }}
            />
          </div>
          <span className="text-sm font-medium text-slate-700 mt-1 block">
            {userValue}{showUnit ? ` ${unit}` : ""}
          </span>
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-3 h-3 text-slate-400" />
            <span className="text-xs text-slate-500">Network</span>
          </div>
          <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full bg-slate-300 rounded-full"
              style={{ width: "50%" }}
            />
          </div>
          <span className="text-sm font-medium text-slate-500 mt-1 block">
            {networkValue}{showUnit ? ` ${unit}` : ""}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Difference Badge
 */
function DifferenceBadge({ difference, isBetter, isNeutral }) {
  if (isNeutral) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
        <Minus className="w-3 h-3" />
        On Par
      </span>
    );
  }

  if (isBetter) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-medium">
        <TrendingUp className="w-3 h-3" />
        +{Math.abs(difference).toFixed(0)}%
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
      <TrendingDown className="w-3 h-3" />
      -{Math.abs(difference).toFixed(0)}%
    </span>
  );
}

/**
 * Performance Summary
 */
function PerformanceSummary({ benchmarks, mpgComparison }) {
  const metrics = [
    { good: mpgComparison >= 0, label: "MPG" },
    { good: benchmarks.user_rpm >= 2.5, label: "Rate" },
    { good: benchmarks.user_avg_profit >= 350, label: "Profit" },
  ];

  const goodCount = metrics.filter((m) => m.good).length;

  let message, color;
  if (goodCount === 3) {
    message = "Outstanding! You're outperforming network averages";
    color = "text-green-700";
  } else if (goodCount >= 2) {
    message = "Good performance! Room to improve in some areas";
    color = "text-blue-700";
  } else if (goodCount === 1) {
    message = "Keep going! Focus on areas below network average";
    color = "text-amber-700";
  } else {
    message = "Review your metrics - AI can help optimize";
    color = "text-slate-600";
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex -space-x-1">
        {metrics.map((m, i) => (
          <div
            key={i}
            className={`w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-xs font-bold ${
              m.good ? "bg-green-500 text-white" : "bg-slate-300 text-slate-600"
            }`}
          >
            {m.good ? "✓" : "-"}
          </div>
        ))}
      </div>
      <p className={`text-sm font-medium ${color}`}>{message}</p>
    </div>
  );
}

export default PersonalBenchmarksCard;
