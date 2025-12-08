# Fly.io Quick Start Deployment

**App:** trukiq  
**Status:** Ready to Deploy

---

## 🚀 Quick Deployment (5 Minutes)

### Step 1: Install Fly CLI & Login

```bash
# Install Fly CLI
curl -L https://fly.io/install.sh | sh

# Login
fly auth login
```

### Step 2: Set Environment Variables

```bash
cd apps/web

# Generate AUTH_SECRET
AUTH_SECRET=$(openssl rand -base64 32)
echo "Your AUTH_SECRET: $AUTH_SECRET"

# Set all secrets
fly secrets set \
  DATABASE_URL="your-neon-database-url" \
  AUTH_SECRET="$AUTH_SECRET" \
  AUTH_URL="https://trukiq.fly.dev" \
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="your-google-maps-key" \
  NODE_ENV="production" \
  -a trukiq
```

### Step 3: Deploy

```bash
cd apps/web
fly deploy -a trukiq
```

### Step 4: Run Migrations

1. Visit: `https://trukiq.fly.dev`
2. Sign up for an account
3. Open browser console (F12)
4. Run migration script from `apps/web/scripts/run-migration-browser.js`

### Step 5: Verify

```bash
# Check status
fly status -a trukiq

# View logs
fly logs -a trukiq

# Open app
fly open -a trukiq
```

---

## ✅ That's It!

Your app should now be live at: `https://trukiq.fly.dev`

For detailed instructions, see: `.cursor/fly-io-deployment-guide.md`

