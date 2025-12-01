# TrukIQ - Source Tree Analysis

## Repository Structure

```
trukiq-code/
├── apps/                           # Application packages
│   ├── web/                        # Web application (Part 1)
│   │   ├── src/
│   │   │   ├── app/               # React Router app directory
│   │   │   │   ├── api/           # API routes (Hono server)
│   │   │   │   │   ├── auth/      # Authentication endpoints
│   │   │   │   │   ├── fuel/      # Fuel management API
│   │   │   │   │   ├── telemetry/ # Real-time telemetry API
│   │   │   │   │   ├── trucks/    # Fleet management API
│   │   │   │   │   ├── utils/     # Shared API utilities (sql, email, upload)
│   │   │   │   │   └── ...
│   │   │   │   ├── account/       # Auth pages (signin, signup, logout)
│   │   │   │   ├── fleet/         # Fleet management page
│   │   │   │   ├── onboarding/    # Onboarding flow
│   │   │   │   ├── weight-calculator/ # Weight calculator feature
│   │   │   │   ├── routes.ts      # File-based routing configuration
│   │   │   │   ├── root.tsx       # App root component
│   │   │   │   └── layout.jsx     # Root layout
│   │   │   ├── components/
│   │   │   │   ├── Dashboard/     # Dashboard components
│   │   │   │   │   ├── Cards/     # Dashboard card components
│   │   │   │   │   │   ├── BrakeTemperaturePredictionCard.jsx
│   │   │   │   │   │   ├── CostAnalysisCard.jsx
│   │   │   │   │   │   ├── EngineDiagnosticsCard.jsx
│   │   │   │   │   │   ├── FuelManagementCard.jsx
│   │   │   │   │   │   ├── FuelStationsCard.jsx
│   │   │   │   │   │   ├── GradeIntelligenceCard.jsx
│   │   │   │   │   │   ├── MetricCard.jsx
│   │   │   │   │   │   ├── TruckLocationMapCard.jsx
│   │   │   │   │   │   ├── WeatherCard.jsx
│   │   │   │   │   │   └── WeightDistributionCard.jsx
│   │   │   │   │   ├── Header.jsx
│   │   │   │   │   ├── NavigationRail.jsx
│   │   │   │   │   ├── DashboardGrid.jsx
│   │   │   │   │   ├── MobileMenu.jsx
│   │   │   │   │   ├── AlertBanner.jsx
│   │   │   │   │   └── LoadingState.jsx
│   │   │   │   └── Footer.jsx
│   │   │   ├── hooks/             # Custom React hooks
│   │   │   │   ├── useDropdown.js
│   │   │   │   ├── useFuelData.js
│   │   │   │   ├── useTruckData.js
│   │   │   │   └── useTelemetry.js
│   │   │   ├── utils/             # Client-side utilities
│   │   │   │   ├── useAuth.js
│   │   │   │   ├── useUser.js
│   │   │   │   ├── useUpload.js
│   │   │   │   ├── useHandleStreamResponse.js
│   │   │   │   └── create.js
│   │   │   ├── client-integrations/ # Third-party integrations
│   │   │   │   ├── chakra-ui.jsx
│   │   │   │   ├── recharts.jsx
│   │   │   │   ├── react-google-maps.jsx
│   │   │   │   ├── shadcn-ui.jsx
│   │   │   │   ├── pdfjs.js
│   │   │   │   └── react-markdown.jsx
│   │   │   ├── __create/          # Create platform internals
│   │   │   └── auth.js            # Auth configuration
│   │   ├── plugins/               # Vite plugins
│   │   ├── public/                # Static assets
│   │   ├── test/                  # Test files
│   │   ├── vite.config.ts         # Vite configuration
│   │   ├── tailwind.config.js     # Tailwind CSS config
│   │   ├── tsconfig.json          # TypeScript config
│   │   └── package.json
│   │
│   └── mobile/                    # Mobile application (Part 2)
│       ├── src/
│       │   ├── app/               # Expo Router app directory
│       │   │   ├── (tabs)/        # Tab-based navigation
│       │   │   │   ├── index.jsx  # Home/Dashboard tab
│       │   │   │   ├── fleet.jsx  # Fleet tab
│       │   │   │   ├── fuel.jsx   # Fuel tab
│       │   │   │   ├── map.jsx    # Map tab
│       │   │   │   ├── calculator.jsx # Calculator tab
│       │   │   │   └── _layout.jsx # Tab layout
│       │   │   ├── _layout.jsx    # Root layout
│       │   │   └── index.jsx      # Entry screen
│       │   ├── utils/
│       │   │   ├── auth/          # Authentication utilities
│       │   │   │   ├── useAuth.js
│       │   │   │   ├── useUser.js
│       │   │   │   ├── useAuthModal.jsx
│       │   │   │   ├── AuthWebView.jsx
│       │   │   │   ├── store.js
│       │   │   │   └── index.js
│       │   │   ├── useUpload.js
│       │   │   ├── usePreventBack.js
│       │   │   └── useHandleStreamResponse.js
│       │   ├── components/
│       │   │   └── KeyboardAvoidingAnimatedView.jsx
│       │   └── __create/          # Create platform internals
│       ├── assets/                # Images, fonts, etc.
│       ├── patches/               # Package patches
│       ├── polyfills/             # Web polyfills
│       ├── App.tsx                # App entry point
│       ├── app.json               # Expo configuration
│       ├── metro.config.js        # Metro bundler config
│       ├── tsconfig.json          # TypeScript config
│       └── package.json
│
├── bmad/                          # BMAD Method installation
│   ├── agents/                    # AI agent configurations
│   ├── workflows/                 # Development workflows
│   ├── docs/                      # Documentation
│   └── ...
│
├── .cursor/                       # Cursor IDE config
├── .clinerules/                   # Cline rules
├── .roo/                          # Roo config
├── AGENTS.md                      # AI agent instructions
└── .gitignore
```

## Critical Directories

### Web Application

| Directory | Purpose |
|-----------|---------|
| `apps/web/src/app/api/` | **API Layer** - All backend endpoints using Hono |
| `apps/web/src/app/api/utils/sql.js` | **Database Connection** - Neon PostgreSQL client |
| `apps/web/src/components/Dashboard/Cards/` | **Dashboard UI** - Core visual components |
| `apps/web/src/hooks/` | **Data Hooks** - React Query hooks for data fetching |
| `apps/web/src/utils/` | **Client Utilities** - Auth, upload, stream handling |
| `apps/web/src/auth.js` | **Auth Config** - Create Auth/Auth.js setup |

### Mobile Application

| Directory | Purpose |
|-----------|---------|
| `apps/mobile/src/app/(tabs)/` | **Tab Screens** - Main navigation screens |
| `apps/mobile/src/utils/auth/` | **Mobile Auth** - WebView-based authentication |
| `apps/mobile/App.tsx` | **Entry Point** - App bootstrapping |

## Entry Points

### Web
- **Server Entry**: `apps/web/__create/index.ts` (Hono server)
- **Client Entry**: `apps/web/src/app/root.tsx`
- **Routing**: `apps/web/src/app/routes.ts` (file-based routing)

### Mobile
- **App Entry**: `apps/mobile/App.tsx`
- **Navigation**: `apps/mobile/src/app/_layout.jsx` (Expo Router)

## Integration Points

The web and mobile apps share:
1. **Authentication Flow** - Mobile uses WebView to authenticate via web auth endpoints
2. **API Consumption** - Both consume the same `/api/*` endpoints
3. **State Patterns** - Both use Zustand + TanStack Query

---

*Generated by BMAD Document Project Workflow*
