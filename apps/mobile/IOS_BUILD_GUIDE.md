# TrukIQ iOS App — Build & App Store Deployment Guide

## Overview

TrukIQ is built with **Expo SDK 53** + **React Native 0.79** using the managed workflow. 
iOS builds and App Store submissions are handled through **EAS Build** (Expo Application Services).

---

## Prerequisites

### 1. Install Tools
```bash
# Install EAS CLI globally
npm install -g eas-cli

# Install dependencies
cd apps/mobile
npm install
```

### 2. Create an Expo Account
```bash
eas login
# Or sign up at https://expo.dev/signup
```

### 3. Apple Developer Account
- Enroll at [developer.apple.com](https://developer.apple.com) ($99/year)
- Note your **Apple Team ID** (found in Membership → Team ID)
- Create an **App Store Connect** app listing to get your **ASC App ID**

---

## First-Time Setup

### Step 1: Link to EAS
```bash
cd apps/mobile
eas init
```
This will:
- Create a project on expo.dev
- Generate an EAS Project ID
- You'll need to update `app.json` → `expo.extra.eas.projectId` and `expo.updates.url` with the generated ID

### Step 2: Update `app.json` Placeholders
Open `app.json` and replace:
- `YOUR_EAS_PROJECT_ID` → the project ID from `eas init` (appears twice)

### Step 3: Update `eas.json` Apple Credentials
Open `eas.json` and replace in the `submit.production.ios` section:
- `YOUR_APPLE_ID@email.com` → your Apple Developer email
- `YOUR_APP_STORE_CONNECT_APP_ID` → App Store Connect app ID (numeric)
- `YOUR_APPLE_TEAM_ID` → your Apple Developer Team ID

### Step 4: Configure Environment
The `.env` file is already set up with defaults pointing to `https://trukiq-app.vercel.app`.
Verify the values are correct:
```bash
cat .env
```

---

## Building for iOS

### Development Build (iOS Simulator)
```bash
npm run build:dev:sim
```

### Development Build (Physical Device)
```bash
npm run build:dev
```
This creates a development client with hot-reload for testing on a physical device.

### Preview Build (TestFlight / Internal Testing)
```bash
npm run build:preview
```
Creates an ad-hoc build for internal testers.

### Production Build (App Store)
```bash
npm run build:prod
```
Creates an optimized, signed build ready for App Store submission.

---

## Submitting to the App Store

### Option A: Build + Auto-Submit
```bash
npm run build:submit:ios
```
Builds and automatically submits to App Store Connect in one step.

### Option B: Submit an Existing Build
```bash
npm run submit:ios
```
Submits the latest production build to App Store Connect.

### After Submission
1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Select your "TrukIQ" app
3. Fill in:
   - App description, keywords, screenshots
   - Privacy policy URL
   - Support URL
4. Submit for **App Review**

---

## App Store Requirements Checklist

- [ ] **App Icon**: Replace `assets/images/icon.png` with a 1024×1024 TrukIQ icon (no transparency, no rounded corners)
- [ ] **Splash Screen**: Replace `assets/images/splash-icon.png` with your logo
- [ ] **Screenshots**: Prepare screenshots for iPhone 6.7" (required) and iPad 12.9" (if supporting tablets)
- [ ] **Privacy Policy**: Must have a public URL for your privacy policy
- [ ] **App Description**: Write a compelling description for the App Store listing
- [ ] **Keywords**: Choose relevant keywords (trucking, fleet, fuel, logistics, etc.)
- [ ] **Apple Developer License**: Active $99/year membership
- [ ] **EAS Project**: Linked via `eas init`

---

## OTA Updates (Post-Launch)

After publishing to the App Store, you can push JavaScript updates without going through App Review:

```bash
npm run update
```

This uses `expo-updates` to push OTA (over-the-air) updates to users instantly.
Only JavaScript/asset changes can be pushed this way. Native code changes require a new App Store build.

---

## Local Development

### Run on iOS Simulator
```bash
npm run ios:sim
```

### Run on Device (requires prebuild)
```bash
npm run prebuild:clean
npm run ios
```

---

## Environment Variables

All env vars are baked into the build via EAS. They are defined in:
- `.env` — local development
- `eas.json` → `build.base.env` — EAS cloud builds

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_BASE_URL` | API base URL (your Vercel deployment) |
| `EXPO_PUBLIC_PROXY_BASE_URL` | Auth proxy URL (same as base URL) |
| `EXPO_PUBLIC_HOST` | Host header for API requests |
| `EXPO_PUBLIC_PROJECT_GROUP_ID` | Project identifier for auth token storage |

---

## Architecture Notes

- **Navigation**: File-based routing via `expo-router` with tab layout (Dashboard, Feed, Map, Fuel, Calculator, Fleet)
- **State**: Zustand for auth, React Query for server state
- **Auth**: JWT stored in `expo-secure-store`, WebView-based sign-in flow
- **API**: All `/api/*` calls are intercepted by a custom fetch polyfill that prepends the base URL and attaches the JWT
- **Native modules**: Location, camera, notifications, maps, haptics, secure storage
