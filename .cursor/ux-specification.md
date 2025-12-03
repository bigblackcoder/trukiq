# TrukIQ Frontend UI/UX Specification

**Created:** 2024-12-19  
**Status:** Ready for Implementation  
**Based on:** Frontend Improvement Plan (`.cursor/frontend-improvement-plan.md`)  
**Designer:** UX Designer Agent (Sally) 🎨

---

## 1. Design Principles

### 1.1 Brand Identity
- **Logo prominence:** Logos should be immediately recognizable and convey brand trust
- **Visual hierarchy:** Logo size should reflect importance and context
- **Consistency:** Logo sizing should follow a clear scale across all breakpoints

### 1.2 User Experience
- **Clarity first:** Every icon should have a clear purpose and action
- **Discoverability:** Users should understand what each element does
- **Accessibility:** All interactive elements must meet WCAG 2.1 AA standards

### 1.3 Visual Quality
- **Sharpness:** All text, icons, and borders should be crisp and clear
- **Contrast:** Sufficient contrast for readability in all modes
- **Polish:** Professional appearance that builds trust

---

## 2. Logo Sizing Specification

### 2.1 Design System Scale

**Logo Size Scale:**
- **XS (Mobile header):** 64px (4rem)
- **SM (Collapsed sidebar):** 64px (4rem)
- **MD (Expanded sidebar):** 112px (7rem)
- **LG (Landing page):** 128px (8rem) mobile, 160px (10rem) desktop
- **XL (Hero sections):** 160px+ (10rem+) for special contexts

### 2.2 Implementation Rules

#### Header Logo (Mobile)
- **Context:** Mobile navigation header
- **Size:** `w-16 h-16` (64px × 64px)
- **Breakpoint:** Mobile only (visible on small screens)
- **Rationale:** Large enough for brand recognition, small enough for header
- **File:** `apps/web/src/components/layout/app-header.jsx:105`

#### Sidebar Logo
- **Collapsed State:**
  - **Size:** `w-16 h-16` (64px × 64px)
  - **Rationale:** Maintains visibility when sidebar is minimized
  - **File:** `apps/web/src/components/layout/app-sidebar.jsx:69`
  
- **Expanded State:**
  - **Size:** `w-28 h-28` (112px × 112px)
  - **Rationale:** Prominent brand presence in main navigation
  - **File:** `apps/web/src/components/layout/app-sidebar.jsx:69`

#### Landing Page Logo
- **Navigation Bar:**
  - **Mobile:** `w-32 h-32` (128px × 128px)
  - **Desktop:** `w-40 h-40` (160px × 160px)
  - **Rationale:** First impression - logo should be prominent
  - **File:** `apps/web/src/app/landing/page.jsx:37`
  
- **Footer:**
  - **Size:** `w-32 h-32` (128px × 128px)
  - **Rationale:** Consistent with navigation, slightly smaller than hero
  - **File:** `apps/web/src/app/landing/page.jsx:480`

#### NavigationRail Logo
- **Size:** `w-16 h-16` (64px × 64px)
- **Rationale:** Matches header size for consistency
- **File:** `apps/web/src/components/Dashboard/NavigationRail.jsx:113`

### 2.3 Responsive Behavior

**Breakpoint Strategy:**
- **Mobile (< 768px):** 64px minimum
- **Tablet (768px - 1024px):** 64-112px depending on context
- **Desktop (> 1024px):** 112-160px depending on context

**Transition Rules:**
- Logos should scale smoothly between breakpoints
- Use `transition-transform duration-300` for hover effects
- Maintain aspect ratio at all sizes

---

## 3. Icon Functionality Specification

### 3.1 Navigation Icons

**All navigation icons must:**
- Route to their intended destination
- Have clear visual feedback on hover
- Show active state when on that page
- Include tooltip or label for clarity

