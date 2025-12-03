# Multi-stage build for TrukIQ web app
FROM node:20 AS builder

WORKDIR /app

# Set environment variable to use WASM fallback instead of native Rollup binary
ENV ROLLUP_SKIP_NATIVE=true

# Copy package files
COPY package*.json ./

# Install dependencies - using WASM fallback for Rollup
RUN rm -rf node_modules package-lock.json && \
    npm install --legacy-peer-deps --no-audit --no-fund

# Copy source code
COPY . .

# Build the application (using WASM fallback)
RUN ROLLUP_SKIP_NATIVE=true npm run build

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
