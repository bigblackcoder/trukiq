# RevenueCat Setup Status

**Date:** 2025-12-08  
**Status:** ✅ Public API Key Configured

---

## ✅ Completed

1. **Public API Key Set** ✅
   - Key: `test_IoywvkaUyxnKFiotTNufpCksquP` (Test key)
   - Environment Variable: `VITE_REVENUECAT_PUBLIC_API_KEY`
   - Status: Configured on Fly.io

2. **Code Integration** ✅
   - RevenueCat SDK installed (`@revenuecat/purchases-js`)
   - Utility functions created (`src/utils/revenuecat.js`)
   - Pricing page updated to use RevenueCat
   - API endpoints created

---

## 📋 Next Steps in RevenueCat Dashboard

### 1. Configure Products
In RevenueCat dashboard → **Products**:
- Create product: `pro_monthly` ($39/month)
- Create product: `fleet_monthly` ($99/month) - optional
- Link to Stripe/Apple Pay/Google Pay products

### 2. Configure Entitlements
In RevenueCat dashboard → **Entitlements**:
- Create entitlement: `pro` (for Pro plan access)
- Create entitlement: `fleet` (for Fleet plan access)
- Link entitlements to products

### 3. Configure Offerings
In RevenueCat dashboard → **Offerings**:
- Create default offering
- Add packages:
  - Monthly package → Link to `pro_monthly` product
  - Set entitlement to `pro`

### 4. Get Secret API Key (Optional - for backend)
If you need server-side subscription checks:
1. Go to **Project Settings** → **API Keys**
2. Copy **Secret API Key** (starts with `sk_` or `rc_`)
3. Set it:
   ```bash
   flyctl secrets set REVENUECAT_SECRET_API_KEY="your_secret_key" -a trukiq
   ```

### 5. Configure Webhook (Optional - for real-time updates)
1. Go to **Project Settings** → **Webhooks**
2. Add webhook URL: `https://trukiq.com/api/revenuecat/webhook`
3. Copy webhook secret
4. Set it:
   ```bash
   flyctl secrets set REVENUECAT_WEBHOOK_SECRET="your_webhook_secret" -a trukiq
   ```

---

## 🧪 Testing

### Test the Integration

1. **Visit Pricing Page:**
   - Go to: https://trukiq.com/pricing
   - Sign in with your account

2. **Check Console:**
   - Open browser DevTools (F12)
   - Check Console for RevenueCat initialization messages
   - Should see: "RevenueCat initialized" or similar

3. **Test Subscription Flow:**
   - Click "Start Pro Trial" on Pro plan
   - Should see RevenueCat purchase flow
   - Complete test purchase (if products are configured)

4. **Verify in RevenueCat Dashboard:**
   - Go to RevenueCat dashboard
   - Check **Customers** section
   - Should see your user ID after identifying

---

## 🔍 Troubleshooting

### If RevenueCat doesn't initialize:

1. **Check Environment Variable:**
   ```bash
   flyctl secrets list -a trukiq | grep REVENUECAT
   ```

2. **Check Browser Console:**
   - Look for errors about API key
   - Check if `VITE_REVENUECAT_PUBLIC_API_KEY` is accessible

3. **Verify Build:**
   - The `VITE_` prefix means it's embedded at build time
   - You may need to redeploy after setting the secret:
   ```bash
   flyctl deploy -a trukiq
   ```

### Common Issues:

- **"API key not found"**: The environment variable isn't being read. Redeploy after setting the secret.
- **"No offerings available"**: Products/offerings aren't configured in RevenueCat dashboard yet.
- **"Purchase failed"**: Products need to be linked to payment providers (Stripe, etc.) in RevenueCat.

---

## 📝 Notes

- **Test Key**: The current key starts with `test_` - this is for testing. For production, use a production key.
- **Frontend Only**: Currently only the public key is set. Backend operations (like `/api/revenuecat/customer-info`) will need the secret key.
- **Build Time**: `VITE_` variables are embedded at build time, so you may need to redeploy after setting them.

---

## ✅ Current Configuration

- ✅ Public API Key: Set (test key)
- ⏳ Products: Need to configure in RevenueCat dashboard
- ⏳ Entitlements: Need to configure in RevenueCat dashboard
- ⏳ Offerings: Need to configure in RevenueCat dashboard
- ⏳ Secret API Key: Optional (for backend operations)
- ⏳ Webhook: Optional (for real-time updates)

---

**Next Action**: Configure products and offerings in RevenueCat dashboard, then test the subscription flow!

