import sql from "@/app/api/utils/sql";

/**
 * Fuel Card Sync API
 * POST: Trigger sync for all connections or a specific connection
 * GET: Get sync status and history
 *
 * After syncing transactions, also runs transaction matching.
 */

export async function POST(request) {
  try {
    // Support both cron and user auth
    const authHeader = request.headers.get('Authorization');
    const cronSecret = process.env.CRON_SECRET;

    let isAuthorized = false;
    let userId = null;

    if (authHeader === `Bearer ${cronSecret}` && cronSecret) {
      isAuthorized = true;
    } else {
      const { auth } = await import("@/auth");
      const session = await auth();
      if (session?.user?.id) {
        isAuthorized = true;
        userId = session.user.id;
      }
    }

    if (!isAuthorized) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { connectionId, provider } = body;

    const { FuelCardSyncService } = await import("@/services/integrations/FuelCardSyncService");
    const syncService = new FuelCardSyncService();
    let results;

    if (connectionId) {
      // Sync specific connection
      const connection = await sql`
        SELECT * FROM fuel_card_connections
        WHERE id = ${connectionId}::uuid
        ${userId ? sql`AND user_id = ${userId}` : sql``}
      `;

      if (connection.length === 0) {
        return Response.json({ error: "Connection not found" }, { status: 404 });
      }

      const syncResult = await syncService.syncConnection(connection[0]);
      results = { total: 1, success: 1, failed: 0, transactionsImported: syncResult.transactionsCreated };

    } else if (provider) {
      // Sync all connections for a specific provider
      const connections = await sql`
        SELECT * FROM fuel_card_connections
        WHERE provider = ${provider}
        AND status = 'active'
        ${userId ? sql`AND user_id = ${userId}` : sql``}
      `;

      results = { total: connections.length, success: 0, failed: 0, transactionsImported: 0, errors: [] };

      for (const conn of connections) {
        try {
          const syncResult = await syncService.syncConnection(conn);
          results.success++;
          results.transactionsImported += syncResult.transactionsCreated;
        } catch (error) {
          results.failed++;
          results.errors.push({ connectionId: conn.id, error: error.message });
        }
      }

    } else if (userId) {
      // Sync all connections for current user
      const connections = await sql`
        SELECT * FROM fuel_card_connections
        WHERE user_id = ${userId}
        AND status = 'active'
      `;

      results = { total: connections.length, success: 0, failed: 0, transactionsImported: 0, errors: [] };

      for (const conn of connections) {
        try {
          const syncResult = await syncService.syncConnection(conn);
          results.success++;
          results.transactionsImported += syncResult.transactionsCreated;
        } catch (error) {
          results.failed++;
          results.errors.push({ connectionId: conn.id, error: error.message });
        }
      }

    } else {
      // Cron: Sync all active connections
      results = await syncService.syncAllConnections();
    }

    // After syncing, run transaction matching
    let matchResults = null;
    try {
      const { TransactionMatcherService } = await import("@/services/integrations/TransactionMatcherService");
      const matcherService = new TransactionMatcherService();
      matchResults = await matcherService.matchAllUnmatchedTransactions();
    } catch (matchError) {
      console.error("Transaction matching error (non-fatal):", matchError);
      matchResults = { error: matchError.message };
    }

    return Response.json({
      success: true,
      message: `Sync completed: ${results.success}/${results.total} successful, ${results.transactionsImported} transactions imported`,
      results,
      transactionMatching: matchResults
    });

  } catch (error) {
    console.error("Fuel card sync error:", error);
    return Response.json(
      { error: "Sync failed", details: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const { searchParams } = new URL(request.url);
    const connectionId = searchParams.get('connectionId');
    const limit = parseInt(searchParams.get('limit')) || 20;

    // Get sync history
    let syncLogs;
    if (connectionId) {
      const ownership = await sql`
        SELECT id FROM fuel_card_connections
        WHERE id = ${connectionId}::uuid AND user_id = ${userId}
      `;

      if (ownership.length === 0) {
        return Response.json({ error: "Connection not found" }, { status: 404 });
      }

      syncLogs = await sql`
        SELECT * FROM integration_sync_logs
        WHERE connection_type = 'fuel_card'
        AND connection_id = ${connectionId}::uuid
        ORDER BY started_at DESC
        LIMIT ${limit}
      `;
    } else {
      syncLogs = await sql`
        SELECT isl.*, fc.provider
        FROM integration_sync_logs isl
        JOIN fuel_card_connections fc ON isl.connection_id = fc.id
        WHERE isl.connection_type = 'fuel_card'
        AND fc.user_id = ${userId}
        ORDER BY isl.started_at DESC
        LIMIT ${limit}
      `;
    }

    // Get connection status summary
    const connectionStatus = await sql`
      SELECT
        fc.id,
        fc.provider,
        fc.status,
        fc.last_sync_at,
        fc.sync_error,
        (SELECT COUNT(*) FROM fuel_transactions ft
         WHERE ft.fuel_card_connection_id = fc.id
         AND ft.transaction_time > NOW() - INTERVAL '7 days') as transactions_7d,
        (SELECT SUM(total_amount) FROM fuel_transactions ft
         WHERE ft.fuel_card_connection_id = fc.id
         AND ft.transaction_time > NOW() - INTERVAL '7 days') as spend_7d
      FROM fuel_card_connections fc
      WHERE fc.user_id = ${userId}
      AND fc.status = 'active'
    `;

    return Response.json({
      success: true,
      connections: connectionStatus.map(c => ({
        id: c.id,
        provider: c.provider,
        status: c.status,
        lastSyncAt: c.last_sync_at,
        syncError: c.sync_error,
        transactions7d: parseInt(c.transactions_7d) || 0,
        spend7d: parseFloat(c.spend_7d) || 0
      })),
      syncLogs: syncLogs.map(log => ({
        id: log.id,
        connectionId: log.connection_id,
        provider: log.provider,
        syncType: log.sync_type,
        status: log.status,
        startedAt: log.started_at,
        completedAt: log.completed_at,
        recordsFetched: log.records_fetched,
        recordsCreated: log.records_created,
        errorMessage: log.error_message
      }))
    });

  } catch (error) {
    console.error("Fuel card sync status error:", error);
    return Response.json(
      { error: "Failed to get sync status", details: error.message },
      { status: 500 }
    );
  }
}
