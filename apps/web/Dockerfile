# Multi-stage build for TrukIQ web app
# Updated: 2024-12-02 - Fix Rollup native dependencies with pnpm
FROM node:20 AS builder

# Force cache invalidation - change this to force rebuild  
ARG BUILD_DATE=2024-12-02-v3
ARG CACHEBUST=force-rebuild-v3

WORKDIR /app

# Install pnpm (handles optional dependencies better than npm)
RUN echo "Installing pnpm..." && npm install -g pnpm@latest

# Copy package files
COPY package*.json ./

# Install dependencies using pnpm (better optional deps handling)
# pnpm handles optional dependencies correctly, no need for legacy-peer-deps
RUN rm -rf node_modules package-lock.json pnpm-lock.yaml && \
    pnpm install --no-frozen-lockfile

# Manually install Rollup native binary (fixes npm optional deps bug)
RUN cd node_modules/rollup && \
    npm install --no-save @rollup/rollup-linux-x64-gnu || \
    (cd /app && pnpm add -D @rollup/rollup-linux-x64-gnu --legacy-peer-deps)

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
