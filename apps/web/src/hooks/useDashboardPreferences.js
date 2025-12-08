"use client";

import { useState, useEffect } from "react";

const STORAGE_KEY = "trukiq_dashboard_preferences";

// Default visibility for all dashboard cards
const DEFAULT_VISIBILITY = {
  // Map - always visible
  map: true,
  
  // Primary Metrics (4 cards)
  "metric-grade": true,
  "metric-speed": true,
  "metric-fuel-efficiency": true,
  "metric-weight": true,
  
  // AI Intelligence Section
  "ai-live-trip": true,
  "ai-grade-intelligence": true,
  "ai-brake-prediction": true,
  
  // Vehicle Telemetry (6 cards)
  "metric-brake-temp": true,
  "metric-engine-rpm": true,
  "metric-air-pressure": true,
  "metric-location": true,
  "card-weight-distribution": true,
  "card-engine-diagnostics": true,
  
  // Fuel Management (3 cards)
  "card-fuel-management": true,
  "card-fuel-stations": true,
  "card-cost-analysis": true,
  
  // Conditions & Integrations (3 cards)
  "card-weather": true,
  "card-integration-status": true,
  "card-fuel-card-widget": true,
};

// Card groups for organization
export const CARD_GROUPS = {
  primary: {
    label: "Primary Metrics",
    cards: ["metric-grade", "metric-speed", "metric-fuel-efficiency", "metric-weight"],
  },
  intelligence: {
    label: "AI Intelligence",
    cards: ["ai-live-trip", "ai-grade-intelligence", "ai-brake-prediction"],
  },
  telemetry: {
    label: "Vehicle Telemetry",
    cards: [
      "metric-brake-temp",
      "metric-engine-rpm",
      "metric-air-pressure",
      "metric-location",
      "card-weight-distribution",
      "card-engine-diagnostics",
    ],
  },
  fuel: {
    label: "Fuel Management",
    cards: ["card-fuel-management", "card-fuel-stations", "card-cost-analysis"],
  },
  conditions: {
    label: "Conditions & Integrations",
    cards: ["card-weather", "card-integration-status", "card-fuel-card-widget"],
  },
};

export function useDashboardPreferences() {
  const [preferences, setPreferences] = useState(DEFAULT_VISIBILITY);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load preferences from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setPreferences({ ...DEFAULT_VISIBILITY, ...parsed });
      }
    } catch (error) {
      console.error("Failed to load dashboard preferences:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save preferences to localStorage
  const savePreferences = (newPreferences) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newPreferences));
      setPreferences(newPreferences);
    } catch (error) {
      console.error("Failed to save dashboard preferences:", error);
    }
  };

  // Toggle card visibility
  const toggleCard = (cardId) => {
    const newPreferences = {
      ...preferences,
      [cardId]: !preferences[cardId],
    };
    savePreferences(newPreferences);
  };

  // Toggle entire group
  const toggleGroup = (groupKey) => {
    const group = CARD_GROUPS[groupKey];
    if (!group) return;

    const allVisible = group.cards.every((cardId) => preferences[cardId]);
    const newPreferences = { ...preferences };
    
    group.cards.forEach((cardId) => {
      newPreferences[cardId] = !allVisible;
    });
    
    savePreferences(newPreferences);
  };

  // Reset to defaults
  const resetToDefaults = () => {
    savePreferences(DEFAULT_VISIBILITY);
  };

  // Check if card is visible
  const isCardVisible = (cardId) => {
    return preferences[cardId] !== false; // Default to true if not set
  };

  return {
    preferences,
    isLoaded,
    toggleCard,
    toggleGroup,
    resetToDefaults,
    isCardVisible,
    savePreferences,
  };
}

