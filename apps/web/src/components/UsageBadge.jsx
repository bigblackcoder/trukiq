"use client";

import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function UsageBadge({ usageCount, limit, isPro, className }) {
  if (isPro) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-100 to-yellow-100 px-3 py-1 text-xs font-medium text-amber-700",
          className
        )}
      >
        <Sparkles className="h-3 w-3" />
        Pro
      </div>
    );
  }

  const remaining = Math.max(0, limit - usageCount);
  const isLow = remaining <= 1;
  const isEmpty = remaining === 0;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
        isEmpty
          ? "bg-red-100 text-red-700"
          : isLow
            ? "bg-amber-100 text-amber-700"
            : "bg-slate-100 text-slate-600",
        className
      )}
    >
      <Sparkles className="h-3 w-3" />
      {isEmpty ? (
        <span>No analyses left</span>
      ) : (
        <span>
          {remaining}/{limit} analyses left
        </span>
      )}
    </div>
  );
}

export default UsageBadge;
