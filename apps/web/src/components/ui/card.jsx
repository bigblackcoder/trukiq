import * as React from "react"

import { cn } from "@/lib/utils"

const Card = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "rounded-xl border border-slate-200 bg-white text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-all duration-200 hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)] hover:border-slate-300",
      className
    )}
    {...props} />
))
Card.displayName = "Card"

const CardHeader = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-5", className)}
    {...props} />
))
CardHeader.displayName = "CardHeader"

const CardTitle = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-lg font-semibold leading-none tracking-tight text-slate-900", className)}
    {...props} />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-sm text-slate-500", className)}
    {...props} />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-5 pt-0", className)} {...props} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-5 pt-0", className)}
    {...props} />
))
CardFooter.displayName = "CardFooter"

// TripCard - Modern elevated card for trucking loads
const TripCard = React.forwardRef(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "w-full rounded-xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)] overflow-hidden border border-slate-200 hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] hover:border-slate-300 transition-all duration-200",
      className
    )}
    {...props}
  >
    {children}
  </div>
))
TripCard.displayName = "TripCard"

const TripCardHeader = ({ title, subtitle, className }) => (
  <div className={cn(
    "relative h-24 w-full bg-gradient-to-r from-[#1E40AF] via-[#3B82F6] to-[#2563EB] text-white px-5 py-4",
    className
  )}>
    <div className="text-xs uppercase tracking-wide font-medium opacity-90">
      Your intelligent load
    </div>
    <div className="mt-1 text-lg font-semibold">{title}</div>
    {subtitle && (
      <div className="mt-1 text-xs opacity-90">
        {subtitle}
      </div>
    )}
  </div>
)
TripCardHeader.displayName = "TripCardHeader"

const TripCardBody = React.forwardRef(({ className, children, ...props }, ref) => (
  <div ref={ref} className={cn("px-5 py-4 space-y-2", className)} {...props}>
    {children}
  </div>
))
TripCardBody.displayName = "TripCardBody"

const TripCardFooter = React.forwardRef(({ className, children, ...props }, ref) => (
  <div ref={ref} className={cn("px-5 pb-5 pt-2", className)} {...props}>
    {children}
  </div>
))
TripCardFooter.displayName = "TripCardFooter"

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
  TripCard,
  TripCardHeader,
  TripCardBody,
  TripCardFooter,
}
