/**
 * Stripe Subscription Utility
 * Direct Stripe integration for subscriptions (fallback from RevenueCat)
 */

/**
 * Create a Stripe checkout session
 * @param {string} priceId - Stripe price ID (e.g., "price_1ScgJ2PHSQunmUpnMO8E6baS")
 * @param {string} userId - User ID for metadata
 * @param {string} email - User email
 */
export async function createCheckoutSession(priceId, userId, email) {
  try {
    const response = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        priceId,
        email,
        userId,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to create checkout session");
    }

    return { success: true, url: data.url };
  } catch (error) {
    console.error("Failed to create Stripe checkout session:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get user's current subscription plan from database
 */
export async function getSubscriptionPlan() {
  try {
    const response = await fetch("/api/subscription/plan");
    const data = await response.json();

    if (!response.ok || !data.success) {
      return { plan: "free", success: false };
    }

    return { plan: data.plan || "free", success: true };
  } catch (error) {
    console.error("Failed to get subscription plan:", error);
    return { plan: "free", success: false };
  }
}

/**
 * Check if user has active subscription
 * @param {string} planId - Plan ID to check (e.g., "pro", "fleet")
 */
export async function hasActivePlan(planId) {
  try {
    const { plan } = await getSubscriptionPlan();
    return plan === planId;
  } catch (error) {
    console.error("Failed to check subscription:", error);
    return false;
  }
}

/**
 * Price ID mapping for plans
 */
export const STRIPE_PRICE_IDS = {
  pro: "price_1ScgJ2PHSQunmUpnMO8E6baS", // TrukIQ Pro - $29/month
  fleet: "price_1ScgJWPHSQunmUpnJ1UYlwMV", // TrukIQ Fleet - $99/month
};

