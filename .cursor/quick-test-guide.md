# Quick Testing Guide - P1 Issues

## 🚀 Quick Start

1. **Start the application:**
   ```bash
   npm run dev
   # or your start command
   ```

2. **Run database migration (if not done):**
   ```sql
   -- Run this SQL in your database:
   -- apps/web/scripts/add-subscription-plan-column.sql
   ```

3. **Open browser:** Navigate to your app URL (usually `http://localhost:3001`)

---

## ✅ Quick Test Checklist

### 1. Icon Consistency (30 seconds)
- [ ] Open DevTools → Network tab
- [ ] Verify NO FontAwesome script loads
- [ ] Check icons render correctly

### 2. Loading States (30 seconds)
- [ ] Go to `/trips`
- [ ] See skeleton cards (not spinner) while loading

### 3. Empty States (30 seconds)
- [ ] Go to `/trips` (if no trips)
- [ ] See nice empty state with action button

### 4. Dashboard Customization (1 minute)
- [ ] Go to Dashboard (`/`)
- [ ] Click "Customize" button
- [ ] Hide/show some cards
- [ ] Refresh page - preferences persist

### 5. Action Feedback (1 minute)
- [ ] Go to `/feed`
- [ ] Click "Pass" on a load → see confirmation dialog
- [ ] Accept → see toast message
- [ ] Click "Accept" → see optimistic update + toast

### 6. Subscription System (30 seconds)
- [ ] Check browser console - no subscription errors
- [ ] Go to `/feed` - usage limits work
- [ ] Check Network tab for `/api/subscription/plan` request

### 7. Global Search (1 minute)
- [ ] See search bar in header
- [ ] Type a truck name → see dropdown results
- [ ] Press Enter → go to search results page
- [ ] Test tabs (All, Trucks, Loads, Trips)

---

## 🐛 Common Issues

**Issue:** Search returns no results
- **Fix:** Make sure you have trucks/loads/trips in database

**Issue:** Subscription context error
- **Fix:** Run database migration for `subscription_plan` column

**Issue:** Dashboard customization not working
- **Fix:** Check browser localStorage is enabled

**Issue:** Icons not showing
- **Fix:** Check network tab for failed requests

---

## 📝 Full Testing

See `.cursor/p1-testing-checklist.md` for comprehensive testing guide.

---

*Quick reference for testing all P1 improvements*

