# TrukIQ Domain Setup Guide - trukiq.com

**Date:** 2025-01-27  
**Domain:** trukiq.com  
**Status:** DNS Configuration Required

---

## ✅ Deployment Complete

**App Deployed:** https://trukiq.fly.dev  
**Changes Pushed:** ✅ All updates deployed  
**Status:** ✅ Running and healthy

---

## 🌐 Custom Domain Configuration

### Step 1: Add DNS Records

Go to your domain registrar (where you purchased trukiq.com) and add these DNS records:

#### For trukiq.com (Root Domain)

**Option 1: A and AAAA Records (Recommended)**

Add these records in your DNS provider:

| Type | Name | Value | TTL |
|------|------|-------|-----|
| **A** | `@` (or blank/root) | `66.241.125.90` | 3600 (or default) |
| **AAAA** | `@` (or blank/root) | `2a09:8280:1::b6:af1f:0` | 3600 (or default) |

**Option 2: CNAME (Alternative)**

| Type | Name | Value | TTL |
|------|------|-------|-----|
| **CNAME** | `@` | `kn6enwd.trukiq.fly.dev` | 3600 (or default) |

**Note:** Some DNS providers don't allow CNAME on root domain. Use Option 1 if that's the case.

---

#### For www.trukiq.com (WWW Subdomain)

**Option 1: A and AAAA Records**

| Type | Name | Value | TTL |
|------|------|-------|-----|
| **A** | `www` | `66.241.125.90` | 3600 (or default) |
| **AAAA** | `www` | `2a09:8280:1::b6:af1f:0` | 3600 (or default) |

**Option 2: CNAME (Easier - Recommended for www)**

| Type | Name | Value | TTL |
|------|------|-------|-----|
| **CNAME** | `www` | `kn6enwd.trukiq.fly.dev` | 3600 (or default) |

---

### Step 2: DNS Propagation

After adding DNS records:

1. **Wait for DNS propagation** (usually 5-60 minutes, can take up to 48 hours)
2. **Check DNS propagation:**
   ```bash
   # Check A record
   dig trukiq.com A
   
   # Check AAAA record
   dig trukiq.com AAAA
   
   # Or use online tools:
   # https://dnschecker.org
   # https://www.whatsmydns.net
   ```

3. **Verify DNS is correct:**
   ```bash
   flyctl certs check trukiq.com
   flyctl certs check www.trukiq.com
   ```

---

### Step 3: Update AUTH_URL

Once DNS is configured and certificates are issued, update the AUTH_URL:

```bash
# Update AUTH_URL to use custom domain
flyctl secrets set AUTH_URL="https://trukiq.com" --app trukiq

# Restart app to apply changes
flyctl apps restart trukiq
```

---

### Step 4: Verify Domain

After DNS propagates and certificates are issued:

1. **Check certificate status:**
   ```bash
   flyctl certs show trukiq.com
   flyctl certs show www.trukiq.com
   ```

2. **Test the domain:**
   - Visit: https://trukiq.com
   - Visit: https://www.trukiq.com
   - Both should work and show valid SSL certificate

3. **Test authentication:**
   - Sign up at https://trukiq.com
   - Verify redirects work correctly
   - Verify session management works

---

## 📋 DNS Provider Instructions

### Common DNS Providers

#### Cloudflare
1. Go to Cloudflare Dashboard → DNS → Records
2. Add A record: `@` → `66.241.125.90`
3. Add AAAA record: `@` → `2a09:8280:1::b6:af1f:0`
4. Add CNAME record: `www` → `kn6enwd.trukiq.fly.dev`
5. Set proxy status to "DNS only" (gray cloud) for A/AAAA records

#### GoDaddy
1. Go to Domain Manager → DNS
2. Add A record: Host `@`, Points to `66.241.125.90`, TTL 3600
3. Add AAAA record: Host `@`, Points to `2a09:8280:1::b6:af1f:0`, TTL 3600
4. Add CNAME record: Host `www`, Points to `kn6enwd.trukiq.fly.dev`, TTL 3600

