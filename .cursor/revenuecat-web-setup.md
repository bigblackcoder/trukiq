# RevenueCat Web Setup - Complete Guide

**Date:** 2025-12-08  
**Status:** ✅ Configured and Deployed

---

## ✅ What's Done

1. **Public API Key Configured** ✅
   - Test Key: `test_IoywvkaUyxnKFiotTNufpCksquP`
   - Set as build secret in Dockerfile
   - Embedded in production build
   - Environment Variable: `VITE_REVENUECAT_PUBLIC_API_KEY`

2. **Code Implementation** ✅
   - SDK installed: `@revenuecat/purchases-js`
   - Utility functions: `src/utils/revenuecat.js`
   - Logging: VERBOSE in dev, ERROR in production
   - Initialization: Lazy-loaded on first use
   - User identification: Automatic when user signs in

3. **Integration Points** ✅
   - Pricing page: `/pricing` - Uses RevenueCat for subscriptions
   - API endpoints: 
     - `/api/revenuecat/customer-info` - Get subscription status
     - `/api/revenuecat/webhook` - Handle events

---

## 🔧 Current Configuration

### Web SDK Initialization (Correct Pattern)

```javascript
// src/utils/revenuecat.js
import { Purchases, LOG_LEVEL } from "@revenuecat/purchases-js";

// Set log level
Purchases.setLogLevel(LOG_LEVEL.VERBOSE); // or LOG_LEVEL.ERROR for production

// Configure with API key
const purchases = Purchases.configure(apiKey);

// Later, identify user
await purchases.identify(userId);
```

**Note:** This is different from React Native. For web:
- ✅ Configure with just `apiKey` (no `appUserId` required initially)
- ✅ Identify user later with `purchases.identify(userId)`
- ✅ No platform-specific keys needed (unlike React Native)

---

## 📋 Next Steps in RevenueCat Dashboard

### 1. Configure Products
Go to RevenueCat Dashboard → **Products**:
- Create product: `pro_monthly`
  - Price: $39/month
  - Billing period: Monthly
  - Link to Stripe product (if using Stripe)
- Create product: `fleet_monthly` (optional)
  - Price: $99/month
  - Billing period: Monthly

### 2. Configure Entitlements
Go to RevenueCat Dashboard → **Entitlements**:
- Create entitlement: `pro`
  - Description: "Pro plan access"
  - Link to `pro_monthly` product
- Create entitlement: `fleet` (optional)
  - Description: "Fleet plan access"
  - Link to `fleet_monthly` product

### 3. Configure Offerings
Go to RevenueCat Dashboard → **Offerings**:
- Create default offering (or name it "default")
- Add package:
  - Package identifier: `monthly` (or `pro_monthly`)
  - Product: `pro_monthly`
  - Entitlement: `pro`

### 4. Set Up Payment Provider
Go to RevenueCat Dashboard → **Apps & Providers**:
- Add Stripe (or other payment provider)
- Connect your Stripe account
- Link products to Stripe price IDs

---

## 🧪 Testing

### Test Initialization

1. **Open Browser Console** (F12)
2. **Visit:** https://trukiq.com/pricing
3. **Check Console for:**
   ```
   ✅ RevenueCat initialized successfully with API key: test_Ioywvk...
   ```

### Test User Identification

1. **Sign in** to your account
2. **Visit:** https://trukiq.com/pricing
3. **Check Console for:**
   - RevenueCat initialization
   - User identification (should happen automatically)

### Test Offerings Load

1. **Sign in** and visit `/pricing`
2. **Check Console:**
   - Should see offerings loaded (if configured in dashboard)
   - Or see "No offerings available" if not configured yet

### Test Purchase Flow

1. **Configure products/offerings** in RevenueCat dashboard first
2. **Click "Start Pro Trial"** on Pro plan
3. **Complete purchase** through RevenueCat payment flow
4. **Verify** in RevenueCat dashboard → Customers

---

## 🔍 Troubleshooting

### "RevenueCat API key not found"
- **Cause:** Build secret not passed during build
- **Fix:** Redeploy with build secret:
  ```bash
  flyctl deploy -a trukiq --build-secret VITE_REVENUECAT_PUBLIC_API_KEY=test_IoywvkaUyxnKFiotTNufpCksquP
  ```

### "No offerings available"
- **Cause:** Products/offerings not configured in RevenueCat dashboard
- **Fix:** Configure products, entitlements, and offerings in dashboard

### "Purchase failed"
- **Cause:** Products not linked to payment provider
- **Fix:** Connect Stripe (or other provider) and link products

### "User not identified"
- **Cause:** User ID not being passed correctly
- **Fix:** Check that `session.user.id` exists and is being passed to `identifyUser()`

---

## 📝 Code Reference

### Current Implementation

**File:** `apps/web/src/utils/revenuecat.js`
- ✅ Lazy initialization
- ✅ Logging configured
- ✅ Error handling
- ✅ User identification
- ✅ Subscription checking

**File:** `apps/web/src/app/pricing/page.jsx`
- ✅ Initializes RevenueCat on mount
- ✅ Identifies user when signed in
- ✅ Loads offerings
- ✅ Handles purchase flow

---

## 🚀 Production Checklist

- [x] Public API key set as build secret
- [x] Code deployed with API key embedded
- [x] Logging configured (VERBOSE in dev, ERROR in prod)
- [ ] Products configured in RevenueCat dashboard
- [ ] Entitlements configured in RevenueCat dashboard
- [ ] Offerings configured in RevenueCat dashboard
- [ ] Payment provider (Stripe) connected
- [ ] Products linked to payment provider
- [ ] Test purchase completed successfully
- [ ] Webhook configured (optional)
- [ ] Secret API key set (optional, for backend)

---

## 📚 Resources

- **RevenueCat Web Docs:** https://www.revenuecat.com/docs/web
- **Web SDK GitHub:** https://github.com/revenuecat/purchases-js
- **API Reference:** https://www.revenuecat.com/docs/api
- **Dashboard:** https://app.revenuecat.com

---

**Current Status:** API key configured and deployed. Ready to configure products/offerings in dashboard!

