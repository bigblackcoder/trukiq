# TrukIQ - Development Guide

## Prerequisites

- **Node.js** >= 20.0.0
- **npm** or **bun** package manager
- **Git** for version control

### For Mobile Development

- **Expo CLI** (`npm install -g expo-cli`)
- **iOS**: Xcode (Mac only)
- **Android**: Android Studio with Android SDK

## Environment Setup

### 1. Clone Repository

```bash
git clone <repository-url>
cd trukiq-code
```

### 2. Environment Variables

Create `.env` files in the respective app directories:

#### Web App (`apps/web/.env`)

```env
# Database
DATABASE_URL=postgresql://user:password@host/database

# Authentication
AUTH_SECRET=your-auth-secret-key

# Optional: Client-side variables
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_GOOGLE_MAPS_KEY=your-google-maps-key
```

#### Mobile App (`apps/mobile/.env`)

```env
# API endpoint
API_URL=http://localhost:4000
```

### 3. Install Dependencies

```bash
# Web app
cd apps/web
npm install

# Mobile app
cd apps/mobile
npm install
```

## Running the Applications

### Web Application

```bash
cd apps/web

# Start development server (port 4000)
npm run dev

# Type checking
npm run typecheck
```

The web app will be available at `http://localhost:4000`

### Mobile Application

```bash
cd apps/mobile

# Start Expo development server
npx expo start

# Run on iOS simulator
npx expo run:ios

# Run on Android emulator
npx expo run:android

# Run in web browser
npx expo start --web
```

## Project Structure

```
trukiq-code/
├── apps/
│   ├── web/           # React Router + Hono web app
│   │   ├── src/       # Source code
│   │   ├── plugins/   # Vite plugins
│   │   └── public/    # Static assets
│   └── mobile/        # Expo mobile app
│       ├── src/       # Source code
│       └── assets/    # Images, fonts
└── bmad/              # BMAD documentation
```

## Development Workflow

### Adding a New Page (Web)

1. Create a new directory in `apps/web/src/app/`
2. Add a `page.jsx` file with your component
3. The route is automatically registered based on the directory name

```jsx
// apps/web/src/app/my-feature/page.jsx
"use client";

export default function MyFeaturePage() {
  return <div>My Feature</div>;
}
```

### Adding a New API Endpoint (Web)

1. Create a new directory in `apps/web/src/app/api/`
2. Add a `route.js` file with HTTP method handlers

```javascript
// apps/web/src/app/api/my-endpoint/route.js
import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET(request) {
  const session = await auth();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Your logic here
  return Response.json({ data: "success" });
}
```

### Adding a New Screen (Mobile)

1. Create a new file in `apps/mobile/src/app/`
2. For tab screens, add to `(tabs)/` directory

```jsx
// apps/mobile/src/app/(tabs)/my-tab.jsx
import { View, Text } from 'react-native';

export default function MyTab() {
  return (
    <View>
      <Text>My Tab Screen</Text>
    </View>
  );
}
```

### Adding a New Component

```jsx
// apps/web/src/components/MyComponent.jsx
export default function MyComponent({ prop1, prop2 }) {
  return (
    <div className="bg-white rounded-[12px] p-6 shadow-sm border">
      {/* Component content */}
    </div>
  );
}
```

## Database Operations

### Using SQL Client

```javascript
import sql from "@/app/api/utils/sql";

// SELECT
const users = await sql`SELECT * FROM users WHERE id = ${userId}`;

// INSERT
const newUser = await sql`
  INSERT INTO users (email, name)
  VALUES (${email}, ${name})
  RETURNING *
`;

// UPDATE
await sql`
  UPDATE trucks
  SET nickname = ${nickname}
  WHERE id = ${truckId}
`;

// DELETE
await sql`DELETE FROM trucks WHERE id = ${truckId}`;
```

### Adding Database Migrations

Currently, the project uses direct SQL schema management. When adding new tables:

1. Document the schema change
2. Run the SQL directly on Neon console
3. Update the inferred schema in documentation

## Testing

### Web App Testing

```bash
cd apps/web

# Run tests
npm test

# Run with coverage
npm run test:coverage
```

### Type Checking

```bash
cd apps/web
npm run typecheck
```

## Code Style

### JavaScript/TypeScript

- Use ES modules (`import`/`export`)
- Prefer functional components with hooks
- Use TypeScript for new files where possible

### CSS

- Use Tailwind CSS utility classes
- Follow the existing design system
- Use `className` with template literals for dynamic classes

```jsx
<div className={`p-4 ${isActive ? 'bg-blue-100' : 'bg-white'}`}>
```

### File Naming

- Components: `PascalCase.jsx`
- Hooks: `useHookName.js`
- Utils: `camelCase.js`
- Pages: `page.jsx` (fixed name, directory is the route)

## Common Tasks

### Adding Authentication to a Route

```javascript
import { auth } from "@/auth";

export async function GET(request) {
  const session = await auth();
  if (!session || !session.user?.id) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  const authUserId = session.user.id;
  // Continue with authenticated logic
}
```

### Fetching Data in Components

```javascript
"use client";

import { useState, useEffect } from "react";

export default function MyComponent() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/my-endpoint")
      .then(res => res.json())
      .then(data => {
        setData(data);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading...</div>;
  return <div>{/* Render data */}</div>;
}
```

### Using TanStack Query

```javascript
import { useQuery } from "@tanstack/react-query";

function MyComponent() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["my-data"],
    queryFn: () => fetch("/api/my-endpoint").then(r => r.json()),
  });
}
```

## Troubleshooting

### Database Connection Issues

- Verify `DATABASE_URL` is set correctly
- Check Neon dashboard for connection status
- Ensure IP is not blocked by firewall rules

### Build Errors

```bash
# Clear cache and reinstall
rm -rf node_modules
rm -rf .react-router
npm install
```

### Mobile Build Issues

```bash
# Clear Expo cache
npx expo start --clear

# Reset Metro bundler
npx expo start --reset-cache
```

---

*Generated by BMAD Document Project Workflow*
