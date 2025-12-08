"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useDashboardPreferences, CARD_GROUPS } from "@/hooks/useDashboardPreferences";
import { Settings2, Eye, EyeOff, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Dashboard Customization Dialog
 * 
 * Allows users to show/hide dashboard cards and organize their dashboard view.
 */
export function DashboardCustomizationDialog({ open, onOpenChange }) {
  const {
    preferences,
    toggleCard,
    toggleGroup,
    resetToDefaults,
    isCardVisible,
  } = useDashboardPreferences();

  // Card labels mapping
  const cardLabels = {
    "metric-grade": "Current Grade",
    "metric-speed": "Current Speed",
    "metric-fuel-efficiency": "Fuel Efficiency",
    "metric-weight": "Total Weight",
    "ai-live-trip": "Live Trip",
    "ai-grade-intelligence": "Grade Intelligence",
    "ai-brake-prediction": "Brake Temperature Prediction",
    "metric-brake-temp": "Brake Temperature",
    "metric-engine-rpm": "Engine RPM",
    "metric-air-pressure": "Air Pressure",
    "metric-location": "Location",
    "card-weight-distribution": "Weight Distribution",
    "card-engine-diagnostics": "Engine Diagnostics",
    "card-fuel-management": "Fuel Management",
    "card-fuel-stations": "Fuel Stations",
    "card-cost-analysis": "Cost Analysis",
    "card-weather": "Weather",
    "card-integration-status": "Integration Status",
    "card-fuel-card-widget": "Fuel Card Widget",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="w-5 h-5" />
            Customize Dashboard
          </DialogTitle>
          <DialogDescription>
            Choose which cards to display on your dashboard. Hide cards you don't need to reduce clutter.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-6 py-2">
            {Object.entries(CARD_GROUPS).map(([groupKey, group]) => {
              const allVisible = group.cards.every((cardId) => isCardVisible(cardId));
              const someVisible = group.cards.some((cardId) => isCardVisible(cardId));

              return (
                <div key={groupKey} className="space-y-3">
                  {/* Group Header */}
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">{group.label}</h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleGroup(groupKey)}
                      className="h-7 text-xs"
                    >
                      {allVisible ? (
                        <>
                          <EyeOff className="w-3 h-3 mr-1" />
                          Hide All
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3 mr-1" />
                          Show All
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Group Cards */}
                  <div className="space-y-2 pl-2">
                    {group.cards.map((cardId) => {
                      const visible = isCardVisible(cardId);
                      return (
                        <div
                          key={cardId}
                          className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <span className="text-sm text-muted-foreground">
                            {cardLabels[cardId] || cardId}
                          </span>
                          <button
                            onClick={() => toggleCard(cardId)}
                            className={cn(
                              "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                              visible
                                ? "bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400"
                                : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
                            )}
                          >
                            {visible ? (
                              <>
                                <Eye className="w-3 h-3" />
                                Visible
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3 h-3" />
                                Hidden
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {groupKey !== Object.keys(CARD_GROUPS)[Object.keys(CARD_GROUPS).length - 1] && (
                    <Separator className="my-4" />
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={resetToDefaults}
            className="w-full sm:w-auto"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

