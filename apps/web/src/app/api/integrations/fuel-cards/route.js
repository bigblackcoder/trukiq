import sql from "@/app/api/utils/sql";
import { encryptToken } from "@/services/integrations/crypto-utils.server";

/**
 * Fuel Card Connections API
 * GET: List user's fuel card connections
 * POST: Connect a new fuel card account
 * DELETE: Disconnect a fuel card provider
 */

export async function GET(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Get all fuel card connections for this user
    const connections = await sql`
      SELECT
        fc.id,
        fc.provider,
        fc.account_id,
        fc.account_name,
        fc.status,
        fc.last_sync_at,
        fc.sync_error,
        fc.cards_linked,
        fc.connected_at,
        (SELECT COUNT(*) FROM fuel_transactions ft WHERE ft.fuel_card_connection_id = fc.id) as transaction_count,
        (SELECT SUM(total_amount) FROM fuel_transactions ft WHERE ft.fuel_card_connection_id = fc.id) as total_spend
      FROM fuel_card_connections fc
      WHERE fc.user_id = ${userId}
      ORDER BY fc.connected_at DESC
    `;

    // Get available providers
    const availableProviders = [
      {
        id: 'wex',
        name: 'WEX / EFS',
        description: 'Connect your WEX or EFS fuel card for automatic transaction tracking',
        logo: '/images/integrations/wex-logo.png',
        features: ['Fuel purchases', 'DEF tracking', 'Location data', 'Price tracking'],
        networks: ['EFS Fleet Card', 'Fleet One EDGE', 'EFS Mastercard'],
        connected: connections.some(c => c.provider === 'wex' && c.status === 'active')
      },
      {
        id: 'comdata',
        name: 'Comdata',
        description: 'Connect your Comdata fuel card for automatic transaction tracking',
        logo: '/images/integrations/comdata-logo.png',
        features: ['Fuel purchases', 'Truck stop discounts', 'Location data', 'Spending controls'],
        networks: ['Comdata Fleet Card', 'Comdata Mastercard'],
        connected: connections.some(c => c.provider === 'comdata' && c.status === 'active')
      },
      {
        id: 'rts',
        name: 'RTS Financial',
        description: 'Connect your RTS Fleet One card for automatic transaction tracking',
        logo: '/images/integrations/rts-logo.png',
        features: ['No monthly fees', 'Fuel discounts', 'Location data'],
        networks: ['RTS Fleet One'],
        connected: connections.some(c => c.provider === 'rts' && c.status === 'active')
      }
    ];

    return Response.json({
      success: true,
      connections: connections.map(c => ({
        id: c.id,
        provider: c.provider,
        accountId: c.account_id ? `****${c.account_id.slice(-4)}` : null, // Mask account ID
        accountName: c.account_name,
        status: c.status,
        lastSyncAt: c.last_sync_at,
        syncError: c.sync_error,
        cardsLinked: c.cards_linked || 0,
        connectedAt: c.connected_at,
        transactionCount: parseInt(c.transaction_count) || 0,
        totalSpend: parseFloat(c.total_spend) || 0
      })),
      availableProviders
    });

  } catch (error) {
    console.error("Fuel card connections fetch error:", error);
    return Response.json(
      { error: "Failed to fetch fuel card connections", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const body = await request.json();
    const { provider, accountId, apiKey, apiSecret, accountName } = body;

    // Validate required fields
    if (!provider) {
      return Response.json(
        { error: "Provider is required" },
        { status: 400 }
      );
    }

    const validProviders = ['wex', 'comdata', 'rts'];
    if (!validProviders.includes(provider)) {
      return Response.json(
        { error: "Invalid provider. Must be one of: " + validProviders.join(', ') },
        { status: 400 }
      );
    }

    if (!accountId && !apiKey) {
      return Response.json(
        { error: "Account ID or API Key is required" },
        { status: 400 }
      );
    }

    // Check if already connected
    const existing = await sql`
      SELECT id, status FROM fuel_card_connections
      WHERE user_id = ${userId} AND provider = ${provider}
    `;

    if (existing.length > 0 && existing[0].status === 'active') {
      return Response.json(
        { error: "Already connected to " + provider },
        { status: 409 }
      );
    }

    // In production, validate credentials with the provider API here
    // For now, we'll simulate validation
    const isValid = await validateFuelCardCredentials(provider, accountId, apiKey, apiSecret);

    if (!isValid.success) {
      return Response.json(
        { error: isValid.error || "Invalid credentials" },
        { status: 400 }
      );
    }

    // Encrypt sensitive data
    const encryptedApiKey = encryptToken(apiKey);
    const encryptedApiSecret = encryptToken(apiSecret);

    // Insert or update connection
    const result = await sql`
      INSERT INTO fuel_card_connections (
        user_id,
        provider,
        account_id,
        account_name,
        api_key_encrypted,
        api_secret_encrypted,
        status,
        connected_at
      ) VALUES (
        ${userId},
        ${provider},
        ${accountId},
        ${accountName || `${provider.toUpperCase()} Account`},
        ${encryptedApiKey},
        ${encryptedApiSecret},
        'active',
        NOW()
      )
      ON CONFLICT (user_id, provider) DO UPDATE SET
        account_id = ${accountId},
        account_name = ${accountName || `${provider.toUpperCase()} Account`},
        api_key_encrypted = ${encryptedApiKey},
        api_secret_encrypted = ${encryptedApiSecret},
        status = 'active',
        sync_error = NULL,
        updated_at = NOW()
      RETURNING id, provider, account_name, status
    `;

    // Trigger initial transaction sync (async, don't wait)
    triggerInitialSync(result[0].id, provider, accountId, apiKey, apiSecret).catch(e => {
      console.error("Initial fuel card sync failed:", e);
    });

    return Response.json({
      success: true,
      message: `Connected to ${provider.toUpperCase()}`,
      connection: {
        id: result[0].id,
        provider: result[0].provider,
        accountName: result[0].account_name,
        status: result[0].status
      }
    });

  } catch (error) {
    console.error("Fuel card connection error:", error);
    return Response.json(
      { error: "Failed to connect fuel card", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const { searchParams } = new URL(request.url);
    const connectionId = searchParams.get('connectionId');
    const provider = searchParams.get('provider');

    if (!connectionId && !provider) {
      return Response.json(
        { error: "connectionId or provider required" },
        { status: 400 }
      );
    }

    // Verify ownership and disconnect
    let result;
    if (connectionId) {
      result = await sql`
        UPDATE fuel_card_connections
        SET
          status = 'disconnected',
          api_key_encrypted = NULL,
          api_secret_encrypted = NULL,
          updated_at = NOW()
        WHERE id = ${connectionId}::uuid
        AND user_id = ${userId}
        RETURNING id, provider
      `;
    } else {
      result = await sql`
        UPDATE fuel_card_connections
        SET
          status = 'disconnected',
          api_key_encrypted = NULL,
          api_secret_encrypted = NULL,
          updated_at = NOW()
        WHERE provider = ${provider}
        AND user_id = ${userId}
        RETURNING id, provider
      `;
    }

    if (result.length === 0) {
      return Response.json(
        { error: "Connection not found or already disconnected" },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      message: `Disconnected from ${result[0].provider.toUpperCase()}`,
      disconnectedId: result[0].id
    });

  } catch (error) {
    console.error("Fuel card disconnect error:", error);
    return Response.json(
      { error: "Failed to disconnect fuel card", details: error.message },
      { status: 500 }
    );
  }
}

/**
 * Validate fuel card credentials with provider
 * In production, this would call the actual provider API
 */
async function validateFuelCardCredentials(provider, accountId, apiKey, apiSecret) {
  // TODO: Implement actual provider validation
  // For now, simulate validation

  if (!apiKey && !accountId) {
    return { success: false, error: "Credentials required" };
  }

  // In production:
  // - WEX: Call WEX API to validate
  // - Comdata: Call Comdata API to validate
  // - RTS: Call RTS API to validate

  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));

  return { success: true };
}

/**
 * Trigger initial transaction sync
 * Fetches last 30 days of transactions
 */
async function triggerInitialSync(connectionId, provider, accountId, apiKey, apiSecret) {
  console.log(`Starting initial sync for ${provider} connection ${connectionId}`);

  // Log sync start
  await sql`
    INSERT INTO integration_sync_logs (
      connection_type,
      connection_id,
      sync_type,
      status,
      metadata
    ) VALUES (
      'fuel_card',
      ${connectionId}::uuid,
      'initial',
      'running',
      ${JSON.stringify({ provider, startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() })}
    )
  `;

  // TODO: Implement actual provider API calls
  // For now, log that sync would happen

  // Update connection last sync time
  await sql`
    UPDATE fuel_card_connections
    SET last_sync_at = NOW()
    WHERE id = ${connectionId}::uuid
  `;

  console.log(`Initial sync completed for ${provider} connection ${connectionId}`);
}
