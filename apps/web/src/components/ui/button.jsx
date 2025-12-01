import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[#2563EB] text-white rounded-xl shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:bg-[#1D4ED8] hover:shadow-[0_12px_24px_rgba(37,99,235,0.4)]",
        primary:
          "bg-[#2563EB] text-white rounded-xl shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:bg-[#1D4ED8] hover:shadow-[0_12px_24px_rgba(37,99,235,0.4)]",
        destructive:
          "bg-red-500 text-white rounded-xl shadow-[0_10px_20px_rgba(239,68,68,0.35)] hover:bg-red-600",
        outline:
          "border border-slate-200 bg-white text-slate-900 rounded-xl hover:bg-slate-50 hover:border-slate-300",
        secondary:
          "bg-slate-100 text-slate-900 rounded-xl hover:bg-slate-200",
        ghost:
          "text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-xl",
        link:
          "text-[#2563EB] underline-offset-4 hover:underline",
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
