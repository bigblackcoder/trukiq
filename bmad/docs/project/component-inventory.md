# TrukIQ - Component Inventory

## Overview

This document catalogs all React components in the TrukIQ web application, organized by category and purpose.

## Dashboard Components

Located in `apps/web/src/components/Dashboard/`

### Layout Components

| Component | File | Purpose |
|-----------|------|---------|
| **Header** | `Header.jsx` | Top navigation bar with branding and user menu |
| **NavigationRail** | `NavigationRail.jsx` | Left sidebar navigation |
| **DashboardGrid** | `DashboardGrid.jsx` | Main dashboard layout grid |
| **MobileMenu** | `MobileMenu.jsx` | Responsive mobile navigation menu |
| **AlertBanner** | `AlertBanner.jsx` | Top alert/notification banner |
| **LoadingState** | `LoadingState.jsx` | Loading skeleton/spinner component |

### Dashboard Cards

Located in `apps/web/src/components/Dashboard/Cards/`

| Component | File | Purpose |
|-----------|------|---------|
| **MetricCard** | `MetricCard.jsx` | Reusable metric display card |
| **BrakeTemperaturePredictionCard** | `BrakeTemperaturePredictionCard.jsx` | Brake temp monitoring and predictions |
| **FuelManagementCard** | `FuelManagementCard.jsx` | Fuel level and efficiency |
| **FuelStationsCard** | `FuelStationsCard.jsx` | Nearby fuel stations list |
| **EngineDiagnosticsCard** | `EngineDiagnosticsCard.jsx` | Engine health metrics |
| **WeatherCard** | `WeatherCard.jsx` | Weather conditions display |
| **GradeIntelligenceCard** | `GradeIntelligenceCard.jsx` | Terrain/grade predictions |
| **TruckLocationMapCard** | `TruckLocationMapCard.jsx` | Map showing truck location |
| **CostAnalysisCard** | `CostAnalysisCard.jsx` | Operating cost breakdown |
| **WeightDistributionCard** | `WeightDistributionCard.jsx` | Load weight visualization |
| **DropdownMenu** | `DropdownMenu.jsx` | Card action dropdown menu |

### Global Components

| Component | File | Purpose |
|-----------|------|---------|
| **Footer** | `Footer.jsx` | Page footer |

## Page Components

Located in `apps/web/src/app/*/page.jsx`

| Page | Path | Purpose |
|------|------|---------|
| **Home/Dashboard** | `/` | Main dashboard view |
| **Fleet Management** | `/fleet` | Truck list and management |
| **Sign In** | `/account/signin` | User login |
| **Sign Up** | `/account/signup` | User registration |
| **Logout** | `/account/logout` | Session termination |
| **Onboarding** | `/onboarding` | New user setup |
| **Weight Calculator** | `/weight-calculator` | Weight distribution tool |

## Fleet Management Sub-Components

Found in `apps/web/src/app/fleet/page.jsx`:

| Component | Purpose |
|-----------|---------|
| **FleetManagement** | Main fleet page container |
| **TruckRow** | Table row for individual truck |
| **TruckFormModal** | Add/edit truck modal form |

## Client Integrations

Located in `apps/web/src/client-integrations/`

These are wrapper components for third-party libraries:

| Integration | File | Library |
|-------------|------|---------|
| **ChakraProvider** | `chakra-ui.jsx` | Chakra UI theme provider |
| **RechartsComponents** | `recharts.jsx` | Recharts chart exports |
| **GoogleMapsProvider** | `react-google-maps.jsx` | Google Maps integration |
| **ShadcnComponents** | `shadcn-ui.jsx` | Shadcn UI components |
| **PDFViewer** | `pdfjs.js` | PDF.js document viewer |
| **MarkdownRenderer** | `react-markdown.jsx` | Markdown rendering |

## Custom Hooks

Located in `apps/web/src/hooks/`

| Hook | File | Purpose |
|------|------|---------|
| **useDropdown** | `useDropdown.js` | Dropdown state management |
| **useFuelData** | `useFuelData.js` | Fuel API data fetching |
| **useTruckData** | `useTruckData.js` | Truck API data fetching |
| **useTelemetry** | `useTelemetry.js` | Real-time telemetry data |

## Utility Hooks

Located in `apps/web/src/utils/`

| Hook | File | Purpose |
|------|------|---------|
| **useAuth** | `useAuth.js` | Authentication state |
| **useUser** | `useUser.js` | Current user data |
| **useUpload** | `useUpload.js` | File upload handling |
| **useHandleStreamResponse** | `useHandleStreamResponse.js` | Streaming API responses |

## Component Patterns

### Card Component Pattern

All dashboard cards follow this structure:

```jsx
function ExampleCard({ data, loading, error }) {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="bg-white rounded-[12px] p-6 shadow-sm border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Card Title</h3>
        <DropdownMenu />
      </div>
      {/* Card content */}
    </div>
  );
}
```

### Page Component Pattern

Pages use the "use client" directive and fetch data on mount:

```jsx
"use client";

import { useState, useEffect } from "react";

export default function PageName() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Page content */}
    </div>
  );
}
```

### Modal Pattern

Modals use fixed positioning with backdrop:

```jsx
function Modal({ onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />
      <div className="relative bg-white rounded-[12px] shadow-lg max-w-md w-full">
        {children}
      </div>
    </div>
  );
}
```

## Design System

### Colors

Based on Tailwind CSS defaults with customizations:

| Usage | Class | Color |
|-------|-------|-------|
| Background | `bg-[#F8FAFC]` | Light gray |
| Card background | `bg-white` | White |
| Primary | `bg-blue-600` | Blue |
| Success | `bg-green-100/600` | Green |
| Warning | `bg-orange-100/800` | Orange |
| Error | `bg-red-50/600` | Red |
| Text primary | `text-slate-800` | Dark gray |
| Text secondary | `text-slate-500` | Medium gray |

### Border Radius

- Cards: `rounded-[12px]`
- Buttons: `rounded-md`
- Pills/Badges: `rounded-full`

### Typography

Using Inter font family via Tailwind:

| Element | Classes |
|---------|---------|
| Page title | `text-xl font-semibold` |
| Card title | `text-lg font-semibold` |
| Body text | `text-sm` |
| Labels | `text-xs font-medium uppercase` |

---

*Generated by BMAD Document Project Workflow*
