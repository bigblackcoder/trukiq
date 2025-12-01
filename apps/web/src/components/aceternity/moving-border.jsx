"use client";

import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { useRef } from "react";

export function MovingBorder({
  children,
  duration = 2000,
  className,
  containerClassName,
  borderClassName,
  as: Component = "div",
  ...otherProps
}) {
  return (
    <Component
      className={cn(
        "relative p-[1px] overflow-hidden rounded-xl bg-transparent",
        containerClassName
      )}
      {...otherProps}
    >
      <div
        className="absolute inset-0"
        style={{ borderRadius: `calc(0.75rem * 0.96)` }}
      >
        <MovingBorderBeam duration={duration} borderClassName={borderClassName} />
      </div>
      <div
        className={cn(
          "relative z-10 bg-white dark:bg-slate-900 rounded-[calc(0.75rem-1px)]",
          className
        )}
      >
        {children}
      </div>
    </Component>
  );
}

function MovingBorderBeam({ duration, borderClassName }) {
  const pathRef = useRef(null);

  return (
    <svg
      className="absolute h-full w-full"
      width="100%"
      height="100%"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        fill="none"
        width="100%"
        height="100%"
        rx="12"
        ry="12"
        ref={pathRef}
      />
      <rect
        fill="none"
        width="100%"
        height="100%"
        rx="12"
        ry="12"
        className={cn(
          "stroke-[2] stroke-blue-500",
          borderClassName
        )}
        strokeLinecap="round"
        style={{
          strokeDasharray: "24 80",
          animation: `border-beam ${duration}ms linear infinite`,
          offsetPath: `rect(0 auto auto 0 round 12px)`,
        }}
      />
    </svg>
  );
}

export function BorderBeamCard({ children, className, beamClassName }) {
  return (
    <div className={cn("relative rounded-xl overflow-hidden", className)}>
      <div className="absolute inset-0 rounded-xl">
        <motion.div
          className={cn(
            "absolute h-20 w-20 rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 blur-xl opacity-75",
            beamClassName
          )}
          animate={{
            x: ["-100%", "200%"],
            y: ["-100%", "200%"],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      </div>
      <div className="relative z-10 bg-white dark:bg-slate-900 rounded-xl border border-gray-200/50 dark:border-slate-700/50">
        {children}
      </div>
    </div>
  );
}
