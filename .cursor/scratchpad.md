# TrukIQ - Local Development Setup

## Background and Motivation

The user wants to analyze the TrukIQ codebase and run it locally to view in the browser. This is a fleet management application with:

- **Web App** (`apps/web/`): React Router v7 + Vite + Hono server, running on port 4000
- **Mobile App** (`apps/mobile/`): Expo/React Native app (not needed for browser viewing)

The web app is a truck fleet dashboard with:
- Real-time telemetry data
- Fuel optimization tracking
- User authentication (using @auth/core with credentials provider)
- TanStack Query for data fetching
- Tailwind CSS for styling
- Chakra UI components

## Key Challenges and Analysis

1. **No root package.json**: The project has separate package.json files for web and mobile apps, no monorepo workspace setup visible
2. **No .env file found**: The app likely needs environment variables for auth and possibly API keys
3. **Dependencies**: Uses bun.lock in web app, suggesting Bun package manager
4. **Custom Auth System**: Uses an internal `@auth/create` package that wraps @auth/core

## High-level Task Breakdown

- [x] Task 1: Analyze project structure and dependencies
  - Success criteria: Understand the tech stack and how to run the app
  
- [ ] Task 2: Install dependencies for the web app
  - Success criteria: `bun install` or `npm install` completes without errors
  
- [ ] Task 3: Start the development server
  - Success criteria: Dev server starts and is accessible at http://localhost:4000
  
- [ ] Task 4: Verify the app loads in the browser
  - Success criteria: Can see the TruckIQ dashboard or login page in browser

## Project Status Board

- [ ] Install web app dependencies
- [ ] Run dev server
- [ ] Test in browser

## Executor's Feedback or Assistance Requests

None yet.

## Lessons

(To be filled as we encounter issues and solutions)