**Verified Working Icons:**
- ✅ Dashboard (Activity) → `/`
- ✅ AI Feed (Sparkles) → `/feed`
- ✅ Insights (BarChart3) → `/insights`
- ✅ Calculator (Calculator) → `/weight-calculator`
- ✅ Fleet (Truck) → `/fleet`
- ✅ Settings (Settings) → `/settings`
- ✅ Profile (User) → `/account/profile`
- ✅ Help (HelpCircle) → `/help`
- ✅ Logout (LogOut) → `/account/logout`

### 3.2 Functional Icons

**Icons that perform actions (no routing):**
- **Search:** Opens search interface
- **Theme Toggle (Sun/Moon):** Toggles dark/light mode
- **Notifications (Bell):** Opens notification sheet
- **Avatar:** Should route to profile (currently missing)

### 3.3 Icon Requirements

**Visual Standards:**
- **Size:** Consistent `w-5 h-5` (20px) for navigation icons
- **Stroke Width:** `1.8` for optimal clarity
- **Color:** Use design system colors (slate-400 for inactive, blue-600 for active)
- **Hover State:** Clear visual feedback with color change and background

**Accessibility:**
- All icon-only buttons must have `aria-label` or `title` attribute
- Tooltips should appear on hover for icon-only navigation
- Focus states must be clearly visible

### 3.4 Header Avatar Fix

**Current Issue:** Avatar in header doesn't route to profile

**Specification:**
- Make avatar clickable
- Route to `/account/profile` on click
- Add hover state (ring color change)
- Maintain current visual design
- Add `aria-label="User profile"`

**Implementation:**
```jsx
<Avatar 
  className="hidden md:flex h-10 w-10 cursor-pointer ring-2 ring-slate-200 dark:ring-slate-700 hover:ring-[#3B82F6]/50 transition-all"
  onClick={() => window.location.href = '/account/profile'}
  role="button"
  aria-label="User profile"
  tabIndex={0}
>
```

---

## 4. Component Sharpness Specification

### 4.1 Text Rendering

**Global CSS Improvements:**
```css
/* Add to global.css */
* {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

body {
  font-feature-settings: "kern" 1;
  font-kerning: normal;
}
```

**Typography Standards:**
- **Font Weight:** Use `font-medium` (500) for body, `font-semibold` (600) for headings
- **Line Height:** `leading-relaxed` (1.625) for body text, `leading-tight` (1.25) for headings
- **Letter Spacing:** `tracking-tight` for headings, default for body

### 4.2 Icon Rendering

**Icon Container Standards:**
```css
/* Ensure icons are crisp */
svg {
  shape-rendering: geometricPrecision;
  text-rendering: optimizeLegibility;
}
```

**Icon Implementation:**
- Always use `strokeWidth={1.8}` for Lucide icons
- Ensure icons have proper `antialiased` class on container
- Use consistent sizing: `w-5 h-5` for navigation, `w-4 h-4` for inline

### 4.3 Border & Shadow Clarity

**Border Standards:**
- **Default:** `border-slate-200` (1px solid)
- **Hover:** `border-slate-300` or `border-[#3B82F6]`
- **Focus:** `border-[#3B82F6] ring-2 ring-[#3B82F6]/20`
- **Sharp corners:** Use `rounded-xl` (12px) for cards, `rounded-lg` (8px) for buttons

**Shadow Standards:**
- **Card:** `shadow-[0_1px_3px_rgba(0,0,0,0.08)]`
- **Hover:** `shadow-[0_4px_12px_rgba(0,0,0,0.1)]`
- **Button:** `shadow-[0_10px_20px_rgba(37,99,235,0.35)]`
- **Elevated:** `shadow-[0_20px_40px_rgba(15,23,42,0.15)]`

### 4.4 Focus States

**Focus Ring Specification:**
- **Color:** `ring-[#3B82F6]` (blue-500)
- **Width:** `ring-2` (8px)
- **Offset:** `ring-offset-2` (8px)
- **Opacity:** `ring-[#3B82F6]/20` for subtle, `ring-[#3B82F6]` for strong

**Implementation Pattern:**
```jsx
className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#3B82F6]"
```

