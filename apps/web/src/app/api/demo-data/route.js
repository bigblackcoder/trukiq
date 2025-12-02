import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    // Import auth dynamically to avoid compilation issues
    const { auth } = await import("@/auth");
    const session = await auth(request);

    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const authUserId = session.user.id;

    // Get or create user in the users table linked to auth_user
    let userRecord = await sql`
      SELECT id FROM users WHERE auth_user_id = ${authUserId}
    `;

    if (userRecord.length === 0) {
      // Create user record if it doesn't exist
      userRecord = await sql`
        INSERT INTO users (auth_user_id, email, created_at)
        VALUES (${authUserId}, ${session.user.email}, NOW())
        RETURNING id
      `;
    }

    const userId = userRecord[0].id;

    // Check if user already has trucks
    const existingTrucks = await sql`
      SELECT COUNT(*) as count FROM truck_profiles WHERE user_id = ${userId}
    `;

    if (existingTrucks[0].count > 0) {
      return Response.json({
        message: "Demo data already exists for this user",
      });
    }

    // Create demo trucks
    const truck1 = await sql`
      INSERT INTO truck_profiles (
        user_id, nickname, make, model, year, type, 
        telematics_provider, telematics_device_id, is_active
      ) VALUES (
        ${userId}, 
        'Highway Star', 'Kenworth', 'T680', 2022, 'Semi-truck',
        'Samsara', 'SAM-001-HWY', true
      )
      RETURNING *
    `;

    const truck2 = await sql`
      INSERT INTO truck_profiles (
        user_id, nickname, make, model, year, type, 
        telematics_provider, telematics_device_id, is_active
      ) VALUES (
        ${userId}, 
        'Mountain Mover', 'Peterbilt', '579', 2021, 'Semi-truck',
        'Geotab', 'GEO-002-MTN', false
      )
      RETURNING *
    `;

    // Add sample telemetry data for the active truck
    const truckId = truck1[0].id;

    await sql`
      INSERT INTO telemetry_logs (
        truck_id, timestamp, location_lat, location_lng, speed, fuel_level,
        engine_rpm, brake_temp, total_weight, grade_percentage, fuel_efficiency
      ) VALUES (
        ${truckId}, NOW(), 37.7749, -122.4194, 65.5, 75.2,
        1450, 185.0, 78000, 2.8, 6.2
      )
    `;

    // Add sample fuel purchase
    await sql`
      INSERT INTO fuel_purchases (
        truck_id, station_name, gallons, cost_per_gallon, total_cost, location
      ) VALUES (
        ${truckId}, 'Pilot Flying J', 150.5, 3.89, 585.45, 'Bakersfield, CA'
      )
    `;

    // Add sample weight calculation
    await sql`
      INSERT INTO weight_calculations (
        truck_id, cargo_weight, steer_axle, drive_axles, trailer_axles, is_legal
      ) VALUES (
        ${truckId}, 45000, 12000, 33000, 33000, true
      )
    `;

    return Response.json({
      success: true,
      message: "Demo data created successfully",
      trucks: [truck1[0], truck2[0]],
    });
  } catch (error) {
    console.error("Demo data creation error:", error);
    return Response.json(
      { error: "Failed to create demo data" },
      { status: 500 },
    );
  }
}
