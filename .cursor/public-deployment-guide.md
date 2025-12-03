# Making TrukIQ Public - Quick Deployment Guide

**Goal:** Deploy TrukIQ to a public URL so you can share it with others.

---

## 🚀 Recommended: Vercel (Easiest & Already Configured)

Your project already has `@vercel/react-router` installed, so Vercel is the best choice!

### Why Vercel?
- ✅ **Already configured** for your React Router v7 app
- ✅ **Free tier** available (perfect for showing people)
- ✅ **Automatic HTTPS** (secure by default)
- ✅ **Easy setup** (5 minutes)
- ✅ **Automatic deployments** from Git

### Quick Steps:

#### 1. Prepare Your Code
```bash
# Make sure everything is committed
cd /Users/jacklu/Documents/trukiq/trukiq
git add .
git commit -m "Ready for public deployment"
git push origin main  # or your branch name
```

#### 2. Sign Up for Vercel
1. Go to **https://vercel.com**
2. Click **"Sign Up"**
3. Sign up with **GitHub** (recommended - easiest)
4. Authorize Vercel to access your repositories

#### 3. Deploy Your App
1. In Vercel dashboard, click **"Add New Project"**
2. **Import** your Git repository (trukiq)
3. Vercel will auto-detect settings, but verify:
   - **Framework Preset:** Other (or React Router if available)
   - **Root Directory:** `apps/web`
   - **Build Command:** `npm run build`
   - **Output Directory:** `.vercel/output` (or leave default)
   - **Install Command:** `npm install --legacy-peer-deps`

#### 4. Add Environment Variables
Before deploying, click **"Environment Variables"** and add:

```bash
# Required - Database
DATABASE_URL=postgresql://user:password@host:port/database?sslmode=require

# Required - Authentication (generate a new one!)
AUTH_SECRET=your-generated-secret-here

# Required - Will be set automatically, but you can override
AUTH_URL=https://your-app-name.vercel.app

# Required - Google Maps
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-api-key

# Optional
NODE_ENV=production
```

**Generate AUTH_SECRET:**
```bash
openssl rand -base64 32
```

#### 5. Deploy!
1. Click **"Deploy"**
2. Wait 2-3 minutes for build
3. Your app will be live at: `https://your-app-name.vercel.app`

#### 6. ⚠️ CRITICAL: Disable Vercel Authentication
**This step is essential!** By default, Vercel may enable "Vercel Authentication" which blocks all API routes.

1. Go to your **Project Dashboard** in Vercel
2. Click **Settings** → **Deployment Protection**
3. Find **"Vercel Authentication"**
4. Set it to **"Disabled"** or **"Only Preview Deployments"**
5. Save changes (takes effect immediately)

**Why?** Vercel Authentication intercepts ALL requests (including `/api/*` routes) and returns an HTML login page instead of your API responses. This causes the "Unexpected token '<'" auth error.

#### 8. Run Database Migration
After deployment:
1. Visit your live URL
2. **Sign up** for a new account (or sign in)
3. Open **browser console** (F12)
4. Copy and paste the migration script from `apps/web/scripts/run-migration-browser.js`
5. Verify migration succeeded

#### 9. Share Your App! 🎉
Your app is now public at: `https://your-app-name.vercel.app`

---

## Alternative Options

### Option 2: Railway (If You Need Database Included)

**Why Railway?**
- ✅ Includes PostgreSQL database
- ✅ $5 free credit/month
- ✅ Simple setup

**Steps:**
1. Go to **https://railway.app**
2. Sign up with GitHub
3. Click **"New Project"** → **"Deploy from GitHub repo"**
4. Add **PostgreSQL** database (Railway provides `DATABASE_URL`)
5. Configure environment variables
6. Deploy!

### Option 3: Render (Simple Alternative)

**Why Render?**
- ✅ Free tier available
- ✅ Built-in PostgreSQL
- ✅ Easy setup

**Steps:**
1. Go to **https://render.com**
2. Sign up with GitHub
3. Create **Web Service** from your repo
4. Add **PostgreSQL** database
5. Configure environment variables
6. Deploy!

---

## Pre-Deployment Checklist

