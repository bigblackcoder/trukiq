# Page Verification Guide

**Date:** 2025-12-02  
**Status:** Ready for Testing

---

## Quick Start

1. **Open the browser console** (F12 → Console)
2. **Run the verification script**: Copy and paste the contents of `apps/web/scripts/verify-pages-browser.js`
3. **Follow the checklist** below for each page

---

## Pages to Verify

### Public Pages (No Auth Required)

#### 1. Landing Page (`/landing`)
- [ ] Page loads without errors
- [ ] Logo is visible and properly sized (128-160px)
- [ ] Navigation works
- [ ] Footer logo is visible (128px)
- [ ] No console errors
- [ ] Responsive on mobile/tablet/desktop

#### 2. Sign In (`/account/signin`)
- [ ] Page loads without errors
- [ ] Header logo is visible (80-96px)
- [ ] Auth card logo is visible (128-160px)
- [ ] Footer logo is visible (128px)
- [ ] Form works correctly
- [ ] No "TrukIQ" text in footer
- [ ] No console errors

#### 3. Sign Up (`/account/signup`)
- [ ] Page loads without errors
- [ ] Header logo is visible (80-96px)
- [ ] Auth card logo is visible (128-160px)
- [ ] Footer logo is visible (128px)
- [ ] Form works correctly
- [ ] No "TrukIQ" text in footer
- [ ] No console errors

#### 4. Pricing (`/pricing`)
- [ ] Page loads without errors
- [ ] Pricing cards display correctly
- [ ] No console errors

---

### Authenticated Pages (Requires Sign In)

#### 5. Dashboard (`/`)
- [ ] Redirects to `/landing` if not authenticated
- [ ] Shows dashboard if authenticated
- [ ] Header logo is visible (64px)
- [ ] Sidebar logo is visible (64px collapsed, 112px expanded)
- [ ] Truck data loads
- [ ] Telemetry data displays
- [ ] No console errors

#### 6. AI Feed (`/feed`)
- [ ] Page loads without errors
- [ ] Feed items display
- [ ] Navigation works
- [ ] No console errors

#### 7. Insights (`/insights`)
- [ ] Page loads without errors
- [ ] Insights data displays
- [ ] Charts/graphs render (if any)
- [ ] Navigation works
- [ ] No console errors

#### 8. Fleet (`/fleet`)
- [ ] Page loads without errors
- [ ] Truck list displays
- [ ] Truck details work
- [ ] Navigation works
- [ ] No console errors

#### 9. Weight Calculator (`/weight-calculator`)
- [ ] Page loads without errors
- [ ] Calculator form works
- [ ] Results display correctly
- [ ] No console errors
- [ ] Visual version shows (not just HTML)

#### 10. Trips (`/trips`)
- [ ] Page loads without errors
- [ ] Trip list displays
- [ ] Trip details work
- [ ] Navigation works
- [ ] No console errors

#### 11. Settings (`/settings`)
- [ ] Page loads without errors
- [ ] Settings form works
- [ ] Settings save correctly
- [ ] Navigation works
- [ ] No console errors

#### 12. Profile (`/account/profile`)
- [ ] Page loads without errors
- [ ] Profile data displays
- [ ] Edit functionality works
- [ ] Navigation works
- [ ] No console errors

#### 13. Onboarding (`/onboarding`)
- [ ] Page loads without errors
- [ ] Onboarding steps work
- [ ] Navigation works
- [ ] No console errors

---

## Common Issues to Check

### Console Errors
- [ ] No JavaScript errors in console
- [ ] No network errors (404, 500, etc.)
- [ ] No React hydration errors
- [ ] No missing dependency errors

### UI/UX Issues
- [ ] All logos are visible and properly sized
- [ ] Text is sharp and readable
- [ ] Buttons have proper focus states
- [ ] Cards have proper hover effects
- [ ] Inputs have proper focus rings
- [ ] Navigation works smoothly

### Responsive Design
- [ ] Mobile view (< 768px) works correctly
- [ ] Tablet view (768px - 1024px) works correctly
- [ ] Desktop view (> 1024px) works correctly
- [ ] Touch targets are adequate (min 44px)

### Performance
- [ ] Pages load quickly (< 2 seconds)
- [ ] No excessive re-renders
- [ ] Images load correctly
- [ ] No memory leaks

---

## Testing Workflow

1. **Start with public pages** (landing, signin, signup)
2. **Sign in to the app**
3. **Test authenticated pages** one by one
4. **Check each page for**:
   - Console errors
   - UI rendering
   - Navigation
   - Functionality
5. **Document any issues** found

---

## Issue Reporting Format

For each issue found, document:
- **Page**: Which page has the issue
- **Issue**: Description of the problem
- **Steps to Reproduce**: How to see the issue
- **Expected**: What should happen
- **Actual**: What actually happens
- **Console Errors**: Any error messages
- **Screenshot**: If applicable

---

## Next Steps After Verification

1. Fix any issues found
2. Re-test fixed pages
3. Update test report
4. Proceed to code review

