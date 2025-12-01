"use client";

import { Sparkles, Check, Zap, TrendingUp, Shield } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const proFeatures = [
  { icon: Zap, text: "Unlimited AI load analyses" },
  { icon: TrendingUp, text: "Advanced profit predictions" },
  { icon: Shield, text: "Priority support" },
  { icon: Sparkles, text: "Real-time market insights" },
];

export function PaywallModal({ isOpen, onClose, usageCount = 0, limit = 3 }) {
  const handleUpgrade = () => {
    window.location.href = "/pricing";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
            <Sparkles className="h-6 w-6 text-amber-600" />
          </div>
          <DialogTitle className="text-center text-xl">
            You've reached your free limit
          </DialogTitle>
          <DialogDescription className="text-center">
            You've used {usageCount} of {limit} free AI analyses this month.
            Upgrade to Pro for unlimited access.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-3">
          {proFeatures.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div key={index} className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100">
                  <Icon className="h-4 w-4 text-green-600" />
                </div>
                <span className="text-sm text-slate-700">{feature.text}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-semibold text-slate-900">Pro Plan</span>
            <div>
              <span className="text-2xl font-bold text-slate-900">$39</span>
              <span className="text-slate-500">/month</span>
            </div>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            7-day free trial included
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <Button
            onClick={handleUpgrade}
            className="w-full bg-slate-900 hover:bg-slate-800"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Upgrade to Pro
          </Button>
          <Button
            variant="ghost"
            onClick={onClose}
            className="w-full text-slate-500"
          >
            Maybe later
          </Button>
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          Your free analyses will reset on the 1st of next month
        </p>
      </DialogContent>
    </Dialog>
  );
}

export default PaywallModal;