Before deploying, make sure:

- [ ] Code is committed and pushed to Git
- [ ] Database is ready (Neon PostgreSQL or platform's database)
- [ ] `AUTH_SECRET` is generated (use `openssl rand -base64 32`)
- [ ] Google Maps API key is ready
- [ ] All environment variables are documented
- [ ] `.env` file is NOT committed (should be in `.gitignore`)

---

## Environment Variables Quick Reference

### Required Variables:
```bash
DATABASE_URL=postgresql://user:password@host:port/database?sslmode=require
AUTH_SECRET=<generate-with-openssl-rand-base64-32>
AUTH_URL=https://your-app.vercel.app
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-key-here
```

### Generate AUTH_SECRET:
```bash
# Mac/Linux:
openssl rand -base64 32

# Or use online: https://generate-secret.vercel.app/32
```

---

## Post-Deployment Steps

### 1. Verify It Works
- [ ] Visit your public URL
- [ ] Sign up for an account
- [ ] Sign in
- [ ] Check that pages load

### 2. Run Database Migration
- [ ] Sign in to your deployed app
- [ ] Open browser console (F12)
- [ ] Run migration script
- [ ] Verify success

### 3. Test Critical Features
- [ ] Dashboard loads
- [ ] Google Maps displays
- [ ] API endpoints work
- [ ] No console errors

### 4. Share!
- [ ] Test the public URL yourself
- [ ] Share with your team/users
- [ ] Monitor for any issues

---

## Custom Domain (Optional)

Want a custom domain like `trukiq.com`?

### Vercel:
1. Go to **Project Settings** → **Domains**
2. Add your domain
3. Follow DNS instructions
4. Wait for SSL certificate (automatic)

---

## Troubleshooting

### "Unexpected token '<'" Auth Error
**Symptom:** Console shows `Unexpected token '<', "<!DOCTYPE "... is not valid JSON`

**Cause:** Vercel Authentication is enabled, blocking API routes

**Fix:**
1. Go to Vercel → Project Settings → Deployment Protection
2. Disable "Vercel Authentication" or set to "Only Preview Deployments"
3. Changes take effect immediately (no redeploy needed)

### Build Fails
- Check build logs in Vercel dashboard
- Verify `package.json` has correct scripts
- Ensure `apps/web` is the root directory

### Database Connection Issues
- Verify `DATABASE_URL` is correct
- Check database allows connections from Vercel IPs
- Ensure SSL mode is `require`

### Environment Variables Not Working
- Variables are case-sensitive
- Redeploy after adding variables
- Check variable names match exactly

### App Not Loading
- Check deployment logs
- Verify build succeeded
- Check browser console for errors

### API Routes Return HTML Instead of JSON
**Symptom:** All `/api/*` routes return HTML page

**Causes:**
1. Vercel Authentication is enabled (most common)
2. `AUTH_SECRET` environment variable not set
3. Framework detection issue

**Fixes:**
1. Disable Vercel Authentication (see above)
2. Verify `AUTH_SECRET` is set in Vercel environment variables
3. Check `vercel.json` doesn't override framework detection

---

## Cost Comparison

| Platform | Free Tier | Best For |
|----------|-----------|----------|
| **Vercel** | ✅ Yes | React Router apps (YOUR CASE) |
| Railway | ✅ $5 credit | Full-stack with database |
| Render | ✅ Limited | Simple apps |

---

## Quick Start Command Summary

```bash
# 1. Commit your code
git add .
git commit -m "Ready for deployment"
git push

# 2. Generate AUTH_SECRET
openssl rand -base64 32

# 3. Go to vercel.com and deploy!
# 4. Add environment variables
# 5. Deploy and share!
```

---

## Need Help?

If you get stuck:
1. Check Vercel's deployment logs
2. Verify all environment variables are set
3. Test database connection
4. Check browser console for errors
5. Review `.cursor/deployment-checklist.md` for detailed steps

---

## 🎉 You're Ready!

Your app is production-ready. Just follow the Vercel steps above and you'll have a public URL in minutes!

**Recommended Next Step:** Start with Vercel - it's the fastest and easiest option for your setup.
