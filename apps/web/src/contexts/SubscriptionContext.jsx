"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { useSession } from "@auth/create/react";

const SubscriptionContext = createContext({
  plan: "free",
  isLoading: true,
  refreshPlan: () => {},
});

/**
 * SubscriptionProvider
 * 
 * Manages user subscription plan state and provides it to the app.
 * Fetches plan from API and caches it in context.
 */
export function SubscriptionProvider({ children }) {
  const { data: session } = useSession();
  const [plan, setPlan] = useState("free");
  const [isLoading, setIsLoading] = useState(true);

  const fetchPlan = async () => {
    if (!session?.user?.id) {
      setPlan("free");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/subscription/plan");
      const data = await response.json();

      if (data.success) {
        setPlan(data.plan || "free");
      } else {
        setPlan("free"); // Default to free on error
      }
    } catch (error) {
      console.error("Failed to fetch subscription plan:", error);
      setPlan("free"); // Default to free on error
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlan();
  }, [session?.user?.id]);

  const refreshPlan = () => {
    fetchPlan();
  };

  return (
    <SubscriptionContext.Provider value={{ plan, isLoading, refreshPlan }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error("useSubscription must be used within SubscriptionProvider");
  }
  return context;
}

