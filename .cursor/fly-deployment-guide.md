# TrukIQ Fly.io Deployment Guide (FREE!)

## Why Fly.io?
- ✅ **100% FREE** for small apps (3 shared VMs)
- ✅ **Always-on** (no spin-down like Render free tier)
- ✅ Full Node.js server support
- ✅ Global edge deployment
- ✅ Automatic HTTPS

## Quick Start (10 minutes)

### Step 1: Install Fly CLI
```bash
# Mac
curl -L https://fly.io/install.sh | sh

# Or use Homebrew
brew install flyctl

# Verify installation
flyctl version
```

### Step 2: Sign Up / Login
```bash
flyctl auth signup
# Or if you already have an account:
flyctl auth login
```

### Step 3: Navigate to Your App
```bash
cd /Users/jacklu/Documents/trukiq/trukiq/apps/web
```

### Step 4: Launch Your App
```bash
flyctl launch
```

**During setup, you'll be asked:**
- **App name:** `trukiq` (or choose your own)
- **Region:** Choose closest to you (e.g., `iad` for US East)
- **Postgres:** Say **No** (you're using Neon)
- **Redis:** Say **No**

### Step 5: Set Environment Variables
```bash
# Set all required environment variables
flyctl secrets set \
  DATABASE_URL="postgresql://user:password@host:port/database?sslmode=require" \
  AUTH_SECRET="$(openssl rand -base64 32)" \
  AUTH_URL="https://trukiq.fly.dev" \
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="your-google-maps-key" \
  NODE_ENV="production"
```

**Generate AUTH_SECRET:**
```bash
openssl rand -base64 32
```

### Step 6: Deploy!
```bash
flyctl deploy
```

Wait 2-3 minutes for build and deployment.

### Step 7: Update AUTH_URL
After deployment, you'll get a URL like `https://trukiq.fly.dev`. Update AUTH_URL:

```bash
flyctl secrets set AUTH_URL="https://trukiq.fly.dev"
```

This will trigger a redeploy automatically.

---

## After Deployment

### 1. Run Database Migration
1. Visit your Fly.io URL: `https://trukiq.fly.dev`
2. Sign up for an account
3. Open browser console (F12)
4. Run the migration script from `apps/web/scripts/run-migration-browser.js`

### 2. Test the App
- [ ] Landing page loads
- [ ] Sign up works
- [ ] Sign in works
- [ ] Dashboard loads
- [ ] API endpoints return JSON (not HTML) ✅

---

## Useful Fly.io Commands

```bash
# View logs
flyctl logs

# Check app status
flyctl status

# Open app in browser
flyctl open

# SSH into your app
flyctl ssh console

# View environment variables
flyctl secrets list

# Update environment variable
flyctl secrets set KEY="value"

# Scale your app (if needed)
flyctl scale count 1

# View metrics
flyctl metrics
```

---

## Troubleshooting

### Build Fails
```bash
# Check build logs
flyctl logs

# Try building locally first
npm install --legacy-peer-deps
npm run build
```

### App Crashes
```bash
# Check runtime logs
flyctl logs

# Verify secrets are set
flyctl secrets list
```

### Database Connection Issues
- Verify `DATABASE_URL` is correct
- Ensure SSL mode is `require`
- Check Neon database allows connections from Fly.io IPs

### Port Issues
- Fly.io automatically sets `PORT=8080`
- Your app should use `process.env.PORT` or default to 8080
- Check `fly.toml` has `internal_port = 8080`

---

## Free Tier Limits

Fly.io free tier includes:
- ✅ 3 shared VMs (256MB RAM each)
- ✅ 3GB persistent volume storage
- ✅ 160GB outbound data transfer/month
- ✅ Always-on (no spin-down)
- ✅ Global edge network

**For production:** Consider upgrading to paid plan ($5-10/month) for more resources.

---

## Custom Domain (Optional)

1. Add your domain:
```bash
flyctl certs add trukiq.com
```

2. Follow DNS instructions
3. SSL certificate is automatic

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `AUTH_SECRET` | ✅ | Auth.js secret (generate with openssl) |
| `AUTH_URL` | ✅ | Your Fly.io app URL |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | ✅ | Google Maps API key |
| `NODE_ENV` | ⚠️ | Set to `production` |
| `PORT` | ⚠️ | Auto-set by Fly.io (8080) |

---

## Quick Commands Summary

```bash
# 1. Install Fly CLI
curl -L https://fly.io/install.sh | sh

# 2. Login
flyctl auth login

# 3. Navigate to app
cd apps/web

# 4. Launch
flyctl launch

# 5. Set secrets
flyctl secrets set DATABASE_URL="..." AUTH_SECRET="..." AUTH_URL="..." NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="..." NODE_ENV="production"

# 6. Deploy
flyctl deploy

# 7. Open app
flyctl open
```

---

## Support

If you encounter issues:
1. Check logs: `flyctl logs`
2. Verify secrets: `flyctl secrets list`
3. Check status: `flyctl status`
4. Review Fly.io docs: https://fly.io/docs

