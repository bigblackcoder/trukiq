# TrukIQ Testing Checklist

**Date:** 2024-12-19  
**Phase:** Option A - Frontend Testing & Validation, then Option B - Backend Verification

---

## Option A: Frontend Testing & Validation

### 1. Logo Size Verification

#### Header Logos
- [ ] **Mobile Header** (`app-header.jsx`): Logo should be 64px (w-16 h-16)
- [ ] **Desktop Header**: Logo should be visible and properly sized

#### Sidebar Logos
- [ ] **Collapsed Sidebar**: Logo should be 64px (w-16 h-16)
- [ ] **Expanded Sidebar**: Logo should be 112px (w-28 h-28)

#### Landing Page Logos
- [ ] **Navigation Logo**: 128px mobile, 160px desktop (w-32 h-32 md:w-40 md:h-40)
- [ ] **Footer Logo**: 128px (w-32 h-32)

#### Auth Pages
- [ ] **Signin Header**: Logo should be 80-96px (w-20 h-20 md:w-24 md:h-24)
- [ ] **Signin Auth Card**: Logo should be 128-160px (w-32 h-32 md:w-40 md:h-40)
- [ ] **Signin Footer**: Logo should be 128px (w-32 h-32)
- [ ] **Signup Header**: Logo should be 80-96px (w-20 h-20 md:w-24 md:h-24)
- [ ] **Signup Auth Card**: Logo should be 128-160px (w-32 h-32 md:w-40 md:h-40)
- [ ] **Signup Footer**: Logo should be 128px (w-32 h-32)

#### NavigationRail
- [ ] **Logo**: Should be 64px (w-16 h-16)

### 2. Component Sharpness Testing

#### Buttons
- [ ] Focus rings are visible and sharp (ring-2 ring-offset-2)
- [ ] Hover shadows are enhanced
- [ ] Text is crisp (font-semibold, antialiased)
- [ ] Active states work correctly

#### Cards
- [ ] Borders are sharp (border-slate-200, border-2 where applicable)
- [ ] Hover transitions are smooth
- [ ] Shadow elevation increases on hover

#### Inputs
- [ ] Focus rings are clear (ring-2 ring-offset-2)
- [ ] Borders are well-defined (border-2)
- [ ] Placeholder text is readable
- [ ] Focus states are visible

#### Badges
- [ ] Text is crisp (antialiased)
- [ ] Borders are sharp
- [ ] Hover states work

### 3. Functionality Testing

#### Navigation
- [ ] All sidebar icons route correctly
- [ ] Header avatar routes to `/account/profile`
- [ ] Welcome page redirects to `/landing` for unauthenticated users
- [ ] Dashboard shows for authenticated users

#### Icon Routing
- [ ] Dashboard icon → `/`
- [ ] AI Feed icon → `/feed`
- [ ] Insights icon → `/insights`
- [ ] Calculator icon → `/weight-calculator`
- [ ] Fleet icon → `/fleet`
- [ ] Settings icon → `/settings`
- [ ] Profile icon → `/account/profile`
- [ ] Help icon → `/help`
- [ ] Logout icon → `/account/logout`

### 4. Responsive Design Testing

#### Mobile (< 768px)
- [ ] Header logo is visible and properly sized
- [ ] Sidebar collapses correctly
- [ ] Landing page logo scales appropriately
- [ ] Auth pages are usable
- [ ] Touch targets are adequate (min 44px)

#### Tablet (768px - 1024px)
- [ ] NavigationRail appears correctly
- [ ] Logos scale appropriately
- [ ] Components are readable

#### Desktop (> 1024px)
- [ ] Full sidebar is visible
- [ ] All logos are properly sized
- [ ] Components are sharp and clear

### 5. Dark Mode Testing

#### Components
- [ ] Header supports dark mode
- [ ] Sidebar supports dark mode
- [ ] Cards support dark mode
- [ ] Inputs support dark mode
- [ ] Buttons support dark mode
- [ ] Badges support dark mode

#### Logos
- [ ] Logos are visible in dark mode
- [ ] Logo contrast is sufficient

