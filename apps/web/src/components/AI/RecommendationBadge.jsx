/**
 * Recommendation Badge Component
 *
 * Visual badge showing AI recommendation: TAKE, PASS, or CONSIDER
 */

import { ThumbsUp, ThumbsDown, HelpCircle } from "lucide-react";

export function RecommendationBadge({ recommendation, size = "md" }) {
  const getConfig = () => {
    switch (recommendation) {
      case "TAKE":
        return {
          label: "Take This Load",
          shortLabel: "Take",
          icon: ThumbsUp,
          bgColor: "bg-green-100",
          textColor: "text-green-700",
          borderColor: "border-green-200",
          iconColor: "text-green-600",
        };
      case "PASS":
        return {
          label: "Pass on This Load",
          shortLabel: "Pass",
          icon: ThumbsDown,
          bgColor: "bg-red-100",
          textColor: "text-red-700",
          borderColor: "border-red-200",
          iconColor: "text-red-600",
        };
      case "CONSIDER":
      default:
        return {
          label: "Consider Carefully",
          shortLabel: "Consider",
          icon: HelpCircle,
          bgColor: "bg-amber-100",
          textColor: "text-amber-700",
          borderColor: "border-amber-200",
          iconColor: "text-amber-600",
        };
    }
  };

  const config = getConfig();
  const Icon = config.icon;

  const sizeClasses = {
    sm: {
      container: "px-2 py-1 gap-1",
      icon: "w-3 h-3",
      text: "text-xs",
    },
    md: {
      container: "px-3 py-1.5 gap-1.5",
      icon: "w-4 h-4",
      text: "text-sm",
    },
    lg: {
      container: "px-4 py-2 gap-2",
      icon: "w-5 h-5",
      text: "text-base",
    },
  };

  const sizeConfig = sizeClasses[size] || sizeClasses.md;

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium border ${config.bgColor} ${config.textColor} ${config.borderColor} ${sizeConfig.container}`}
    >
      <Icon className={`${sizeConfig.icon} ${config.iconColor}`} />
      <span className={sizeConfig.text}>
        {size === "sm" ? config.shortLabel : config.label}
      </span>
    </span>
  );
}

export default RecommendationBadge;
