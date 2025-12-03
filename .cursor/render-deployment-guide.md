# TrukIQ Render Deployment Guide

## Quick Start (5 minutes)

### Step 1: Sign Up for Render
1. Go to **https://render.com**
2. Click **"Get Started for Free"**
3. Sign up with **GitHub** (recommended)
4. Authorize Render to access your repositories

### Step 2: Create New Web Service
1. In Render dashboard, click **"New +"** → **"Web Service"**
2. Connect your GitHub repository (`bigblackcoder/trukiq`)
3. Configure the service:

| Setting | Value |
|---------|-------|
| **Name** | `trukiq` (or your preferred name) |
| **Region** | Oregon (US West) or closest to you |
| **Branch** | `main` |
| **Root Directory** | `apps/web` |
| **Runtime** | `Node` |
| **Build Command** | `npm install --legacy-peer-deps && npm run build` |
| **Start Command** | `npm start` |
| **Instance Type** | Free |

### Step 3: Add Environment Variables
Click **"Advanced"** and add these environment variables:

```
DATABASE_URL=postgresql://user:password@host:port/database?sslmode=require
AUTH_SECRET=<your-generated-secret>
AUTH_URL=https://trukiq.onrender.com
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=<your-google-maps-key>
NODE_ENV=production
```

**Generate AUTH_SECRET:**
```bash
openssl rand -base64 32
```

### Step 4: Deploy!
1. Click **"Create Web Service"**
2. Wait for build (3-5 minutes first time)
3. Your app will be live at: `https://trukiq.onrender.com`

---

## After Deployment

### 1. Update AUTH_URL
Once you have your Render URL, update the `AUTH_URL` environment variable:
1. Go to your service → **Environment**
2. Update `AUTH_URL` to your actual Render URL
3. Click **Save Changes** (triggers redeploy)

### 2. Run Database Migration
1. Visit your Render URL
2. Sign up for an account
3. Open browser console (F12)
4. Run the migration script from `apps/web/scripts/run-migration-browser.js`

### 3. Test the App
- [ ] Landing page loads
- [ ] Sign up works
- [ ] Sign in works
- [ ] Dashboard loads
- [ ] API endpoints return JSON (not HTML)

---

## Troubleshooting

### Build Fails
- Check build logs in Render dashboard
- Ensure `apps/web` is set as Root Directory
- Verify Node.js version compatibility

### App Crashes on Start
- Check runtime logs in Render
- Verify all environment variables are set
- Check `DATABASE_URL` is correct

### API Returns HTML Instead of JSON
- This should NOT happen on Render (unlike Vercel)
- If it does, check the start command is correct

### Database Connection Issues
- Verify `DATABASE_URL` format
- Ensure SSL mode is `require`
- Check Neon database is accessible

---

## Custom Domain (Optional)

1. Go to your service → **Settings** → **Custom Domains**
2. Add your domain (e.g., `trukiq.com`)
3. Follow DNS instructions
4. SSL certificate is automatic

---

## Free Tier Limitations

Render's free tier:
- ⚠️ Spins down after 15 minutes of inactivity
- ⚠️ First request after spin-down takes ~30 seconds
- ✅ 750 hours/month free
- ✅ Automatic HTTPS
- ✅ GitHub auto-deploy

For production, consider upgrading to Starter ($7/month) for always-on service.

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `AUTH_SECRET` | ✅ | Auth.js secret (generate with openssl) |
| `AUTH_URL` | ✅ | Your Render app URL |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | ✅ | Google Maps API key |
| `NODE_ENV` | ⚠️ | Set to `production` |

---

## Quick Commands

```bash
# Generate AUTH_SECRET
openssl rand -base64 32

# Or use online generator
# https://generate-secret.vercel.app/32
```

---

## Support

If you encounter issues:
1. Check Render's build and runtime logs
2. Verify all environment variables
3. Test database connection
4. Review `.cursor/deployment-checklist.md`

