# TrukIQ Mobile Application - Architecture Document

## Overview

The TrukIQ mobile application is a cross-platform mobile app built with Expo (React Native). It provides truck drivers with on-the-go access to fleet management, telemetry, fuel tracking, and mapping features.

## Technology Stack

| Category | Technology | Version | Purpose |
|----------|------------|---------|---------|
| **Framework** | Expo | SDK 53 | React Native development platform |
| **Navigation** | Expo Router | 5.1.0 | File-based navigation |
| **UI Animations** | Moti + Reanimated | 0.30.0 / 3.17.4 | Smooth animations |
| **Maps** | React Native Maps | 1.20.1 | Map integration |
| **State** | Zustand | 5.0.3 | Client state management |
| **Data Fetching** | TanStack Query | 5.72.2 | Server state management |
| **Graphics** | Expo GL + Three.js | - | 3D graphics support |
| **Media** | Expo AV/Audio/Video | - | Media playback |
| **Language** | TypeScript | 5.8.3 | Type safety |

## Architecture Pattern

```
┌─────────────────────────────────────────────────────────────────┐
│                     Mobile Device (iOS/Android)                 │
├─────────────────────────────────────────────────────────────────┤
│  Expo Application                                               │
│  ├── Expo Router (file-based navigation)                        │
│  ├── Tab Navigation ((tabs)/ directory)                         │
│  ├── Zustand Stores (client state)                              │
│  ├── TanStack Query (server state cache)                        │
│  └── Native Modules (camera, location, sensors)                 │
├─────────────────────────────────────────────────────────────────┤
│                      Authentication                             │
│  └── WebView-based auth (connects to web app)                   │
├─────────────────────────────────────────────────────────────────┤
│                    Web Application API                          │
│  └── /api/* endpoints (shared with web)                         │
└─────────────────────────────────────────────────────────────────┘
```

## Directory Structure

```
apps/mobile/
├── src/
│   ├── app/                    # Expo Router screens
│   │   ├── (tabs)/            # Tab-based navigation
│   │   │   ├── index.jsx      # Dashboard tab
│   │   │   ├── fleet.jsx      # Fleet management
│   │   │   ├── fuel.jsx       # Fuel tracking
│   │   │   ├── map.jsx        # Map view
│   │   │   ├── calculator.jsx # Weight calculator
│   │   │   └── _layout.jsx    # Tab bar layout
│   │   ├── _layout.jsx        # Root layout
│   │   ├── index.jsx          # Entry/splash
│   │   └── +not-found.tsx     # 404 screen
│   ├── utils/
│   │   ├── auth/              # Authentication
│   │   │   ├── useAuth.js
│   │   │   ├── useUser.js
│   │   │   ├── useAuthModal.jsx
│   │   │   ├── AuthWebView.jsx
│   │   │   ├── store.js
│   │   │   └── index.js
│   │   ├── useUpload.js
│   │   ├── usePreventBack.js
│   │   └── useHandleStreamResponse.js
│   ├── components/
│   │   └── KeyboardAvoidingAnimatedView.jsx
│   └── __create/              # Platform internals
├── assets/                    # Images, fonts
├── patches/                   # Package patches
├── polyfills/                 # Web polyfills
├── App.tsx                    # Entry point
├── app.json                   # Expo config
├── metro.config.js            # Metro bundler
└── package.json
```

## Navigation Architecture

### Tab Navigation

The app uses a bottom tab navigation with 5 main screens:

```
Tab Bar
├── Dashboard (index)    # Home/overview
├── Fleet                # Truck management
├── Fuel                 # Fuel tracking
├── Map                  # Location/routing
└── Calculator           # Weight tools
```

### Screen Flow

```
App Launch
    │
    ▼
Entry Screen (index.jsx)
    │
    ▼
Authentication Check
    │
    ├── Not Authenticated → Auth Modal → WebView Auth
    │
    └── Authenticated → Tab Navigation
                            │
                            ▼
                      Tab Screens
```

## Authentication Architecture

The mobile app uses WebView-based authentication that delegates to the web application:

```
Mobile App                          Web App
    │                                   │
    ├── Opens AuthWebView ──────────────┤
    │                                   │
    │                           /account/signin
    │                                   │
    │   ◄────── Token/Session ──────────┤
    │                                   │
    ├── Stores in SecureStore           │
    │                                   │
    └── API calls with auth ────────────┤
                                        │
                                   /api/* endpoints
```

### Auth Store (Zustand)

```javascript
// src/utils/auth/store.js
{
  user: null,
  token: null,
  isAuthenticated: false,
  login: (user, token) => {...},
  logout: () => {...},
}
```

## Native Capabilities

The app leverages these Expo modules:

| Module | Purpose |
|--------|---------|
| `expo-location` | GPS tracking for truck location |
| `expo-camera` | Document scanning |
| `expo-image-picker` | Photo upload |
| `expo-secure-store` | Secure token storage |
| `expo-notifications` | Push notifications |
| `expo-sensors` | Device motion/orientation |
| `expo-calendar` | Schedule integration |
| `expo-contacts` | Contact access |
| `expo-clipboard` | Copy/paste |
| `expo-haptics` | Tactile feedback |
| `expo-audio/video` | Media playback |

## State Management

### Global State (Zustand)

```javascript
// Auth state
const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  // ...
}));
```

### Server State (TanStack Query)

```javascript
// Data fetching
const { data: trucks } = useQuery({
  queryKey: ['trucks'],
  queryFn: () => fetch('/api/trucks').then(r => r.json()),
});
```

## Platform Configuration

### Expo Config (app.json)

```json
{
  "expo": {
    "name": "TrukIQ Mobile",
    "orientation": "portrait",
    "newArchEnabled": true,
    "ios": {
      "supportsTablet": true
    },
    "android": {
      "permissions": ["RECORD_AUDIO", "MODIFY_AUDIO_SETTINGS"]
    },
    "plugins": [
      "expo-router",
      "expo-splash-screen",
      "expo-audio",
      "expo-video"
    ]
  }
}
```

### EAS Build Configuration

```json
// eas.json
{
  "build": {
    "development": {...},
    "preview": {...},
    "production": {...}
  }
}
```

## Key Design Decisions

### 1. WebView Authentication
Rather than implementing native OAuth flows, the app reuses web authentication via WebView. This ensures:
- Single auth implementation
- Consistent user experience
- Easier maintenance

### 2. Shared API Layer
Mobile consumes the same `/api/*` endpoints as web, enabling:
- Code reuse for business logic
- Consistent data models
- Single source of truth

### 3. Expo SDK 53
Using the latest Expo SDK with New Architecture enabled for:
- Better performance
- Fabric renderer
- TurboModules support

### 4. File-Based Routing
Expo Router provides Next.js-style file-based routing:
- `(tabs)/` for tab groups
- `[param]` for dynamic routes
- `_layout.jsx` for layouts

## Development

```bash
# Start development
npx expo start

# Run on iOS
npx expo run:ios

# Run on Android
npx expo run:android

# Build for production
eas build --platform all
```

## Integration with Web App

The mobile app communicates with the parent (IDE sandbox) via postMessage:

```javascript
// Health check
window.parent.postMessage({ type: 'sandbox:mobile:healthcheck:response' }, '*');

// Navigation sync
window.parent.postMessage({ type: 'sandbox:mobile:navigation', pathname }, '*');
```

This enables the Create platform to embed and control the mobile preview.

---

*Generated by BMAD Document Project Workflow*
