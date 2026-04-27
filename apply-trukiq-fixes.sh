#!/bin/bash
# =======================================================
# TrukIQ Fix Script — apply all critical error fixes
# Run this from the ROOT of your trukiq repo:
#   chmod +x apply-trukiq-fixes.sh && ./apply-trukiq-fixes.sh
# =======================================================

set -e
REPO_ROOT=$(pwd)
WEB="$REPO_ROOT/apps/web"

echo "🚛 TrukIQ Fix Script — Starting..."
echo "📁 Repo root: $REPO_ROOT"

# -------------------------------------------------------
# 1. Create fix branch
# -------------------------------------------------------
git checkout -b fix/dependency-and-import-errors 2>/dev/null || git checkout fix/dependency-and-import-errors
echo "✅ Branch: fix/dependency-and-import-errors"

# -------------------------------------------------------
# 2. Fix react-router-dom → react-router (14 files)
# -------------------------------------------------------
FILES=(
  "apps/web/src/components/layout/app-sidebar.jsx"
  "apps/web/src/components/layout/app-shell.jsx"
  "apps/web/src/components/Search/GlobalSearch.jsx"
  "apps/web/src/app/trips/page.jsx"
  "apps/web/src/app/search/page.jsx"
  "apps/web/src/app/page.jsx"
  "apps/web/src/app/load-analysis/page.jsx"
  "apps/web/src/app/landing/page.jsx"
  "apps/web/src/app/help/page.jsx"
  "apps/web/src/app/feed/page.jsx"
  "apps/web/src/app/dashboard/page.jsx"
  "apps/web/src/app/checkout/success/page.jsx"
  "apps/web/src/app/account/reset-password/page.jsx"
  "apps/web/src/app/account/forgot-password/page.jsx"
)

for f in "${FILES[@]}"; do
  if [ -f "$REPO_ROOT/$f" ]; then
    sed -i.bak 's/from "react-router-dom"/from "react-router"/g' "$REPO_ROOT/$f"
    sed -i.bak "s/from 'react-router-dom'/from 'react-router'/g" "$REPO_ROOT/$f"
    rm -f "$REPO_ROOT/$f.bak"
    echo "  ✅ Fixed import: $f"
  else
    echo "  ⚠️  Not found (skipping): $f"
  fi
done

# -------------------------------------------------------
# 3. Fix uuid import in samsara/connect/route.js
# -------------------------------------------------------
SAMSARA="$WEB/src/app/api/integrations/eld/samsara/connect/route.js"
if [ -f "$SAMSARA" ]; then
  python3 - << 'EOF'
import sys
fpath = "apps/web/src/app/api/integrations/eld/samsara/connect/route.js"
with open(fpath, 'r') as f:
    content = f.read()
old = "import pkg from 'uuid';\nconst { v4: uuidv4 } = pkg;"
new = "import { v4 as uuidv4 } from 'uuid';"
content = content.replace(old, new)
with open(fpath, 'w') as f:
    f.write(content)
print("  ✅ Fixed uuid import: samsara/connect/route.js")
EOF
fi

# -------------------------------------------------------
# 4. Fix package.json
# -------------------------------------------------------
python3 - << 'EOF'
import json, sys

fpath = "apps/web/package.json"
with open(fpath, 'r') as f:
    pkg = json.load(f)

# uuid v10
pkg['dependencies']['uuid'] = '^10.0.0'
# Tailwind v4
pkg['devDependencies']['tailwindcss'] = '^4.1.4'
# Remove @remix-run/dev from dependencies
pkg['dependencies'].pop('@remix-run/dev', None)
# Remove pnpm block
pkg.pop('pnpm', None)
# Move @types/uuid to devDependencies
pkg['dependencies'].pop('@types/uuid', None)
pkg['devDependencies']['@types/uuid'] = '^10.0.0'

with open(fpath, 'w') as f:
    json.dump(pkg, f, indent='\t')
print("  ✅ Fixed: apps/web/package.json")
EOF

# -------------------------------------------------------
# 5. Fix CSS — Tailwind v4 @import syntax
# -------------------------------------------------------
python3 - << 'EOF'
import re

