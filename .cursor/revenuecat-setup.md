# RevenueCat Integration Setup Guide

## Overview

RevenueCat has been integrated into TrukIQ for subscription management. This replaces the previous Stripe integration.

## What Was Implemented

### 1. Password Reset Functionality ✅
- Added "Forgot Password" link to signin page
- Created `/account/forgot-password` page
- Created `/account/reset-password` page
- API endpoints:
  - `/api/auth/forgot-password` - Generates reset token and sends email
  - `/api/auth/reset-password` - Validates token and updates password
- Uses Resend for email delivery (already configured)

### 2. RevenueCat Integration ✅
- Installed `@revenuecat/purchases-js` package
- Created RevenueCat utility (`src/utils/revenuecat.js`)
- Updated pricing page to use RevenueCat
- API endpoints:
  - `/api/revenuecat/customer-info` - Get user subscription status
  - `/api/revenuecat/webhook` - Handle RevenueCat webhook events

## Environment Variables Required

### For Password Reset (Already Configured)
- `RESEND_API_KEY` - Your Resend API key
- `RESEND_FROM_EMAIL` - Email address to send from (defaults to `noreply@trukiq.com`)
- `AUTH_URL` - Your app URL (e.g., `https://trukiq.com`)

### For RevenueCat (NEW - Need to Set)

**Frontend (Client-side):**
```bash
VITE_REVENUECAT_PUBLIC_API_KEY=your_public_api_key_here
```

**Backend (Server-side):**
```bash
REVENUECAT_SECRET_API_KEY=your_secret_api_key_here
REVENUECAT_WEBHOOK_SECRET=your_webhook_secret_here  # Optional but recommended
```

## RevenueCat Setup Steps

### 1. Create RevenueCat Account
1. Go to https://www.revenuecat.com
2. Sign up for a free account
3. Create a new project

### 2. Configure Products
1. In RevenueCat dashboard, go to **Products**
2. Create products matching your plans:
   - `pro_monthly` - Pro plan ($39/month)
   - `fleet_monthly` - Fleet plan ($99/month) - if needed
3. Set up entitlements:
   - `pro` - For Pro plan access
   - `fleet` - For Fleet plan access

### 3. Configure Offerings
1. Go to **Offerings** in RevenueCat dashboard
2. Create a default offering
3. Add packages:
   - Monthly package for Pro plan
   - Link to your product identifiers

### 4. Get API Keys
1. Go to **Project Settings** → **API Keys**
2. Copy your **Public API Key** (for frontend)
3. Copy your **Secret API Key** (for backend)
4. Set these in your environment variables

### 5. Configure Webhook (Optional but Recommended)
1. Go to **Project Settings** → **Webhooks**
2. Add webhook URL: `https://trukiq.com/api/revenuecat/webhook`
3. Copy the webhook secret
4. Set `REVENUECAT_WEBHOOK_SECRET` in your environment

### 6. Set Environment Variables on Fly.io

```bash
# Set frontend variable (public API key)
flyctl secrets set VITE_REVENUECAT_PUBLIC_API_KEY="your_public_key" -a trukiq

# Set backend variable (secret API key)
flyctl secrets set REVENUECAT_SECRET_API_KEY="your_secret_key" -a trukiq

# Set webhook secret (optional)
flyctl secrets set REVENUECAT_WEBHOOK_SECRET="your_webhook_secret" -a trukiq

# Restart app
flyctl apps restart trukiq
```

## Testing

### Test Password Reset
1. Go to `/account/signin`
2. Click "Forgot password?"
3. Enter your email
4. Check your email for reset link
5. Click link and set new password

### Test RevenueCat Integration
1. Sign in to your app
2. Go to `/pricing`
3. Click "Start Pro Trial" on Pro plan
4. Complete purchase flow
5. Verify subscription status in RevenueCat dashboard

## Files Created/Modified

### New Files
- `apps/web/src/app/account/forgot-password/page.jsx`
- `apps/web/src/app/account/reset-password/page.jsx`
- `apps/web/src/app/api/auth/forgot-password/route.js`
- `apps/web/src/app/api/auth/reset-password/route.js`
- `apps/web/src/utils/revenuecat.js`
- `apps/web/src/app/api/revenuecat/customer-info/route.js`
- `apps/web/src/app/api/revenuecat/webhook/route.js`

### Modified Files
- `apps/web/src/app/account/signin/page.jsx` - Added "Forgot Password" link
- `apps/web/src/app/pricing/page.jsx` - Updated to use RevenueCat instead of Stripe

## Next Steps

1. **Set up RevenueCat account** and configure products/offerings
2. **Add environment variables** to Fly.io
3. **Test password reset flow** end-to-end
4. **Test subscription purchase flow** end-to-end
5. **Configure webhook** to sync subscription status to your database (if needed)

## Notes

- Password reset tokens expire after 1 hour
- RevenueCat handles payment processing, subscription management, and cross-platform support
- The webhook endpoint can be extended to update user subscription status in your database
- RevenueCat supports Stripe, Apple Pay, Google Pay, and other payment methods

