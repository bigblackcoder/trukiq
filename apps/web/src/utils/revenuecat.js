/**
 * RevenueCat Utility
 * Handles RevenueCat SDK initialization and subscription management
 */

let purchasesInstance = null;

/**
 * Initialize RevenueCat SDK
 * Should be called once when the app loads
 */
export async function initializeRevenueCat() {
  if (purchasesInstance) {
    return purchasesInstance;
  }

  try {
    const { Purchases, LOG_LEVEL } = await import("@revenuecat/purchases-js");
    
    const apiKey = import.meta.env.NEXT_PUBLIC_REVENUECAT_API_KEY || process.env.NEXT_PUBLIC_REVENUECAT_API_KEY;
    
    if (!apiKey) {
      console.warn("RevenueCat API key not found. Subscriptions will not work.");
      return null;
    }

    // Set log level for debugging (VERBOSE in development, ERROR in production)
    const logLevel = import.meta.env.DEV ? LOG_LEVEL.VERBOSE : LOG_LEVEL.ERROR;
    Purchases.setLogLevel(logLevel);

    // Configure RevenueCat with API key
    // For web, we configure with just the API key, then identify users later
    purchasesInstance = Purchases.configure(apiKey);
    
    console.log("✅ RevenueCat initialized successfully with API key:", apiKey.substring(0, 10) + "...");
    return purchasesInstance;
  } catch (error) {
    console.error("Failed to initialize RevenueCat:", error);
    return null;
  }
}

/**
 * Get RevenueCat instance
 */
export function getPurchases() {
  return purchasesInstance;
}

/**
 * Identify user with RevenueCat
 * @param {string} userId - The user's ID from your auth system
 */
export async function identifyUser(userId) {
  try {
    const purchases = await initializeRevenueCat();
    if (!purchases) return null;

    await purchases.identify(userId);
    return true;
  } catch (error) {
    console.error("Failed to identify user with RevenueCat:", error);
    return false;
  }
}

/**
 * Get customer info (subscriptions, entitlements)
 */
export async function getCustomerInfo() {
  try {
    const purchases = await initializeRevenueCat();
    if (!purchases) return null;

    const customerInfo = await purchases.getCustomerInfo();
    return customerInfo;
  } catch (error) {
    console.error("Failed to get customer info:", error);
    return null;
  }
}

/**
 * Get available offerings (subscription plans)
 */
export async function getOfferings() {
  try {
    const purchases = await initializeRevenueCat();
    if (!purchases) return null;

    const offerings = await purchases.getOfferings();
    return offerings;
  } catch (error) {
    console.error("Failed to get offerings:", error);
    return null;
  }
}

/**
 * Purchase a package
 * @param {object} packageToPurchase - The package to purchase
 */
export async function purchasePackage(packageToPurchase) {
  try {
    const purchases = await initializeRevenueCat();
    if (!purchases) return null;

    const { customerInfo } = await purchases.purchasePackage(packageToPurchase);
    return { success: true, customerInfo };
  } catch (error) {
    console.error("Failed to purchase package:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Restore purchases
 */
export async function restorePurchases() {
  try {
    const purchases = await initializeRevenueCat();
    if (!purchases) return null;

    const customerInfo = await purchases.restorePurchases();
    return { success: true, customerInfo };
  } catch (error) {
    console.error("Failed to restore purchases:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Check if user has active subscription
 * @param {string} entitlementId - The entitlement ID to check (e.g., "pro", "premium")
 */
export async function hasActiveSubscription(entitlementId = "pro") {
  try {
    const customerInfo = await getCustomerInfo();
    if (!customerInfo) return false;

    const entitlement = customerInfo.entitlements.active[entitlementId];
    return entitlement !== undefined;
  } catch (error) {
    console.error("Failed to check subscription status:", error);
    return false;
  }
}

