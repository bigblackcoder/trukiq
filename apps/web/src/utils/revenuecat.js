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
    const revenueCatModule = await import("@revenuecat/purchases-js");
    const Purchases = revenueCatModule.Purchases || revenueCatModule.default?.Purchases || revenueCatModule.default;
    
    if (!Purchases) {
      console.error("Failed to load RevenueCat Purchases module");
      return null;
    }
    
    const apiKey = import.meta.env.NEXT_PUBLIC_REVENUECAT_API_KEY || process.env.NEXT_PUBLIC_REVENUECAT_API_KEY;
    
    if (!apiKey) {
      console.warn("RevenueCat API key not found. Subscriptions will not work.");
      return null;
    }

    // Set log level for debugging (VERBOSE in development, ERROR in production)
    // LOG_LEVEL might not be exported, so we'll use string values or skip if not available
    if (Purchases.setLogLevel) {
      try {
        const LOG_LEVEL = revenueCatModule.LOG_LEVEL;
        if (LOG_LEVEL) {
          const logLevel = import.meta.env.DEV ? LOG_LEVEL.VERBOSE : LOG_LEVEL.ERROR;
          Purchases.setLogLevel(logLevel);
        } else {
          // Fallback: use string values if LOG_LEVEL constants aren't available
          Purchases.setLogLevel(import.meta.env.DEV ? "VERBOSE" : "ERROR");
        }
      } catch (logError) {
        // If setLogLevel fails, continue without it
        console.warn("Could not set RevenueCat log level:", logError);
      }
    }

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
 * @param {string|number} userId - The user's ID from your auth system
 */
export async function identifyUser(userId) {
  try {
    const purchases = await initializeRevenueCat();
    if (!purchases) return null;

    // Ensure userId is always a string - RevenueCat requires this
    if (!userId) {
      console.warn("Cannot identify user: userId is missing");
      return false;
    }

    const userIdString = String(userId);
    
    // RevenueCat blocks certain user IDs like 'null', 'undefined', etc.
    if (userIdString === 'null' || userIdString === 'undefined' || userIdString.trim() === '') {
      console.warn("Cannot identify user: invalid userId format");
      return false;
    }

    await purchases.identify(userIdString);
    console.log("✅ RevenueCat user identified:", userIdString);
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

