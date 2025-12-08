# Authentication Redirect Loop - Fix Applied

**Issue:** Sign in redirects back to sign-in page instead of dashboard  
**Status:** ✅ Fix Applied - Ready to Deploy

---

## Problem Identified

The cookie configuration was using `sameSite: 'none'` in production, which can cause session cookies to not persist properly after redirects, especially on same-origin requests.

**Root Cause:**
- Cookies set with `sameSite: 'none'` require `secure: true` (which was set)
- But `sameSite: 'none'` is typically for cross-site requests
- For same-origin requests (all requests go to `trukiq.fly.dev`), `sameSite: 'lax'` is better

---

## Fix Applied

**File:** `apps/web/__create/index.ts`

**Changed:**
- `sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'`
- **To:** `sameSite: 'lax'` (for all environments)

This ensures:
- ✅ Cookies persist after redirect
- ✅ Better compatibility with same-origin requests
- ✅ Still secure (requires HTTPS in production via `secure: true`)

---

## Next Steps

### 1. Deploy the Fix

```bash
cd apps/web
flyctl deploy -a trukiq
```

### 2. Clear Browser Cookies

After deployment, users should:
1. Clear cookies for `trukiq.fly.dev`
2. Or use incognito/private browsing
3. Try signing in again

### 3. Verify Fix

After deployment:
1. Visit: https://trukiq.fly.dev
2. Sign in
3. Should redirect to dashboard (not back to sign-in)

---

## If Issue Persists

### Check AUTH_URL

Verify AUTH_URL is set correctly:
```bash
flyctl secrets get AUTH_URL -a trukiq
```

Should be: `https://trukiq.fly.dev` (no trailing slash)

If wrong, fix it:
```bash
flyctl secrets set AUTH_URL="https://trukiq.fly.dev" -a trukiq
flyctl apps restart trukiq
```

### Check Browser Console

Open browser console (F12) and look for:
- Cookie errors
- Session errors
- Network errors on `/api/auth/session`

### Test Session Endpoint

Run in browser console:
```javascript
fetch('/api/auth/session')
  .then(r => r.json())
  .then(data => console.log('Session:', data));
```

---

## Additional Debugging

### Check Fly.io Logs

```bash
flyctl logs -a trukiq | grep -i "auth\|session\|cookie"
```

### Verify Auth Tables Exist

Make sure auth tables are created:
- `auth_users`
- `auth_sessions`
- `auth_accounts`
- `auth_verification_token`

Run migration if needed (see migration guide).

---

## Expected Behavior After Fix

1. User signs in → Session cookie is set
2. Redirect to `/` (dashboard)
3. `useUser()` hook detects session
4. Dashboard loads (no redirect back to sign-in)

---

## Summary

✅ **Fix Applied:** Cookie `sameSite` changed from `'none'` to `'lax'`  
📋 **Action Required:** Deploy the fix  
🧪 **Testing:** Clear cookies and test sign-in after deployment


