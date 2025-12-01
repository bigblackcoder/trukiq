/**
 * Goal Setting Card Component
 * Story 6.7: Goal Setting Component
 *
 * Displays and manages user goals:
 * - Progress towards goals
 * - Edit goal targets
 * - Goal completion celebration
 */

import { useState } from "react";
import {
  Target,
  Plus,
  Edit2,
  Check,
  X,
  Trophy,
  DollarSign,
  Truck,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

const GOAL_ICONS = {
  monthly_profit: DollarSign,
  trips_per_week: Truck,
  avg_rpm: TrendingUp,
  default: Target,
};

export function GoalSettingCard({ goals = [], isLoading, onGoalUpdate }) {
  const [editingGoal, setEditingGoal] = useState(null);
  const [editValue, setEditValue] = useState("");

  const handleEditStart = (goal) => {
    setEditingGoal(goal.id);
    setEditValue(goal.target.toString());
  };

  const handleEditSave = async (goal) => {
    const newTarget = parseFloat(editValue);

    if (isNaN(newTarget) || newTarget <= 0) {
      toast.error("Please enter a valid target");
      return;
    }

    try {
      const response = await fetch("/api/ai/insights/goals", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal_id: goal.id,
          target: newTarget,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Goal updated!");
        onGoalUpdate?.(data.data);
      } else {
        toast.error("Failed to update goal");
      }
    } catch (error) {
      toast.error("Error updating goal");
    }

    setEditingGoal(null);
    setEditValue("");
  };

  const handleEditCancel = () => {
    setEditingGoal(null);
    setEditValue("");
  };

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

  return (
    <div className="bg-white rounded-[12px] shadow-sm border overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
              <Target className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-slate-800">
                Your Goals
              </h3>
              <p className="text-xs text-slate-500">
                Track your progress
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Goals List */}
      <div className="divide-y divide-slate-100">
        {goals.length === 0 ? (
          <div className="px-6 py-8 text-center text-slate-400">
            <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No goals set yet</p>
            <button className="mt-2 text-blue-600 hover:text-blue-700 text-sm font-medium">
              Set your first goal →
            </button>
          </div>
        ) : (
          goals.map((goal) => (
            <GoalRow
              key={goal.id}
              goal={goal}
              isEditing={editingGoal === goal.id}
              editValue={editValue}
              setEditValue={setEditValue}
              onEditStart={() => handleEditStart(goal)}
              onEditSave={() => handleEditSave(goal)}
              onEditCancel={handleEditCancel}
            />
          ))
        )}
      </div>

      {/* Tips */}
      <div className="px-6 py-3 bg-amber-50 border-t border-amber-100">
        <p className="text-xs text-amber-700">
          💡 Tip: Set realistic goals based on your historical performance
        </p>
      </div>
    </div>
  );
}

/**
 * Goal Row
 */
function GoalRow({
  goal,
  isEditing,
  editValue,
  setEditValue,
  onEditStart,
  onEditSave,
  onEditCancel,
}) {
  const Icon = GOAL_ICONS[goal.id] || GOAL_ICONS.default;
  const progress = goal.target > 0 ? Math.min(100, (goal.current / goal.target) * 100) : 0;
  const isComplete = progress >= 100;

  const formatValue = (value, unit) => {
    if (unit === "$") return `$${value.toLocaleString()}`;
    if (unit === "$/mi") return `$${value.toFixed(2)}/mi`;
    return `${value} ${unit}`;
  };

  return (
    <div className="px-6 py-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center ${
              isComplete ? "bg-green-100" : "bg-slate-100"
            }`}
          >
            {isComplete ? (
              <Trophy className="w-4 h-4 text-green-600" />
            ) : (
              <Icon className="w-4 h-4 text-slate-500" />
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-slate-700">{goal.name}</p>
            <p className="text-xs text-slate-400">Per {goal.period}</p>
          </div>
        </div>

        {isEditing ? (
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="w-20 px-2 py-1 text-sm border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <button
              onClick={onEditSave}
              className="p-1 text-green-600 hover:bg-green-50 rounded"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              onClick={onEditCancel}
              className="p-1 text-slate-400 hover:bg-slate-100 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onEditStart}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              isComplete
                ? "bg-green-500"
                : progress >= 75
                ? "bg-blue-500"
                : progress >= 50
                ? "bg-amber-500"
                : "bg-slate-300"
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">
            {formatValue(goal.current, goal.unit)}
          </span>
          <span className={isComplete ? "text-green-600 font-medium" : "text-slate-400"}>
            {isComplete ? "Complete!" : `Target: ${formatValue(goal.target, goal.unit)}`}
          </span>
        </div>
      </div>

      {/* Celebration for completed goals */}
      {isComplete && (
        <div className="mt-2 flex items-center gap-2 px-2 py-1 bg-green-50 rounded text-green-700 text-xs">
          <Trophy className="w-3 h-3" />
          <span>Goal achieved! Great work!</span>
        </div>
      )}
    </div>
  );
}

export default GoalSettingCard;
