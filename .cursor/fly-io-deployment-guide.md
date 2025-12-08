# TrukIQ Fly.io Deployment Guide

**Date:** 2025-01-27  
**Platform:** Fly.io  
**Status:** Ready for Deployment

---

## Prerequisites

1. **Fly.io Account**: Sign up at https://fly.io
2. **Fly CLI**: Install the Fly CLI
   ```bash
   curl -L https://fly.io/install.sh | sh
   ```
3. **Database**: Neon PostgreSQL database (or any PostgreSQL database)
4. **Google Maps API Key**: For map functionality

---

## Step 1: Install Fly CLI & Login

```bash
# Install Fly CLI (if not already installed)
curl -L https://fly.io/install.sh | sh

# Login to Fly.io
fly auth login

# Verify installation
fly version
```

---

## Step 2: Review Existing Configuration

Your project already has:
- ✅ `apps/web/fly.toml` - Fly.io configuration
- ✅ `apps/web/Dockerfile` - Docker configuration

Let's verify these are correct for your app.

---

## Step 3: Configure Environment Variables

### Required Environment Variables

You'll need to set these in Fly.io:

```bash
# Database (REQUIRED)
DATABASE_URL=postgresql://user:password@host:port/database?sslmode=require

# Authentication (REQUIRED - generate a new one!)
AUTH_SECRET=your-generated-secret-here

# Authentication URL (REQUIRED - will be your Fly.io app URL)
AUTH_URL=https://your-app-name.fly.dev

# Google Maps (REQUIRED)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-api-key

# Node Environment
NODE_ENV=production
```

### Generate AUTH_SECRET

```bash
openssl rand -base64 32
```

### Set Environment Variables in Fly.io

**Option 1: Using Fly CLI**
```bash
cd apps/web
fly secrets set DATABASE_URL="your-database-url"
fly secrets set AUTH_SECRET="your-generated-secret"
fly secrets set AUTH_URL="https://your-app-name.fly.dev"
fly secrets set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="your-api-key"
fly secrets set NODE_ENV="production"
```

**Option 2: Using Fly.io Dashboard**
1. Go to https://fly.io/dashboard
2. Select your app
3. Go to **Secrets** tab
4. Add each environment variable

---

## Step 4: Review & Update fly.toml

Your existing `fly.toml` is already configured! Here's what you have:

```toml
app = "your-app-name"
primary_region = "iad"  # or your preferred region

[build]
  dockerfile = "Dockerfile"

[env]
  NODE_ENV = "production"
  PORT = "3000"

[http_service]
  internal_port = 3000
  force_https = true
  auto_stop_machines = true
  auto_start_machines = true
  min_machines_running = 0
  processes = ["app"]

[[services]]
  http_checks = []
  internal_port = 3000
  processes = ["app"]
  protocol = "tcp"
  script_checks = []

  [services.concurrency]
    type = "connections"
    hard_limit = 25
    soft_limit = 20

  [[services.ports]]
    force_https = true
    handlers = ["http"]
    port = 80

  [[services.ports]]
    handlers = ["tls", "http"]
    port = 443

  [[services.tcp_checks]]
    grace_period = "1s"
    interval = "15s"
    restart_limit = 0
    timeout = "2s"
```

**Your app is already configured as `trukiq`!**

If you need to change the app name:
```bash
cd apps/web
fly apps create your-new-app-name
fly config save -a your-new-app-name
```

**Note:** Your current configuration:
- App name: `trukiq`
- Region: `iad` (Washington, D.C.)
- Port: `8080`
- Memory: `1gb`
- Auto-stop: `false` (machine stays running)

---

## Step 5: Review & Update Dockerfile

Your Dockerfile should be optimized for production. Let's verify it includes:

- Node.js installation
- Dependencies installation
- Build step
- Production server start

---

## Step 6: Deploy to Fly.io

### First Deployment

```bash
cd apps/web

# Launch the app (first time only)
fly launch

# This will:
# - Ask you to name your app
# - Ask if you want to set up a Postgres database (you can skip if using Neon)
# - Deploy your app
```

### Subsequent Deployments

```bash
cd apps/web

# Deploy updates
fly deploy

# Or deploy with specific app name
fly deploy -a your-app-name
```

---

## Step 7: Verify Deployment

### Check App Status

```bash
fly status -a your-app-name
```

### View Logs

```bash
fly logs -a your-app-name
```

### Open Your App

```bash
fly open -a your-app-name
```

