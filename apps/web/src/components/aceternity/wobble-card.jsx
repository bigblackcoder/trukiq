"use client";

import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { useState } from "react";

export function WobbleCard({ children, containerClassName, className }) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = (event) => {
    const { clientX, clientY } = event;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (clientX - (rect.left + rect.width / 2)) / 20;
    const y = (clientY - (rect.top + rect.height / 2)) / 20;
    setMousePosition({ x, y });
  };

  return (
    <motion.section
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => {
        setIsHovering(false);
        setMousePosition({ x: 0, y: 0 });
      }}
      style={{
        transform: isHovering
          ? `translate3d(${mousePosition.x}px, ${mousePosition.y}px, 0) scale3d(1.02, 1.02, 1)`
          : "translate3d(0px, 0px, 0) scale3d(1, 1, 1)",
        transition: "transform 0.1s ease-out",
      }}
      className={cn(
        "relative overflow-hidden rounded-xl",
        containerClassName
      )}
    >
      <div
        className="relative h-full sm:mx-0 sm:rounded-xl"
        style={{
          boxShadow: isHovering
            ? "0 10px 32px -8px rgba(59, 130, 246, 0.25), 0 4px 16px -4px rgba(59, 130, 246, 0.2)"
            : "0 1px 3px 0 rgba(0, 0, 0, 0.1)",
        }}
      >
        <motion.div
          style={{
            transform: isHovering
              ? `translate3d(${-mousePosition.x}px, ${-mousePosition.y}px, 0) rotateX(${mousePosition.y}deg) rotateY(${-mousePosition.x}deg)`
              : "translate3d(0px, 0px, 0) rotateX(0deg) rotateY(0deg)",
          }}
          className={cn("h-full w-full", className)}
        >
          {children}
        </motion.div>
      </div>
    </motion.section>
  );
}
