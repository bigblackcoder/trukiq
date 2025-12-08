# Fly.io Deployment Checklist

**App Name:** trukiq  
**Region:** iad (Washington, D.C.)  
**Status:** Ready for Deployment

---

## Pre-Deployment Checklist

### 1. Fly.io Account & CLI Setup
- [ ] Sign up for Fly.io account at https://fly.io
- [ ] Install Fly CLI: `curl -L https://fly.io/install.sh | sh`
- [ ] Login: `fly auth login`
- [ ] Verify: `fly version`

### 2. Database Setup
- [ ] Neon PostgreSQL database created (or existing database ready)
- [ ] Database connection string obtained
- [ ] Database allows connections from Fly.io IPs
- [ ] SSL mode configured correctly

### 3. Environment Variables Prepared
- [ ] `DATABASE_URL` - PostgreSQL connection string
- [ ] `AUTH_SECRET` - Generated using `openssl rand -base64 32`
- [ ] `AUTH_URL` - Will be `https://trukiq.fly.dev` (or your custom domain)
- [ ] `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` - Google Maps API key
- [ ] `NODE_ENV=production`

### 4. Code Review
- [ ] All code committed to Git
- [ ] No sensitive data in code
- [ ] `.env` files in `.gitignore`
- [ ] Build works locally: `npm run build`

---

## Deployment Steps

### Step 1: First-Time Setup

```bash
cd apps/web

# Login to Fly.io (if not already)
fly auth login

# Launch app (first time only - will create app)
fly launch
```

