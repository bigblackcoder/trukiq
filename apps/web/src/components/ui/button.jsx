import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 antialiased",
  {
    variants: {
      variant: {
        default:
          "bg-[#2563EB] text-white rounded-xl shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:bg-[#1D4ED8] hover:shadow-[0_12px_24px_rgba(37,99,235,0.45)] active:shadow-[0_8px_16px_rgba(37,99,235,0.3)]",
        primary:
          "bg-[#2563EB] text-white rounded-xl shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:bg-[#1D4ED8] hover:shadow-[0_12px_24px_rgba(37,99,235,0.45)] active:shadow-[0_8px_16px_rgba(37,99,235,0.3)]",
        destructive:
          "bg-red-500 text-white rounded-xl shadow-[0_10px_20px_rgba(239,68,68,0.35)] hover:bg-red-600 hover:shadow-[0_12px_24px_rgba(239,68,68,0.45)] active:shadow-[0_8px_16px_rgba(239,68,68,0.3)]",
        outline:
          "border-2 border-slate-200 bg-white text-slate-900 rounded-xl hover:bg-slate-50 hover:border-slate-300 focus-visible:border-[#3B82F6] focus-visible:ring-[#3B82F6]/20",
        secondary:
          "bg-slate-100 text-slate-900 rounded-xl hover:bg-slate-200 hover:shadow-sm focus-visible:ring-slate-400",
        ghost:
          "text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-xl focus-visible:ring-slate-400",
        link:
          "text-[#2563EB] underline-offset-4 hover:underline focus-visible:ring-[#3B82F6]/20",
      },
      size: {
        default: "h-11 px-4 py-2",
        sm: "h-9 px-3 text-xs rounded-lg",
        lg: "h-12 px-6 text-base",
        icon: "h-11 w-11 rounded-xl",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      fullWidth: false,
    },
  }
)

const Button = React.forwardRef(({ className, variant, size, fullWidth, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button"
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, fullWidth, className }))}
      ref={ref}
      {...props} />
  );
})
Button.displayName = "Button"

export { Button, buttonVariants }
