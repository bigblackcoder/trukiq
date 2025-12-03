# Multi-stage build for TrukIQ web app
FROM node:20 AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies - fix Rollup native dependency npm bug
# Workaround for npm bug: explicitly install Rollup's native binary after main install
RUN rm -rf node_modules package-lock.json && \
    npm install --legacy-peer-deps --no-audit --no-fund && \
    npm install --legacy-peer-deps --no-save @rollup/rollup-linux-x64-gnu

# Copy source code
COPY . .

# Build the application
RUN npm run build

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