**During `fly launch`, you'll be asked:**
- App name: `trukiq` (or your preferred name)
- Region: `iad` (or choose closest to your users)
- Postgres database: **Skip** (you're using Neon)
- Redis: **Skip** (not needed)

### Step 2: Set Environment Variables

```bash
# Set all required secrets
fly secrets set DATABASE_URL="your-neon-database-url" -a trukiq
fly secrets set AUTH_SECRET="your-generated-secret" -a trukiq
fly secrets set AUTH_URL="https://trukiq.fly.dev" -a trukiq
fly secrets set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="your-google-maps-key" -a trukiq
fly secrets set NODE_ENV="production" -a trukiq
```

**Generate AUTH_SECRET:**
```bash
openssl rand -base64 32
```

### Step 3: Deploy

```bash
cd apps/web
fly deploy -a trukiq
```

**Watch the deployment:**
- Build will take 3-5 minutes
- Watch for any errors in the build logs
- Deployment will automatically start the app

### Step 4: Verify Deployment

```bash
# Check app status
fly status -a trukiq

# View logs
fly logs -a trukiq

# Open app in browser
fly open -a trukiq
```

### Step 5: Run Database Migrations

1. **Visit your app:** `https://trukiq.fly.dev`
2. **Sign up** for a new account (or sign in)
3. **Open browser console** (F12)
4. **Run migration script:**
   - Copy contents from `apps/web/scripts/run-migration-browser.js`
   - Paste into console and run
   - Verify migration succeeded

**Or use the migration HTML page:**
- Visit: `https://trukiq.fly.dev/run-migration.html`
- Click "Run Migration" button
- Verify success message

---

## Post-Deployment Verification

### Critical Features Test

- [ ] **Authentication**
  - [ ] Sign up works
  - [ ] Sign in works
  - [ ] Logout works
  - [ ] Session persists across page refreshes

- [ ] **Dashboard**
  - [ ] Dashboard loads without errors
  - [ ] Telemetry data displays
  - [ ] Fuel data displays
  - [ ] Truck location map works
  - [ ] No console errors

- [ ] **AI Feed**
  - [ ] Feed page loads
  - [ ] Feed items display (or empty state shows)
  - [ ] Accept action works (if items available)
  - [ ] Reject action works (if items available)
  - [ ] Filters work
  - [ ] Pagination works

- [ ] **Fleet Management**
  - [ ] Trucks list loads
  - [ ] Add truck form works
  - [ ] Edit truck works
  - [ ] Delete truck works
  - [ ] Role-based access control works

- [ ] **Weight Calculator**
  - [ ] Calculator loads
  - [ ] Calculation works
  - [ ] Results display correctly
  - [ ] Regulatory data loads

- [ ] **Settings & Profile**
  - [ ] Profile page loads
  - [ ] Profile updates work
  - [ ] AI settings save/load
  - [ ] Subscription plan displays

- [ ] **Global Search**
  - [ ] Search bar works
  - [ ] Search results display
  - [ ] Search across entities works

### API Endpoints Test

- [ ] `/api/trucks` - Returns trucks or empty array
- [ ] `/api/telemetry/[truckId]` - Returns telemetry data
- [ ] `/api/ai/feed` - Returns feed items
- [ ] `/api/weight-calculator` - Calculates weight
- [ ] `/api/user/profile` - Returns user profile
- [ ] All endpoints return proper responses (no 500 errors)

### Performance Check

- [ ] Page load time < 5 seconds
- [ ] API response time < 2 seconds
- [ ] No memory leaks (check logs)
- [ ] Images load correctly

---

## Monitoring & Maintenance

### View Logs

```bash
# Real-time logs
fly logs -a trukiq

# Last 100 lines
fly logs -a trukiq --limit 100

# Follow logs
fly logs -a trukiq --follow
```

### Check Status

```bash
# App status
fly status -a trukiq

# Machine status
fly machines list -a trukiq

# Metrics
fly metrics -a trukiq
```

### Restart App

```bash
fly apps restart trukiq
```

### Scale App (if needed)

```bash
# Scale to 2 instances
fly scale count 2 -a trukiq

# Scale VM size (if needed)
fly scale vm shared-cpu-2x -a trukiq
```

---

## Troubleshooting

### App Won't Start

1. **Check logs:**
   ```bash
   fly logs -a trukiq
   ```

2. **Check secrets:**
   ```bash
   fly secrets list -a trukiq
   ```

3. **Verify build:**
   ```bash
   # Test build locally first
   cd apps/web
   npm run build
   ```

### Database Connection Issues

1. **Verify DATABASE_URL:**
   ```bash
   fly secrets list -a trukiq | grep DATABASE_URL
   ```

2. **Check database:**
   - Verify database is accessible
   - Check if SSL is required
   - Verify connection string format

### Authentication Issues

1. **Check AUTH_SECRET:**
   ```bash
   fly secrets list -a trukiq | grep AUTH_SECRET
   ```

2. **Verify AUTH_URL:**
   - Should match your Fly.io app URL
   - Must use HTTPS
   - No trailing slash

### Build Failures

1. **Check Dockerfile:**
   - Verify Node.js version matches
   - Check build command
   - Verify all dependencies

2. **Check package.json:**
   - Verify build script
   - Check for missing dependencies

---

## Cost Optimization

### Current Configuration

Your `fly.toml` has:
- `auto_stop_machines = false` - Machine stays running
- `min_machines_running = 1` - Always 1 machine running
- `memory = "1gb"` - 1GB RAM
- `cpu_kind = "shared"` - Shared CPU

### To Save Costs (Lower Traffic)

Update `fly.toml`:
```toml
[http_service]
  auto_stop_machines = true
  auto_start_machines = true
  min_machines_running = 0
```

This will:
- Stop machine when idle
- Start automatically on first request
- Save costs when not in use

**Note:** First request after idle will be slower (~10-30 seconds to start)

---

## Custom Domain (Optional)

### Add Domain

```bash
fly certs add yourdomain.com -a trukiq
```

### Update DNS

Follow Fly.io instructions to add DNS records.

### Update AUTH_URL

```bash
fly secrets set AUTH_URL="https://yourdomain.com" -a trukiq
fly apps restart trukiq
```

---

## Quick Reference

```bash
# Deploy
cd apps/web && fly deploy -a trukiq

# View logs
fly logs -a trukiq

# Check status
fly status -a trukiq

# Set secret
fly secrets set KEY="value" -a trukiq

# View secrets
fly secrets list -a trukiq

# Restart
fly apps restart trukiq

# Open app
fly open -a trukiq
```

---

## Next Steps After Deployment

1. ✅ App deployed and running
2. ✅ Database migrations complete
3. ✅ All features verified
4. 📋 Set up monitoring/alerts
5. 📋 Configure custom domain (optional)
6. 📋 Set up CI/CD for auto-deploy (optional)
7. 📋 Monitor user feedback
8. 📋 Iterate based on usage

---

## Support

- **Fly.io Docs**: https://fly.io/docs
- **Fly.io Community**: https://community.fly.io
- **Fly.io Status**: https://status.fly.io

