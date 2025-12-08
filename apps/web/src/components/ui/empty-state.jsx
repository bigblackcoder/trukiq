"use client";

import { Button } from "./button";
import { cn } from "@/lib/utils";

/**
 * EmptyState Component
 * 
 * A consistent empty state component for use across the app.
 * Provides icon, title, description, and optional action buttons.
 * 
 * @param {Object} props
 * @param {React.ComponentType} props.icon - Icon component from lucide-react
 * @param {string} props.title - Main title text
 * @param {string} [props.description] - Subtitle/description text
 * @param {Object} [props.action] - Primary action button { label, href?, onClick?, variant? }
 * @param {Object} [props.secondaryAction] - Secondary action button { label, href?, onClick? }
 * @param {string} [props.className] - Custom className for container
 * @param {"sm"|"md"|"lg"} [props.size="md"] - Size variant
 * 
 * @example
 * <EmptyState
 *   icon={Truck}
 *   title="No trucks yet"
 *   description="Add your first truck to get started"
 *   action={{ label: "Add Truck", href: "/fleet?add=true" }}
 * />
 */
export function EmptyState(props) {
  const {
    icon: Icon,
    title,
    description,
    action,
    secondaryAction,
    className,
    size = "md",
  } = props;
  const sizeClasses = {
    sm: "p-6",
    md: "p-8",
    lg: "p-12",
  };

  const iconSizes = {
    sm: "w-12 h-12",
    md: "w-16 h-16",
    lg: "w-20 h-20",
  };

  const iconInnerSizes = {
    sm: "w-6 h-6",
    md: "w-8 h-8",
    lg: "w-10 h-10",
  };

  return (
    <div
      className={cn(
        "bg-white rounded-[12px] shadow-sm border text-center",
        sizeClasses[size],
        className
      )}
    >
      {Icon && (
        <div
          className={cn(
            "rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4",
            iconSizes[size]
          )}
        >
          <Icon className={cn("text-slate-300 dark:text-slate-600", iconInnerSizes[size])} />
        </div>
      )}
      <p
        className={cn(
          "font-medium text-slate-600 dark:text-slate-300",
          size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg"
        )}
      >
        {title}
      </p>
      {description && (
        <p
          className={cn(
            "text-slate-400 dark:text-slate-500 mt-1",
            size === "sm" ? "text-xs" : "text-sm"
          )}
        >
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className="flex items-center justify-center gap-3 mt-6">
          {action && (
            <>
              {action.href ? (
                <Button
                  asChild
                  variant={action.variant || "default"}
                  size={size === "sm" ? "sm" : "default"}
                >
                  <a href={action.href}>{action.label}</a>
                </Button>
              ) : (
                <Button
                  onClick={action.onClick}
                  variant={action.variant || "default"}
                  size={size === "sm" ? "sm" : "default"}
                >
                  {action.label}
                </Button>
              )}
            </>
          )}
          {secondaryAction && (
            <>
              {secondaryAction.href ? (
                <Button asChild variant="outline" size={size === "sm" ? "sm" : "default"}>
                  <a href={secondaryAction.href}>{secondaryAction.label}</a>
                </Button>
              ) : (
                <Button
                  onClick={secondaryAction.onClick}
                  variant="outline"
                  size={size === "sm" ? "sm" : "default"}
                >
                  {secondaryAction.label}
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