### 4.5 Component-Specific Improvements

#### Buttons
- **Enhancement:** Sharper focus rings, better contrast on hover
- **Shadow:** More defined shadow on hover
- **Text:** Ensure text is crisp with proper font-weight

#### Cards
- **Enhancement:** Sharper borders, better hover transitions
- **Shadow:** More defined elevation on hover
- **Border:** Ensure 1px solid border is crisp

#### Inputs
- **Enhancement:** Sharper focus rings, better border definition
- **Placeholder:** Ensure placeholder text is readable but distinct
- **Focus:** Clear focus state with ring and border color change

#### Badges
- **Enhancement:** Better text clarity, sharper borders
- **Contrast:** Ensure sufficient contrast for text

---

## 5. Welcome Page Replacement Specification

### 5.1 Current State
- **Route:** `/`
- **Behavior:** Shows welcome/sign-in prompt for unauthenticated users
- **Issue:** Should redirect to `/landing` instead

### 5.2 Proposed Solution

**Option A: Redirect (Recommended)**
- Check authentication status
- If not authenticated → redirect to `/landing`
- If authenticated → show dashboard
- Clean, simple, maintains single source of truth

**Option B: Conditional Render**
- Keep route at `/`
- Conditionally render landing page content for unauthenticated
- More complex, but keeps URL structure

### 5.3 Implementation Specification

**Recommended Approach: Redirect**

```jsx
// In page.jsx
export default function TruckDashboard() {
  const { data: user, loading: userLoading } = useUser();

  // Show loading state
  if (userLoading) {
    return <LoadingState />;
  }

  // Redirect unauthenticated users to landing page
  if (!user) {
    useEffect(() => {
      window.location.href = '/landing';
    }, []);
    return <LoadingState />; // or null
  }

  // ... rest of dashboard code
}
```

**Alternative: React Router Redirect**
```jsx
import { Navigate } from 'react-router-dom';

if (!user) {
  return <Navigate to="/landing" replace />;
}
```

### 5.4 User Flow

**Unauthenticated User:**
1. Visits `/` → Redirected to `/landing`
2. Sees landing page with sign-up CTA
3. Clicks "Get Started" → Goes to `/account/signup`
4. After signup → Redirected to dashboard (`/`)

**Authenticated User:**
1. Visits `/` → Sees dashboard immediately
2. No redirect, seamless experience

---

## 6. Visual Design Tokens

### 6.1 Spacing Scale
- **XS:** 0.25rem (4px)
- **SM:** 0.5rem (8px)
- **MD:** 1rem (16px)
- **LG:** 1.5rem (24px)
- **XL:** 2rem (32px)
- **2XL:** 3rem (48px)

### 6.2 Typography Scale
- **XS:** 0.75rem (12px) - Labels, captions
- **SM:** 0.875rem (14px) - Body small
- **BASE:** 1rem (16px) - Body text
- **LG:** 1.125rem (18px) - Body large
- **XL:** 1.25rem (20px) - Subheadings
- **2XL:** 1.5rem (24px) - Headings
- **3XL:** 1.875rem (30px) - Large headings
- **4XL:** 2.25rem (36px) - Hero headings

### 6.3 Color Palette
- **Primary Blue:** `#3B82F6` (blue-500)
- **Primary Dark:** `#2563EB` (blue-600)
- **Primary Darker:** `#1E40AF` (blue-700)
- **Text Primary:** `#111827` (gray-900)
- **Text Secondary:** `#6B7280` (gray-500)
- **Border:** `#E5E7EB` (gray-200)
- **Background:** `#FFFFFF` (white)
- **Background Soft:** `#F9FAFB` (gray-50)

### 6.4 Border Radius
- **SM:** 0.375rem (6px) - Small elements
- **MD:** 0.5rem (8px) - Buttons, inputs
- **LG:** 0.75rem (12px) - Cards
- **XL:** 1rem (16px) - Large cards
- **2XL:** 1.5rem (24px) - Hero sections

