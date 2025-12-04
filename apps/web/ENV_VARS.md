# TrukIQ Environment Variables

## Phase 2 - ELD & Fuel Card Integration

### Required for ELD Integration

```bash
# Samsara OAuth (get from https://developers.samsara.com)
SAMSARA_CLIENT_ID=your_samsara_client_id
SAMSARA_CLIENT_SECRET=your_samsara_client_secret

# Motive OAuth (get from https://developer.gomotive.com) - Optional for MVP
MOTIVE_CLIENT_ID=your_motive_client_id
MOTIVE_CLIENT_SECRET=your_motive_client_secret
```

### Required for Fuel Card Integration

```bash
# WEX/EFS API (get from https://developer.wexinc.com)
WEX_API_KEY=your_wex_api_key
WEX_API_SECRET=your_wex_api_secret
```

### Required for Security

```bash
# Token encryption key - MUST be 32 bytes (64 hex chars)
# Generate with: openssl rand -hex 32
ENCRYPTION_KEY=your_64_character_hex_key

# Cron job authentication
# Generate with: openssl rand -hex 32
CRON_SECRET=your_secure_cron_secret
```

### Required for GitHub Actions Cron

Set these in your GitHub repository secrets (Settings > Secrets and variables > Actions):

```
APP_URL=https://your-app.fly.dev
CRON_SECRET=same_as_above_cron_secret
```

---

## How to Set on Fly.io

```bash
# Set individual secrets
flyctl secrets set SAMSARA_CLIENT_ID=xxx
flyctl secrets set SAMSARA_CLIENT_SECRET=xxx
flyctl secrets set ENCRYPTION_KEY=$(openssl rand -hex 32)
flyctl secrets set CRON_SECRET=$(openssl rand -hex 32)

# Or set all at once
flyctl secrets set \
  SAMSARA_CLIENT_ID=xxx \
  SAMSARA_CLIENT_SECRET=xxx \
  ENCRYPTION_KEY=xxx \
  CRON_SECRET=xxx

# Verify secrets are set
flyctl secrets list
```

---

## Samsara OAuth Setup

1. Go to https://developers.samsara.com
2. Create a new application
3. Set OAuth callback URL: `https://your-app.fly.dev/api/integrations/eld/samsara/callback`
4. Request these scopes:
   - `vehicles:read`
   - `vehicle_stats:read`
   - `eld_compliance:read`
5. Copy Client ID and Client Secret

---

## Database Migration

Before deploying, run the Phase 2 migration on your Neon database:

```bash
# Option 1: Using psql
psql $DATABASE_URL -f apps/web/scripts/phase2-eld-fuelcard-migration.sql

# Option 2: Copy SQL and run in Neon Console
# Go to https://console.neon.tech > SQL Editor > paste contents
```

---

## Verification Checklist

After setting environment variables and deploying:

- [ ] `GET /api/cron/integrations` returns `{"status": "ok", "configured": true}`
- [ ] Samsara OAuth flow redirects correctly
- [ ] `/settings/integrations` page loads
- [ ] GitHub Actions cron runs successfully (check Actions tab)
