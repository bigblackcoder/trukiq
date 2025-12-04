import sql from "@/app/api/utils/sql";
import { SamsaraSyncService } from "@/services/integrations/SamsaraSyncService";
import { TripDetectionService } from "@/services/integrations/TripDetectionService";

/**
 * ELD Sync API
 * POST: Trigger sync for all connections or a specific connection
 * GET: Get sync status and history
 *
 * This endpoint can be called by:
 * - Cron job (every 5 minutes)
 * - Manual trigger from UI
 * - Webhook from provider
 *
 * After syncing telemetry, also runs trip detection.
 */

export async function POST(request) {
  try {
    // For cron jobs, we may not have a session - use API key auth
    const authHeader = request.headers.get('Authorization');
    const cronSecret = process.env.CRON_SECRET;

    // Check for cron authorization or user session
    let isAuthorized = false;
    let userId = null;

    if (authHeader === `Bearer ${cronSecret}` && cronSecret) {
      // Cron job authorization
      isAuthorized = true;
    } else {
      // User session authorization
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
    const { connectionId, provider, syncType = 'incremental' } = body;

    const syncService = new SamsaraSyncService();
    let results;

    if (connectionId) {
      // Sync specific connection
      const connection = await sql`
        SELECT * FROM eld_connections
        WHERE id = ${connectionId}::uuid
        ${userId ? sql`AND user_id = ${userId}` : sql``}
      `;

      if (connection.length === 0) {
        return Response.json(
          { error: "Connection not found" },
          { status: 404 }
        );
      }

      await syncService.syncConnection(connection[0]);
      results = { total: 1, success: 1, failed: 0 };

    } else if (provider) {
      // Sync all connections for a specific provider
      const connections = await sql`
        SELECT * FROM eld_connections
        WHERE provider = ${provider}
        AND status = 'active'
        ${userId ? sql`AND user_id = ${userId}` : sql``}
      `;

      results = { total: connections.length, success: 0, failed: 0, errors: [] };

      for (const conn of connections) {
        try {
          await syncService.syncConnection(conn);
          results.success++;
        } catch (error) {
          results.failed++;
          results.errors.push({ connectionId: conn.id, error: error.message });
        }
      }

    } else if (userId) {
      // Sync all connections for current user
      const connections = await sql`
        SELECT * FROM eld_connections
        WHERE user_id = ${userId}
        AND status = 'active'
      `;

      results = { total: connections.length, success: 0, failed: 0, errors: [] };

      for (const conn of connections) {
        try {
          await syncService.syncConnection(conn);
          results.success++;
        } catch (error) {
          results.failed++;
          results.errors.push({ connectionId: conn.id, error: error.message });
        }
      }

    } else {
      // Cron: Sync all active connections
      results = await syncService.syncAllConnections();
    }

    // After telemetry sync, run trip detection
    let tripResults = null;
    try {
      const tripService = new TripDetectionService();
      tripResults = await tripService.detectTripsForAllVehicles();
    } catch (tripError) {
      console.error("Trip detection error (non-fatal):", tripError);
      tripResults = { error: tripError.message };
    }

    return Response.json({
      success: true,
      message: `Sync completed: ${results.success}/${results.total} successful`,
      results,
      tripDetection: tripResults
    });

  } catch (error) {
    console.error("ELD sync error:", error);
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
      // Verify user owns this connection
      const ownership = await sql`
        SELECT id FROM eld_connections
        WHERE id = ${connectionId}::uuid AND user_id = ${userId}
      `;

      if (ownership.length === 0) {
        return Response.json({ error: "Connection not found" }, { status: 404 });
      }

      syncLogs = await sql`
        SELECT * FROM integration_sync_logs
        WHERE connection_type = 'eld'
        AND connection_id = ${connectionId}::uuid
        ORDER BY started_at DESC
        LIMIT ${limit}
      `;
    } else {
      // Get sync logs for all user's ELD connections
      syncLogs = await sql`
        SELECT isl.*, ec.provider
        FROM integration_sync_logs isl
        JOIN eld_connections ec ON isl.connection_id = ec.id
        WHERE isl.connection_type = 'eld'
        AND ec.user_id = ${userId}
        ORDER BY isl.started_at DESC
        LIMIT ${limit}
      `;
    }

    // Get connection status summary
    const connectionStatus = await sql`
      SELECT
        ec.id,
        ec.provider,
        ec.status,
        ec.last_sync_at,
        ec.sync_error,
        (SELECT COUNT(*) FROM eld_telemetry_logs etl
         JOIN eld_vehicles ev ON etl.eld_vehicle_id = ev.id
         WHERE ev.eld_connection_id = ec.id
         AND etl.recorded_at > NOW() - INTERVAL '24 hours') as records_24h
      FROM eld_connections ec
      WHERE ec.user_id = ${userId}
      AND ec.status = 'active'
    `;

    return Response.json({
      success: true,
      connections: connectionStatus.map(c => ({
        id: c.id,
        provider: c.provider,
        status: c.status,
        lastSyncAt: c.last_sync_at,
        syncError: c.sync_error,
        records24h: parseInt(c.records_24h) || 0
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
        recordsUpdated: log.records_updated,
        errorMessage: log.error_message
      }))
    });

  } catch (error) {
    console.error("ELD sync status error:", error);
    return Response.json(
      { error: "Failed to get sync status", details: error.message },
      { status: 500 }
    );
  }
}