---

## 7. Accessibility Requirements

### 7.1 WCAG 2.1 AA Compliance
- **Color Contrast:** Minimum 4.5:1 for text, 3:1 for UI components
- **Focus Indicators:** All interactive elements must have visible focus states
- **Touch Targets:** Minimum 44px × 44px for mobile
- **Keyboard Navigation:** All functionality accessible via keyboard

### 7.2 ARIA Labels
- All icon-only buttons must have `aria-label`
- Navigation items should have descriptive labels
- Form inputs must have associated labels

### 7.3 Screen Reader Support
- Semantic HTML structure
- Proper heading hierarchy
- Alt text for images (logos have alt="TrukIQ Logo")

---

## 8. Responsive Design Specifications

### 8.1 Breakpoints
- **Mobile:** < 768px
- **Tablet:** 768px - 1024px
- **Desktop:** > 1024px

### 8.2 Logo Responsive Behavior
- **Mobile:** 64px minimum
- **Tablet:** 64-112px (context-dependent)
- **Desktop:** 112-160px (context-dependent)

### 8.3 Component Responsive Behavior
- **Sidebar:** Collapses to icon-only on tablet, full on desktop
- **Header:** Logo visible on mobile, full navigation on desktop
- **Landing Page:** Logo scales with breakpoint

---

## 9. Implementation Checklist

### Phase 1: Critical (P0)
- [ ] Update header logo size to 64px
- [ ] Update sidebar logo sizes (64px collapsed, 112px expanded)
- [ ] Update landing page logo sizes (128px mobile, 160px desktop)
- [ ] Implement welcome page redirect
- [ ] Add global text rendering improvements
- [ ] Ensure icon rendering is crisp

### Phase 2: High Priority (P1)
- [ ] Update NavigationRail logo size
- [ ] Update footer logo size
- [ ] Fix header avatar routing
- [ ] Enhance button focus states
- [ ] Enhance card borders and shadows
- [ ] Enhance input focus states

### Phase 3: Polish (P2)
- [ ] Add tooltips where missing
- [ ] Optimize text rendering further
- [ ] Verify all accessibility requirements
- [ ] Test responsive behavior
- [ ] Verify dark mode compatibility

---

## 10. Success Metrics

### Visual Quality
- ✅ All logos are clearly visible and appropriately sized
- ✅ Text is crisp and readable at all sizes
- ✅ Icons are sharp and clear
- ✅ Borders and shadows are well-defined

### Functionality
- ✅ All icons route correctly or have clear purpose
- ✅ Welcome page redirects to landing page
- ✅ Header avatar routes to profile

### User Experience
- ✅ Brand is immediately recognizable
- ✅ Navigation is intuitive
- ✅ All interactive elements are discoverable
- ✅ Smooth transitions and hover states

### Accessibility
- ✅ WCAG 2.1 AA compliance
- ✅ Keyboard navigation works
- ✅ Screen readers can navigate
- ✅ Touch targets are adequate

---

## 11. Design Rationale

### Why These Logo Sizes?
- **64px minimum:** Ensures brand recognition on small screens
- **112px sidebar:** Prominent but not overwhelming in navigation
- **160px landing:** Strong first impression, establishes brand presence
- **Responsive scaling:** Maintains visual hierarchy across devices

### Why Redirect Instead of Conditional Render?
- **Single source of truth:** Landing page content lives in one place
- **SEO benefits:** Landing page is the public-facing page
- **Simpler code:** Less conditional logic, easier to maintain
- **Better analytics:** Clear separation of landing vs. app traffic

### Why These Sharpness Improvements?
- **Professional appearance:** Crisp UI builds trust
- **Accessibility:** Clear focus states help all users
- **Modern standards:** Antialiasing and proper rendering are expected
- **Brand quality:** Sharp UI reflects quality product

---

**Specification Status:** ✅ Complete - Ready for DEV Agent Implementation

**Next Step:** DEV Agent → Implement following this specification

