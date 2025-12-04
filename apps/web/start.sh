#!/bin/bash
echo "Starting TrukIQ server v8..."
echo "NODE_ENV: $NODE_ENV"
echo "PORT: $PORT"
echo "HOST: $HOST"
echo "Working directory: $(pwd)"
echo "Node version: $(node --version)"

echo ""
echo "Checking environment variables:"
echo "DATABASE_URL set: $([ -n "$DATABASE_URL" ] && echo 'yes' || echo 'NO - MISSING!')"
echo "AUTH_SECRET set: $([ -n "$AUTH_SECRET" ] && echo 'yes' || echo 'NO - MISSING!')"

echo ""
echo "Listing build directory contents:"
ls -la ./build/server/

echo ""
echo "Checking server entry point:"
head -20 ./build/server/index.js

echo ""
echo "Starting server with NODE_DEBUG for module loading errors..."
exec env NODE_DEBUG=module,esm node \
  --enable-source-maps \
  --trace-uncaught \
  --trace-warnings \
  --unhandled-rejections=strict \
  ./build/server/index.js 2>&1
