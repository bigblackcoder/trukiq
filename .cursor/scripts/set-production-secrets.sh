#!/bin/bash
# TrukIQ Production Secrets Setup Script
# This script generates and sets required production secrets in Fly.io

set -e

echo "🔐 TrukIQ Production Secrets Setup"
echo "===================================="
echo ""

# Check if flyctl is installed
if ! command -v flyctl &> /dev/null; then
    echo "❌ Error: flyctl is not installed"
    echo "   Install it from: https://fly.io/docs/hands-on/install-flyctl/"
    exit 1
fi

# Check if logged in to Fly.io
if ! flyctl auth whoami &> /dev/null; then
    echo "❌ Error: Not logged in to Fly.io"
    echo "   Run: flyctl auth login"
    exit 1
fi

echo "✅ Fly.io CLI is ready"
echo ""

# Generate secrets
echo "🔑 Generating secure secrets..."
ENCRYPTION_KEY=$(openssl rand -hex 32)
CRON_SECRET=$(openssl rand -hex 32)

echo "✅ Secrets generated"
echo ""

# Display secrets (for user to save)
echo "📋 Generated Secrets (SAVE THESE SECURELY):"
echo "============================================"
echo "ENCRYPTION_KEY=$ENCRYPTION_KEY"
echo "CRON_SECRET=$CRON_SECRET"
echo ""
echo "⚠️  IMPORTANT: Save these secrets in a secure location!"
echo "   You'll need them if you need to reset or verify them."
echo ""

# Ask for confirmation
read -p "Do you want to set these secrets in Fly.io? (y/n) " -n 1 -r
echo ""
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Cancelled. Secrets were generated but not set."
    echo "   You can set them manually with:"
    echo "   flyctl secrets set ENCRYPTION_KEY=$ENCRYPTION_KEY"
    echo "   flyctl secrets set CRON_SECRET=$CRON_SECRET"
    exit 0
fi

# Set secrets
echo ""
echo "🚀 Setting secrets in Fly.io..."
echo ""

flyctl secrets set ENCRYPTION_KEY="$ENCRYPTION_KEY" --app trukiq
if [ $? -eq 0 ]; then
    echo "✅ ENCRYPTION_KEY set successfully"
else
    echo "❌ Failed to set ENCRYPTION_KEY"
    exit 1
fi

flyctl secrets set CRON_SECRET="$CRON_SECRET" --app trukiq
if [ $? -eq 0 ]; then
    echo "✅ CRON_SECRET set successfully"
else
    echo "❌ Failed to set CRON_SECRET"
    exit 1
fi

echo ""
echo "✅ All secrets set successfully!"
echo ""

# Verify secrets
echo "🔍 Verifying secrets..."
flyctl secrets list --app trukiq

echo ""
echo "✅ Setup complete!"
echo ""
echo "📋 Next Steps:"
echo "   1. Run database migrations (see launch-execution-plan.md)"
echo "   2. Test critical user flows"
echo "   3. Verify app is working"
echo ""

