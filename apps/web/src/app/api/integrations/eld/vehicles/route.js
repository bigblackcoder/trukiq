import sql from "@/app/api/utils/sql";

/**
 * ELD Vehicles API
 * GET: List ELD vehicles for a connection with mapping status
 * PATCH: Map an ELD vehicle to a TrukIQ truck profile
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
    const { searchParams } = new URL(request.url);
    const connectionId = searchParams.get('connectionId');
    const provider = searchParams.get('provider');

    // Build query based on filters
    let vehicles;
    if (connectionId) {
      vehicles = await sql`
        SELECT
          ev.id,
          ev.eld_connection_id,
          ev.provider_vehicle_id,
          ev.vin,
          ev.name,
          ev.make,
          ev.model,
          ev.year,
          ev.license_plate,
          ev.truck_profile_id,
          ev.is_mapped,
          ev.last_synced_at,
          ec.provider,
          tp.nickname as truck_nickname,
          tp.make as truck_make,
          tp.model as truck_model
        FROM eld_vehicles ev
        JOIN eld_connections ec ON ev.eld_connection_id = ec.id
        LEFT JOIN truck_profiles tp ON ev.truck_profile_id = tp.id
        WHERE ec.user_id = ${userId}
        AND ev.eld_connection_id = ${connectionId}::uuid
        ORDER BY ev.name ASC
      `;
    } else if (provider) {
      vehicles = await sql`
        SELECT
          ev.id,
          ev.eld_connection_id,
          ev.provider_vehicle_id,
          ev.vin,
          ev.name,
          ev.make,
          ev.model,
          ev.year,
          ev.license_plate,
          ev.truck_profile_id,
          ev.is_mapped,
          ev.last_synced_at,
          ec.provider,
          tp.nickname as truck_nickname,
          tp.make as truck_make,
          tp.model as truck_model
        FROM eld_vehicles ev
        JOIN eld_connections ec ON ev.eld_connection_id = ec.id
        LEFT JOIN truck_profiles tp ON ev.truck_profile_id = tp.id
        WHERE ec.user_id = ${userId}
        AND ec.provider = ${provider}
        ORDER BY ev.name ASC
      `;
    } else {
      // Get all vehicles across all connections
      vehicles = await sql`
        SELECT
          ev.id,
          ev.eld_connection_id,
          ev.provider_vehicle_id,
          ev.vin,
          ev.name,
          ev.make,
          ev.model,
          ev.year,
          ev.license_plate,
          ev.truck_profile_id,
          ev.is_mapped,
          ev.last_synced_at,
          ec.provider,
          tp.nickname as truck_nickname,
          tp.make as truck_make,
          tp.model as truck_model
        FROM eld_vehicles ev
        JOIN eld_connections ec ON ev.eld_connection_id = ec.id
        LEFT JOIN truck_profiles tp ON ev.truck_profile_id = tp.id
        WHERE ec.user_id = ${userId}
        AND ec.status = 'active'
        ORDER BY ec.provider, ev.name ASC
      `;
    }

    // Get user's truck profiles for mapping options
    const truckProfiles = await sql`
      SELECT id, nickname, make, model, year, vin
      FROM truck_profiles
      WHERE user_id = ${userId}
      AND is_active = true
      ORDER BY nickname ASC
    `;

    return Response.json({
      success: true,
      vehicles: vehicles.map(v => ({
        id: v.id,
        connectionId: v.eld_connection_id,
        provider: v.provider,
        providerVehicleId: v.provider_vehicle_id,
        vin: v.vin,
        name: v.name,
        make: v.make,
        model: v.model,
        year: v.year,
        licensePlate: v.license_plate,
        isMapped: v.is_mapped,
        lastSyncedAt: v.last_synced_at,
        mapping: v.truck_profile_id ? {
          truckProfileId: v.truck_profile_id,
          truckNickname: v.truck_nickname,
          truckMake: v.truck_make,
          truckModel: v.truck_model
        } : null
      })),
      truckProfiles: truckProfiles.map(t => ({
        id: t.id,
        nickname: t.nickname,
        make: t.make,
        model: t.model,
        year: t.year,
        vin: t.vin
      }))
    });

  } catch (error) {
    console.error("ELD vehicles fetch error:", error);
    return Response.json(
      { error: "Failed to fetch ELD vehicles", details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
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
    const { vehicleId, truckProfileId } = body;

    if (!vehicleId) {
      return Response.json(
        { error: "vehicleId is required" },
        { status: 400 }
      );
    }

    // Verify the ELD vehicle belongs to this user
    const vehicleCheck = await sql`
      SELECT ev.id, ec.user_id
      FROM eld_vehicles ev
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      WHERE ev.id = ${vehicleId}::uuid
    `;

    if (vehicleCheck.length === 0) {
      return Response.json(
        { error: "Vehicle not found" },
        { status: 404 }
      );
    }

    if (vehicleCheck[0].user_id !== userId) {
      return Response.json(
        { error: "Access denied" },
        { status: 403 }
      );
    }

    // If truckProfileId is provided, verify it belongs to this user
    if (truckProfileId) {
      const truckCheck = await sql`
        SELECT id FROM truck_profiles
        WHERE id = ${truckProfileId}::uuid
        AND user_id = ${userId}
      `;

      if (truckCheck.length === 0) {
        return Response.json(
          { error: "Truck profile not found" },
          { status: 404 }
        );
      }
    }

    // Update the mapping
    const result = await sql`
      UPDATE eld_vehicles
      SET
        truck_profile_id = ${truckProfileId ? truckProfileId : null}::uuid,
        is_mapped = ${truckProfileId ? true : false},
        updated_at = NOW()
      WHERE id = ${vehicleId}::uuid
      RETURNING id, name, truck_profile_id, is_mapped
    `;

    // If this is a new mapping, try to auto-match by VIN
    if (!truckProfileId) {
      // Check if we can auto-match by VIN
      const vehicle = await sql`
        SELECT vin FROM eld_vehicles WHERE id = ${vehicleId}::uuid
      `;

      if (vehicle[0]?.vin) {
        const matchingTruck = await sql`
          SELECT id, nickname FROM truck_profiles
          WHERE user_id = ${userId}
          AND vin = ${vehicle[0].vin}
          AND is_active = true
          LIMIT 1
        `;

        if (matchingTruck.length > 0) {
          await sql`
            UPDATE eld_vehicles
            SET
              truck_profile_id = ${matchingTruck[0].id}::uuid,
              is_mapped = true,
              updated_at = NOW()
            WHERE id = ${vehicleId}::uuid
          `;

          return Response.json({
            success: true,
            message: `Auto-matched to ${matchingTruck[0].nickname} by VIN`,
            vehicle: {
              id: vehicleId,
              truckProfileId: matchingTruck[0].id,
              isMapped: true,
              autoMatched: true
            }
          });
        }
      }
    }

    return Response.json({
      success: true,
      message: truckProfileId ? "Vehicle mapped to truck profile" : "Vehicle mapping removed",
      vehicle: {
        id: result[0].id,
        name: result[0].name,
        truckProfileId: result[0].truck_profile_id,
        isMapped: result[0].is_mapped
      }
    });

  } catch (error) {
    console.error("ELD vehicle mapping error:", error);
    return Response.json(
      { error: "Failed to update vehicle mapping", details: error.message },
      { status: 500 }
    );
  }
}
