"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useRef, useState } from "react";

export function FloatingDock({ items, className, mobileClassName }) {
  return (
    <>
      {/* Desktop dock - hidden on mobile */}
      <FloatingDockDesktop items={items} className={cn("hidden md:flex", className)} />
      {/* Mobile dock - shown on mobile only */}
      <FloatingDockMobile items={items} className={cn("md:hidden", mobileClassName)} />
    </>
  );
}

function FloatingDockMobile({ items, className }) {
  return (
    <div className={cn("fixed bottom-0 left-0 right-0 z-50", className)}>
      <div className="mx-auto flex h-16 items-center justify-around bg-white border-t border-slate-200 px-2 shadow-[0_-1px_3px_rgba(0,0,0,0.05)]">
        {items.map((item) => (
          <a
            key={item.title}
            href={item.href}
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 px-4 py-2 transition-all duration-200",
              item.isActive
                ? "text-[#3B82F6]"
                : "text-slate-400 hover:text-slate-600"
            )}
          >
            {/* Active indicator bar */}
            {item.isActive && (
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-[#3B82F6] rounded-full" />
            )}
            <div className={cn(
              "w-6 h-6 transition-transform duration-200",
              item.isActive && "scale-105"
            )}>
              {item.icon}
            </div>
            <span className={cn(
              "text-[10px] transition-all duration-200",
              item.isActive ? "font-semibold text-slate-900" : "font-medium"
            )}>
              {item.title}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

function FloatingDockDesktop({ items, className }) {
  const mouseX = useMotionValue(Infinity);

  return (
    <motion.div
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className={cn(
        "fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex h-16 items-end gap-3 rounded-2xl bg-white/95 backdrop-blur-xl px-4 pb-3 shadow-[0_10px_40px_rgba(15,23,42,0.15)] border border-slate-100",
        className
      )}
    >
      {items.map((item) => (
        <IconContainer mouseX={mouseX} key={item.title} {...item} />
      ))}
    </motion.div>
  );
}

function IconContainer({ mouseX, title, icon, href, isActive }) {
  const ref = useRef(null);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const widthTransform = useTransform(distance, [-150, 0, 150], [44, 72, 44]);
  const heightTransform = useTransform(distance, [-150, 0, 150], [44, 72, 44]);
  const widthIconTransform = useTransform(distance, [-150, 0, 150], [22, 36, 22]);
  const heightIconTransform = useTransform(distance, [-150, 0, 150], [22, 36, 22]);

  const width = useSpring(widthTransform, { mass: 0.1, stiffness: 150, damping: 12 });
  const height = useSpring(heightTransform, { mass: 0.1, stiffness: 150, damping: 12 });
  const widthIcon = useSpring(widthIconTransform, { mass: 0.1, stiffness: 150, damping: 12 });
  const heightIcon = useSpring(heightIconTransform, { mass: 0.1, stiffness: 150, damping: 12 });

  const [hovered, setHovered] = useState(false);

  return (
    <a href={href}>
      <motion.div
        ref={ref}
        style={{ width, height }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={cn(
          "relative flex aspect-square items-center justify-center rounded-xl transition-shadow duration-200",
          isActive
            ? "bg-[#2563EB] text-white shadow-[0_4px_12px_rgba(37,99,235,0.4)]"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
        )}
      >
        <AnimatePresence>
          {hovered && (
            <motion.div
              initial={{ opacity: 0, y: 10, x: "-50%" }}
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              exit={{ opacity: 0, y: 2, x: "-50%" }}
              className="absolute -top-9 left-1/2 w-fit whitespace-pre rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-lg"
            >
              {title}
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div
          style={{ width: widthIcon, height: heightIcon }}
          className="flex items-center justify-center"
        >
          {icon}
        </motion.div>
      </motion.div>
    </a>
  );
}
