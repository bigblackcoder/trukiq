import sql from "@/app/api/utils/sql";

/**
 * ELD Connections API
 * GET: List user's ELD connections
 * DELETE: Disconnect an ELD provider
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

    // Get all ELD connections for this user
    const connections = await sql`
      SELECT
        ec.id,
        ec.provider,
        ec.provider_org_name,
        ec.status,
        ec.last_sync_at,
        ec.sync_error,
        ec.connected_at,
        (SELECT COUNT(*) FROM eld_vehicles ev WHERE ev.eld_connection_id = ec.id) as vehicle_count,
        (SELECT COUNT(*) FROM eld_vehicles ev WHERE ev.eld_connection_id = ec.id AND ev.is_mapped = true) as mapped_vehicle_count
      FROM eld_connections ec
      WHERE ec.user_id = ${userId}
      ORDER BY ec.connected_at DESC
    `;

    // Get available providers
    const availableProviders = [
      {
        id: 'samsara',
        name: 'Samsara',
        description: 'Connect your Samsara ELD for automatic trip tracking',
        logo: '/images/integrations/samsara-logo.png',
        features: ['Real-time GPS', 'Fuel tracking', 'HOS compliance', 'Trip detection'],
        connected: connections.some(c => c.provider === 'samsara' && c.status === 'active')
      },
      {
        id: 'motive',
        name: 'Motive (KeepTruckin)',
        description: 'Connect your Motive ELD for automatic trip tracking',
        logo: '/images/integrations/motive-logo.png',
        features: ['Real-time GPS', 'Fuel tracking', 'HOS compliance', 'Trip detection'],
        connected: connections.some(c => c.provider === 'motive' && c.status === 'active')
      }
    ];

    return Response.json({
      success: true,
      connections: connections.map(c => ({
        id: c.id,
        provider: c.provider,
        organizationName: c.provider_org_name,
        status: c.status,
        lastSyncAt: c.last_sync_at,
        syncError: c.sync_error,
        connectedAt: c.connected_at,
        vehicleCount: parseInt(c.vehicle_count) || 0,
        mappedVehicleCount: parseInt(c.mapped_vehicle_count) || 0
      })),
      availableProviders
    });

  } catch (error) {
    console.error("ELD connections fetch error:", error);
    return Response.json(
      { error: "Failed to fetch ELD connections", details: error.message },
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
        UPDATE eld_connections
        SET
          status = 'disconnected',
          access_token = NULL,
          refresh_token = NULL,
          updated_at = NOW()
        WHERE id = ${connectionId}::uuid
        AND user_id = ${userId}
        RETURNING id, provider
      `;
    } else {
      result = await sql`
        UPDATE eld_connections
        SET
          status = 'disconnected',
          access_token = NULL,
          refresh_token = NULL,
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
      message: `Disconnected from ${result[0].provider}`,
      disconnectedId: result[0].id
    });

  } catch (error) {
    console.error("ELD disconnect error:", error);
    return Response.json(
      { error: "Failed to disconnect ELD", details: error.message },
      { status: 500 }
    );
  }
}