Or visit: `https://your-app-name.fly.dev`

---

## Step 8: Run Database Migrations

After deployment, you need to run database migrations:

### Option 1: Using Browser Console (Recommended)

1. Visit your deployed app: `https://your-app-name.fly.dev`
2. Sign up or sign in
3. Open browser console (F12)
4. Run the migration script from `apps/web/scripts/run-migration-browser.js`

### Option 2: Using Fly.io SSH

```bash
# SSH into your Fly.io app
fly ssh console -a your-app-name

# Then run migration commands (if you have a migration script)
```

### Option 3: Create Migration Endpoint

You can create a one-time migration endpoint that runs on first visit.

---

## Step 9: Post-Deployment Verification

### Test Critical Features

1. **Authentication**
   - [ ] Sign up works
   - [ ] Sign in works
   - [ ] Logout works
   - [ ] Session persists

2. **Dashboard**
   - [ ] Dashboard loads
   - [ ] Telemetry data displays
   - [ ] No console errors

3. **AI Feed**
   - [ ] Feed loads
   - [ ] Accept/reject actions work

4. **Fleet Management**
   - [ ] Trucks list loads
   - [ ] Add/edit truck works

5. **API Endpoints**
   - [ ] All endpoints respond correctly
   - [ ] No 500 errors

### Check Logs

```bash
# View real-time logs
fly logs -a your-app-name

# View specific log lines
fly logs -a your-app-name --limit 100
```

---

## Step 10: Set Up Custom Domain (Optional)

### Add Custom Domain

```bash
fly certs add yourdomain.com -a your-app-name
```

### Update DNS

Follow the DNS instructions provided by Fly.io to point your domain to the app.

### Update AUTH_URL

```bash
fly secrets set AUTH_URL="https://yourdomain.com" -a your-app-name
```

---

## Troubleshooting

### App Won't Start

1. **Check logs:**
   ```bash
   fly logs -a your-app-name
   ```

2. **Check environment variables:**
   ```bash
   fly secrets list -a your-app-name
   ```

3. **Verify Dockerfile:**
   - Make sure build command is correct
   - Check if all dependencies are installed

### Database Connection Issues

1. **Verify DATABASE_URL:**
   ```bash
   fly secrets list -a your-app-name | grep DATABASE_URL
   ```

2. **Test connection:**
   - Check if database allows connections from Fly.io IPs
   - Verify SSL mode is correct

### Authentication Issues

1. **Check AUTH_SECRET:**
   ```bash
   fly secrets list -a your-app-name | grep AUTH_SECRET
   ```

2. **Verify AUTH_URL:**
   - Should match your Fly.io app URL
   - Must use HTTPS

### Performance Issues

1. **Check machine size:**
   ```bash
   fly scale show -a your-app-name
   ```

2. **Scale up if needed:**
   ```bash
   fly scale vm shared-cpu-1x -a your-app-name
   ```

---

## Monitoring & Maintenance

### View Metrics

```bash
fly metrics -a your-app-name
```

### Restart App

```bash
fly apps restart your-app-name
```

### Scale App

```bash
# Scale to 2 instances
fly scale count 2 -a your-app-name

# Scale VM size
fly scale vm shared-cpu-2x -a your-app-name
```

---

## Cost Optimization

### Use Auto-Stop Machines

Your `fly.toml` should have:
```toml
[http_service]
  auto_stop_machines = true
  auto_start_machines = true
  min_machines_running = 0
```

This will:
- Stop machines when not in use
- Start them automatically on first request
- Save costs on low-traffic apps

### Monitor Usage

```bash
fly dashboard -a your-app-name
```

---

## Next Steps

1. ✅ Deploy to Fly.io
2. ✅ Run database migrations
3. ✅ Verify all features work
4. 📋 Set up monitoring
5. 📋 Configure custom domain (optional)
6. 📋 Set up CI/CD for automatic deployments (optional)

---

## Quick Reference Commands

```bash
# Deploy
cd apps/web && fly deploy

# View logs
fly logs -a your-app-name

# Check status
fly status -a your-app-name

# Set secret
fly secrets set KEY="value" -a your-app-name

# View secrets
fly secrets list -a your-app-name

# SSH into app
fly ssh console -a your-app-name

# Open app
fly open -a your-app-name

# Restart app
fly apps restart your-app-name
```

---

## Support

- **Fly.io Docs**: https://fly.io/docs
- **Fly.io Community**: https://community.fly.io
- **Fly.io Status**: https://status.fly.io

