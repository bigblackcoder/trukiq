import sql from "@/app/api/utils/sql";

/**
 * Fuel Transactions API
 * GET: List fuel transactions with optional filters
 * PATCH: Manually match/unmatch a transaction to a trip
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

    // Parse query params
    const connectionId = searchParams.get('connectionId');
    const truckId = searchParams.get('truckId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const matchStatus = searchParams.get('matchStatus'); // unmatched, auto_matched, manual_matched, ignored
    const limit = parseInt(searchParams.get('limit')) || 50;
    const offset = parseInt(searchParams.get('offset')) || 0;

    // Build dynamic query
    let whereClause = `fc.user_id = '${userId}'`;

    if (connectionId) {
      whereClause += ` AND ft.fuel_card_connection_id = '${connectionId}'::uuid`;
    }

    if (truckId) {
      whereClause += ` AND ft.truck_profile_id = '${truckId}'::uuid`;
    }

    if (startDate) {
      whereClause += ` AND ft.transaction_time >= '${startDate}'::timestamptz`;
    }

    if (endDate) {
      whereClause += ` AND ft.transaction_time <= '${endDate}'::timestamptz`;
    }

    if (matchStatus) {
      whereClause += ` AND ft.match_status = '${matchStatus}'`;
    }

    // Get transactions
    const transactions = await sql.unsafe(`
      SELECT
        ft.id,
        ft.fuel_card_connection_id,
        ft.provider_transaction_id,
        ft.eld_trip_id,
        ft.truck_profile_id,
        ft.transaction_time,
        ft.merchant_name,
        ft.merchant_city,
        ft.merchant_state,
        ft.fuel_type,
        ft.gallons,
        ft.price_per_gallon,
        ft.total_amount,
        ft.odometer_reading,
        ft.card_last_four,
        ft.match_status,
        ft.matched_at,
        ft.match_confidence,
        fc.provider,
        tp.nickname as truck_nickname
      FROM fuel_transactions ft
      JOIN fuel_card_connections fc ON ft.fuel_card_connection_id = fc.id
      LEFT JOIN truck_profiles tp ON ft.truck_profile_id = tp.id
      WHERE ${whereClause}
      ORDER BY ft.transaction_time DESC
      LIMIT ${limit} OFFSET ${offset}
    `);

    // Get total count
    const countResult = await sql.unsafe(`
      SELECT COUNT(*) as total
      FROM fuel_transactions ft
      JOIN fuel_card_connections fc ON ft.fuel_card_connection_id = fc.id
      WHERE ${whereClause}
    `);

    const total = parseInt(countResult[0]?.total) || 0;

    // Get summary stats
    const stats = await sql.unsafe(`
      SELECT
        COUNT(*) as total_transactions,
        SUM(gallons) as total_gallons,
        SUM(total_amount) as total_spent,
        AVG(price_per_gallon) as avg_price_per_gallon,
        COUNT(CASE WHEN match_status = 'unmatched' THEN 1 END) as unmatched_count
      FROM fuel_transactions ft
      JOIN fuel_card_connections fc ON ft.fuel_card_connection_id = fc.id
      WHERE ${whereClause}
    `);

    return Response.json({
      success: true,
      transactions: transactions.map(t => ({
        id: t.id,
        connectionId: t.fuel_card_connection_id,
        provider: t.provider,
        transactionId: t.provider_transaction_id,
        tripId: t.eld_trip_id,
        truckProfileId: t.truck_profile_id,
        truckNickname: t.truck_nickname,
        transactionTime: t.transaction_time,
        merchant: {
          name: t.merchant_name,
          city: t.merchant_city,
          state: t.merchant_state
        },
        fuelType: t.fuel_type,
        gallons: parseFloat(t.gallons),
        pricePerGallon: parseFloat(t.price_per_gallon),
        totalAmount: parseFloat(t.total_amount),
        odometerReading: t.odometer_reading ? parseFloat(t.odometer_reading) : null,
        cardLastFour: t.card_last_four,
        matchStatus: t.match_status,
        matchedAt: t.matched_at,
        matchConfidence: t.match_confidence ? parseFloat(t.match_confidence) : null
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + transactions.length < total
      },
      stats: {
        totalTransactions: parseInt(stats[0]?.total_transactions) || 0,
        totalGallons: parseFloat(stats[0]?.total_gallons) || 0,
        totalSpent: parseFloat(stats[0]?.total_spent) || 0,
        avgPricePerGallon: parseFloat(stats[0]?.avg_price_per_gallon) || 0,
        unmatchedCount: parseInt(stats[0]?.unmatched_count) || 0
      }
    });

  } catch (error) {
    console.error("Fuel transactions fetch error:", error);
    return Response.json(
      { error: "Failed to fetch fuel transactions", details: error.message },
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
    const { transactionId, tripId, action } = body;

    if (!transactionId) {
      return Response.json(
        { error: "transactionId is required" },
        { status: 400 }
      );
    }

    // Verify transaction belongs to user
    const transactionCheck = await sql`
      SELECT ft.id, fc.user_id
      FROM fuel_transactions ft
      JOIN fuel_card_connections fc ON ft.fuel_card_connection_id = fc.id
      WHERE ft.id = ${transactionId}::uuid
    `;

    if (transactionCheck.length === 0) {
      return Response.json(
        { error: "Transaction not found" },
        { status: 404 }
      );
    }

    if (transactionCheck[0].user_id !== userId) {
      return Response.json(
        { error: "Access denied" },
        { status: 403 }
      );
    }

    // Handle different actions
    if (action === 'ignore') {
      // Mark transaction as ignored (e.g., personal purchase)
      await sql`
        UPDATE fuel_transactions
        SET
          match_status = 'ignored',
          eld_trip_id = NULL,
          matched_at = NOW()
        WHERE id = ${transactionId}::uuid
      `;

      return Response.json({
        success: true,
        message: "Transaction marked as ignored"
      });
    }

    if (action === 'unmatch') {
      // Remove trip matching
      await sql`
        UPDATE fuel_transactions
        SET
          match_status = 'unmatched',
          eld_trip_id = NULL,
          matched_at = NULL,
          match_confidence = NULL
        WHERE id = ${transactionId}::uuid
      `;

      return Response.json({
        success: true,
        message: "Transaction unmatched from trip"
      });
    }

    // Manual match to trip
    if (tripId) {
      // Verify trip belongs to user
      const tripCheck = await sql`
        SELECT et.id, ec.user_id
        FROM eld_trips et
        JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
        JOIN eld_connections ec ON ev.eld_connection_id = ec.id
        WHERE et.id = ${tripId}::uuid
      `;

      if (tripCheck.length === 0) {
        return Response.json(
          { error: "Trip not found" },
          { status: 404 }
        );
      }

      if (tripCheck[0].user_id !== userId) {
        return Response.json(
          { error: "Access denied" },
          { status: 403 }
        );
      }

      // Update transaction with manual match
      await sql`
        UPDATE fuel_transactions
        SET
          eld_trip_id = ${tripId}::uuid,
          match_status = 'manual_matched',
          matched_at = NOW(),
          match_confidence = 1.0
        WHERE id = ${transactionId}::uuid
      `;

      return Response.json({
        success: true,
        message: "Transaction manually matched to trip"
      });
    }

    return Response.json(
      { error: "tripId or action required" },
      { status: 400 }
    );

  } catch (error) {
    console.error("Fuel transaction update error:", error);
    return Response.json(
      { error: "Failed to update fuel transaction", details: error.message },
      { status: 500 }
    );
  }
}
