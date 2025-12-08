# Authentication Redirect Loop Fix Guide

**Issue:** Sign in keeps redirecting back to sign-in page instead of dashboard

**Root Cause:** Cookie configuration issue in production

---

## Problem Analysis

The auth configuration in `apps/web/__create/index.ts` has cookie settings that may cause issues:

```typescript
cookies: {
  sessionToken: {
    options: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    },
  },
}
```

**Issues:**
1. `sameSite: 'none'` requires `secure: true` (which is set, so that's OK)
2. But `sameSite: 'none'` can cause issues if cookies aren't being set/read correctly
3. The session might not be persisting after redirect

---

## Solution 1: Fix Cookie Configuration (Recommended)

Update the cookie settings to use `sameSite: 'lax'` even in production, which works better for same-origin requests:

**File:** `apps/web/__create/index.ts`

**Change:**
```typescript
cookies: {
  csrfToken: {
    options: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax', // Changed from conditional
    },
  },
  sessionToken: {
    options: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax', // Changed from conditional
    },
  },
  callbackUrl: {
    options: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax', // Changed from conditional
    },
  },
},
```

---

## Solution 2: Verify AUTH_URL

Make sure `AUTH_URL` is set correctly in Fly.io:

```bash
cd apps/web
flyctl secrets list -a trukiq | grep AUTH_URL
```

It should be: `https://trukiq.fly.dev` (no trailing slash)

If it's wrong, fix it:
```bash
flyctl secrets set AUTH_URL="https://trukiq.fly.dev" -a trukiq
flyctl apps restart trukiq
```

---

## Solution 3: Check Browser Console

Open browser console (F12) and check for:

1. **Cookie errors:**
   - Look for "SameSite" warnings
   - Look for cookie setting errors

2. **Network tab:**
   - Check if `/api/auth/session` returns a session
   - Check if cookies are being set
   - Check redirect chain

3. **Application tab:**
   - Check if cookies exist
   - Check cookie domain (should be `.trukiq.fly.dev` or `trukiq.fly.dev`)
   - Check cookie `Secure` flag (should be true)
   - Check cookie `SameSite` attribute

---

## Solution 4: Test Session Endpoint

Run this in browser console to check if session is being created:

```javascript
// Check current session
fetch('/api/auth/session')
  .then(r => r.json())
  .then(data => {
    console.log('Session:', data);
    if (data?.user) {
      console.log('✅ User is authenticated:', data.user);
    } else {
      console.log('❌ No session found');
    }
  });
```

---

## Solution 5: Clear Cookies and Retry

1. Open browser DevTools (F12)
2. Go to **Application** tab → **Cookies** → `https://trukiq.fly.dev`
3. Delete all cookies
4. Refresh page
5. Try signing in again

---

## Quick Fix: Update Cookie Settings

Let me update the cookie configuration now:


