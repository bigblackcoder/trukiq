# Multi-stage build for TrukIQ web app
FROM node:20 AS builder

# Force cache invalidation
ARG BUILD_DATE=2024-12-02
ARG CACHEBUST=1

WORKDIR /app

# Install pnpm (handles optional dependencies better than npm)
RUN npm install -g pnpm

# Copy package files
COPY package*.json ./

# Install dependencies using pnpm (better optional deps handling)
RUN rm -rf node_modules package-lock.json pnpm-lock.yaml && \
    pnpm install --legacy-peer-deps --no-frozen-lockfile && \
    pnpm add -D @rollup/rollup-linux-x64-gnu --legacy-peer-deps || true

# Copy source code
COPY . .

# Build the application
RUN pnpm run build

# Production stage
FROM node:20-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

# Copy built assets and dependencies
COPY --from=builder /app/build ./build
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# Expose port (Fly.io uses 8080)
EXPOSE 8080

# Start the application
CMD ["node", "node_modules/@react-router/serve/bin.js", "./build/server/index.js"]