#### Namecheap
1. Go to Domain List → Manage → Advanced DNS
2. Add A record: Host `@`, Value `66.241.125.90`, TTL Automatic
3. Add AAAA record: Host `@`, Value `2a09:8280:1::b6:af1f:0`, TTL Automatic
4. Add CNAME record: Host `www`, Value `kn6enwd.trukiq.fly.dev`, TTL Automatic

#### Google Domains
1. Go to DNS → Custom records
2. Add A record: `@` → `66.241.125.90`
3. Add AAAA record: `@` → `2a09:8280:1::b6:af1f:0`
4. Add CNAME record: `www` → `kn6enwd.trukiq.fly.dev`

---

## 🔍 Verification Commands

### Check DNS Records

```bash
# Check A record
dig +short trukiq.com A
# Should return: 66.241.125.90

# Check AAAA record
dig +short trukiq.com AAAA
# Should return: 2a09:8280:1::b6:af1f:0

# Check www CNAME
dig +short www.trukiq.com CNAME
# Should return: kn6enwd.trukiq.fly.dev
```

### Check Certificate Status

```bash
# Check certificate for root domain
flyctl certs show trukiq.com

# Check certificate for www
flyctl certs show www.trukiq.com

# Check certificate status
flyctl certs check trukiq.com
flyctl certs check www.trukiq.com
```

---

## ⚠️ Important Notes

1. **DNS Propagation Time:**
   - Usually takes 5-60 minutes
   - Can take up to 48 hours in rare cases
   - Use DNS checker tools to verify

2. **SSL Certificate:**
   - Fly.io automatically provisions SSL certificates via Let's Encrypt
   - Certificates are issued after DNS is configured correctly
   - Certificates auto-renew

3. **AUTH_URL Update:**
   - **Critical:** Update AUTH_URL after DNS is configured
   - This ensures authentication redirects work correctly
   - Old AUTH_URL will cause authentication issues

4. **Both Domains:**
   - Configure both `trukiq.com` and `www.trukiq.com`
   - Users may type either
   - Consider redirecting one to the other (optional)

---

## 🚀 Quick Setup Summary

1. **Add DNS records** in your domain registrar:
   - A record: `@` → `66.241.125.90`
   - AAAA record: `@` → `2a09:8280:1::b6:af1f:0`
   - CNAME: `www` → `kn6enwd.trukiq.fly.dev`

2. **Wait for DNS propagation** (5-60 minutes)

3. **Check certificate status:**
   ```bash
   flyctl certs check trukiq.com
   ```

4. **Update AUTH_URL:**
   ```bash
   flyctl secrets set AUTH_URL="https://trukiq.com" --app trukiq
   flyctl apps restart trukiq
   ```

5. **Test:**
   - Visit https://trukiq.com
   - Visit https://www.trukiq.com
   - Test sign up and sign in

---

## 📞 Need Help?

**DNS Issues:**
- Check DNS propagation: https://dnschecker.org
- Verify records are correct in your DNS provider
- Wait for full propagation (up to 48 hours)

**Certificate Issues:**
- Run: `flyctl certs check trukiq.com`
- Ensure DNS is correctly configured
- Certificates auto-provision after DNS is correct

**App Issues:**
- Check logs: `flyctl logs --app trukiq`
- Verify AUTH_URL is updated
- Restart app: `flyctl apps restart trukiq`

---

## ✅ Checklist

- [ ] DNS records added in domain registrar
- [ ] DNS propagation verified (5-60 minutes)
- [ ] Certificate status checked: `flyctl certs check trukiq.com`
- [ ] AUTH_URL updated: `flyctl secrets set AUTH_URL="https://trukiq.com"`
- [ ] App restarted: `flyctl apps restart trukiq`
- [ ] Domain tested: https://trukiq.com works
- [ ] Authentication tested: Sign up/sign in works
- [ ] SSL certificate verified (green lock in browser)

---

**Next Steps:** Add DNS records, wait for propagation, then update AUTH_URL!