#### Text
- [ ] Text is readable in dark mode
- [ ] Contrast ratios meet WCAG AA standards

### 6. Accessibility Testing

#### Keyboard Navigation
- [ ] All interactive elements are keyboard accessible
- [ ] Focus indicators are visible
- [ ] Tab order is logical

#### Screen Readers
- [ ] Alt text is present for all logos
- [ ] ARIA labels are present where needed
- [ ] Semantic HTML is used

#### Color Contrast
- [ ] Text meets WCAG AA contrast ratios (4.5:1 for normal text, 3:1 for large text)
- [ ] Interactive elements have sufficient contrast

### 7. Cross-Browser Testing

- [ ] Chrome (latest)
- [ ] Safari (latest)
- [ ] Firefox (latest)
- [ ] Edge (latest)

---

## Option B: Backend Verification

### 1. Database Migration

- [ ] Run AI migration endpoint: `POST /api/ai/migrations`
- [ ] Verify all AI tables are created:
  - [ ] `load_analyses`
  - [ ] `trip_completions`
  - [ ] `driver_models`
  - [ ] `network_corridor_stats`
  - [ ] `network_trip_pool`
  - [ ] `model_metrics`
  - [ ] `feature_flags`
- [ ] Verify `users` table extensions:
  - [ ] `expo_push_token` column
  - [ ] `notification_prefs` column
  - [ ] `network_contribution_enabled` column

### 2. API Endpoint Testing

#### Core Endpoints
- [ ] `GET /api/trucks` - List trucks
- [ ] `GET /api/telemetry/[truckId]` - Get telemetry data
- [ ] `GET /api/teams` - List teams
- [ ] `GET /api/fuel` - Get fuel data
- [ ] `GET /api/weather` - Get weather data
- [ ] `POST /api/weight-calculator` - Calculate weight

#### AI Endpoints
- [ ] `GET /api/ai/predictions` - Get predictions
- [ ] `GET /api/ai/predictions/[id]` - Get specific prediction
- [ ] `POST /api/ai/trips/complete` - Complete trip
- [ ] `GET /api/ai/feed` - Get AI feed
- [ ] `GET /api/ai/insights/summary` - Get insights summary
- [ ] `GET /api/ai/insights/goals` - Get goals
- [ ] `GET /api/ai/insights/export` - Export insights
- [ ] `GET /api/ai/network/corridors` - Get network corridors
- [ ] `POST /api/ai/network/contribute` - Contribute to network
- [ ] `GET /api/ai/notifications` - Get notifications
- [ ] `POST /api/ai/notifications/register` - Register for notifications
- [ ] `GET /api/ai/notifications/preferences` - Get notification preferences
- [ ] `GET /api/ai/settings` - Get AI settings
- [ ] `POST /api/ai/settings` - Update AI settings
- [ ] `GET /api/ai/settings/network` - Get network settings
- [ ] `POST /api/ai/settings/network` - Update network settings

#### Auth Endpoints
- [ ] `GET /api/auth/token` - Get auth token
- [ ] `GET /api/auth/expo-web-success` - Expo web success

#### Other Endpoints
- [ ] `GET /api/onboarding` - Get onboarding data
- [ ] `GET /api/demo-data` - Get demo data
- [ ] `POST /api/stripe/checkout` - Stripe checkout
- [ ] `GET /api/manifest` - Get manifest

### 3. Data Flow Verification

- [ ] User authentication flow works
- [ ] Truck data loads correctly
- [ ] Telemetry data displays
- [ ] AI predictions are generated
- [ ] Notifications are sent/received
- [ ] Settings are saved/loaded

### 4. Error Handling

- [ ] API errors are handled gracefully
- [ ] Error messages are user-friendly
- [ ] Loading states are shown
- [ ] Network errors are handled

---

## Test Results

### Frontend Testing Results
_To be filled during testing_

### Backend Testing Results
_To be filled during testing_

---

## Issues Found

### Frontend Issues
_List any issues discovered during testing_

### Backend Issues
_List any issues discovered during testing_

---

## Next Steps

After testing is complete:
1. Fix any discovered issues
2. Re-test fixed issues
3. Document test results
4. Update project documentation

