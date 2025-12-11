# Multi-stage build for TrukIQ web app
# syntax=docker/dockerfile:1
FROM node:20 AS builder

# Force cache invalidation - must bust cache on every deploy
ARG BUILD_DATE
ARG CACHEBUST=v18

WORKDIR /app

# Install pnpm (handles optional dependencies better than npm)
RUN echo "Installing pnpm..." && npm install -g pnpm@latest

# Copy package files
COPY package*.json ./

# Install dependencies using pnpm
RUN rm -rf node_modules package-lock.json pnpm-lock.yaml && \
    pnpm install --no-frozen-lockfile

# Manually install Rollup native binary for linux-x64
RUN pnpm add -D @rollup/rollup-linux-x64-gnu || true

# Copy source code
COPY . .

# Bust cache on source copy (changes to source will invalidate)
RUN echo "CACHEBUST=$CACHEBUST BUILD_DATE=$(date +%Y%m%d_%H%M%S)" && ls -la /app/src/services/integrations/ 2>/dev/null | head -5 || echo "No integrations dir yet"

# Build the application with environment variables from secrets
# Vite needs VITE_* variables as actual environment variables during build
RUN --mount=type=secret,id=NEXT_PUBLIC_GOOGLE_MAPS_API_KEY \
    --mount=type=secret,id=VITE_REVENUECAT_PUBLIC_API_KEY \
    GOOGLE_MAPS_KEY="$(cat /run/secrets/NEXT_PUBLIC_GOOGLE_MAPS_API_KEY 2>/dev/null || echo '')" && \
    REVENUECAT_KEY="$(cat /run/secrets/VITE_REVENUECAT_PUBLIC_API_KEY 2>/dev/null || echo '')" && \
    echo "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=${GOOGLE_MAPS_KEY}" > .env.production && \
    echo "VITE_REVENUECAT_PUBLIC_API_KEY=${REVENUECAT_KEY}" >> .env.production && \
    echo "Build env: NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is $([ -n \"$GOOGLE_MAPS_KEY\" ] && echo 'SET' || echo 'NOT SET')" && \
    echo "Build env: VITE_REVENUECAT_PUBLIC_API_KEY is $([ -n \"$REVENUECAT_KEY\" ] && echo 'SET' || echo 'NOT SET')" && \
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="${GOOGLE_MAPS_KEY}" \
    VITE_REVENUECAT_PUBLIC_API_KEY="${REVENUECAT_KEY}" \
    pnpm run build

# Debug: List build output
RUN ls -la build/ && ls -la build/server/

# Production stage
FROM node:20-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0

# Copy built assets and dependencies
COPY --from=builder /app/build ./build
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# Copy and set up startup script
COPY start.sh ./
RUN chmod +x ./start.sh && cat ./start.sh

# Expose port (Fly.io uses 8080)
EXPOSE 8080

# Start the application with startup script for better error logging
CMD ["./start.sh"]