files = ['apps/web/src/index.css', 'apps/web/src/app/global.css']
for fpath in files:
    try:
        with open(fpath, 'r') as f:
            content = f.read()
        new_content = re.sub(
            r'@tailwind base;\s*@tailwind components;\s*@tailwind utilities;',
            '@import "tailwindcss";',
            content
        )
        with open(fpath, 'w') as f:
            f.write(new_content)
        print(f"  ✅ Fixed Tailwind directives: {fpath}")
    except FileNotFoundError:
        print(f"  ⚠️  Not found (skipping): {fpath}")
EOF

# -------------------------------------------------------
# 6. Fix postcss.config.js — remove tailwindcss plugin
# -------------------------------------------------------
cat > "$WEB/postcss.config.js" << 'EOF'
export default {
  plugins: {
    autoprefixer: {},
  },
};
EOF
echo "  ✅ Fixed: apps/web/postcss.config.js"

# -------------------------------------------------------
# 7. Fix vite.config.ts — add @tailwindcss/vite plugin
# -------------------------------------------------------
python3 - << 'EOF'
fpath = "apps/web/vite.config.ts"
with open(fpath, 'r') as f:
    content = f.read()

if 'tailwindcss' not in content:
    old = "import { restartEnvFileChange } from './plugins/restartEnvFileChange';"
    new = old + "\nimport tailwindcss from '@tailwindcss/vite';"
    content = content.replace(old, new)

    old2 = "    reactRouter(),"
    new2 = "    tailwindcss(),\n    reactRouter(),"
    content = content.replace(old2, new2)

    with open(fpath, 'w') as f:
        f.write(content)
    print("  ✅ Fixed: apps/web/vite.config.ts — added @tailwindcss/vite plugin")
else:
    print("  ✅ vite.config.ts already has tailwindcss plugin")
EOF

# -------------------------------------------------------
# 8. Fix tailwind.config.js — minimal v4 config
# -------------------------------------------------------
cat > "$WEB/tailwind.config.js" << 'EOF'
// Tailwind v4: CSS-based config via @theme{} in CSS files.
// Content paths are auto-detected by @tailwindcss/vite.
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
EOF
echo "  ✅ Fixed: apps/web/tailwind.config.js"

# -------------------------------------------------------
# 9. Add .env.local.example
# -------------------------------------------------------
cat > "$WEB/.env.local.example" << 'EOF'
# ============================================
# TrukIQ Local Development Environment
# ============================================
# Copy this file to .env.local and fill in values

AUTH_SECRET=your-local-secret-here
AUTH_URL=http://localhost:3001

DATABASE_URL=postgresql://user:password@host/database?sslmode=require

NEXT_PUBLIC_CREATE_ENV=DEV
NEXT_PUBLIC_CREATE_API_BASE_URL=https://api.create.xyz
NEXT_PUBLIC_CREATE_BASE_URL=https://www.create.xyz
NEXT_PUBLIC_PROJECT_GROUP_ID=your-project-group-id
CREATE_TEMP_API_KEY=your-create-api-key

NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=

STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

NEXT_PUBLIC_REVENUECAT_API_KEY=
OPENAI_API_KEY=
EOF
echo "  ✅ Added: apps/web/.env.local.example"

# -------------------------------------------------------
# 10. Commit & push
# -------------------------------------------------------
git add -A
git commit -m "fix: resolve all critical dependency and import errors

- Replace react-router-dom imports with react-router v7 (14 files)
- Fix uuid: ^3.4.0 → ^10.0.0, fix named import pattern
- Align tailwindcss + @tailwindcss/vite both to ^4.1.4
- Migrate CSS to @import 'tailwindcss' (Tailwind v4 syntax)
- Remove tailwindcss from postcss.config.js (v4 uses Vite plugin)
- Add @tailwindcss/vite plugin to vite.config.ts
- Remove @remix-run/dev from dependencies
- Remove pnpm overrides block (project uses npm workspaces)
- Move @types/uuid to devDependencies at ^10.0.0
- Add .env.local.example for local dev onboarding
- Clean tailwind.config.js to minimal v4-compatible config"

echo ""
echo "✅ All fixes committed!"
echo ""
echo "Now push and open PR:"
echo "  git push origin fix/dependency-and-import-errors"
echo ""
echo "Then open a PR at:"
echo "  https://github.com/bigblackcoder/trukiq/compare/fix/dependency-and-import-errors"
echo ""
echo "After merging, install and run:"
echo "  cd apps/web && npm install --legacy-peer-deps && npm run dev"
