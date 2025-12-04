import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    // Import auth dynamically to avoid compilation issues
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const authUserId = session.user.id;
    const body = await request.json();

    const {
      companyName,
      fleetSize,
      operationType,
      firstTruck,
      costs,
      routes,
    } = body;

    if (!companyName || !companyName.trim()) {
      return Response.json(
        { error: "Company name is required" },
        { status: 400 },
      );
    }

    // Update or create user record with company information
    let userRecord = await sql`
      SELECT id FROM users WHERE auth_user_id = ${authUserId}
    `;

    let userId;

    if (userRecord.length === 0) {
      // Create new user record with extended fields
      userRecord = await sql`
        INSERT INTO users (
          auth_user_id,
          email,
          company_name,
          fleet_size,
          operation_type,
          home_base_city,
          home_base_state,
          max_deadhead_miles,
          fuel_price_per_gallon,
          cost_per_mile,
          onboarding_completed,
          created_at
        )
        VALUES (
          ${authUserId},
          ${session.user.email},
          ${companyName.trim()},
          ${fleetSize || 1},
          ${operationType || 'owner_operator'},
          ${routes?.home_base_city || null},
          ${routes?.home_base_state || null},
          ${routes?.max_deadhead_miles || 100},
          ${costs?.fuel_price_per_gallon || 3.50},
          ${costs?.cost_per_mile || null},
          true,
          NOW()
        )
        RETURNING id, email, company_name
      `;
      userId = userRecord[0].id;
    } else {
      userId = userRecord[0].id;
      // Update existing user record
      await sql`
        UPDATE users SET
          company_name = ${companyName.trim()},
          fleet_size = COALESCE(${fleetSize}, fleet_size, 1),
          operation_type = COALESCE(${operationType}, operation_type, 'owner_operator'),
          home_base_city = COALESCE(${routes?.home_base_city}, home_base_city),
          home_base_state = COALESCE(${routes?.home_base_state}, home_base_state),
          max_deadhead_miles = COALESCE(${routes?.max_deadhead_miles}, max_deadhead_miles, 100),
          fuel_price_per_gallon = COALESCE(${costs?.fuel_price_per_gallon}, fuel_price_per_gallon, 3.50),
          cost_per_mile = COALESCE(${costs?.cost_per_mile}, cost_per_mile),
          onboarding_completed = true
        WHERE id = ${userId}
      `;
    }

    // Create first truck if provided
    let truckId = null;
    if (firstTruck && firstTruck.nickname) {
      // Check if user already has trucks
      const existingTrucks = await sql`
        SELECT id FROM truck_profiles WHERE user_id = ${userId} LIMIT 1
      `;

      if (existingTrucks.length === 0) {
        // Create the first truck
        const truckResult = await sql`
          INSERT INTO truck_profiles (
            user_id,
            nickname,
            make,
            model,
            year,
            type,
            mpg_loaded,
            telematics_provider,
            created_at
          )
          VALUES (
            ${userId},
            ${firstTruck.nickname.trim()},
            ${firstTruck.make || null},
            ${firstTruck.model || null},
            ${firstTruck.year || new Date().getFullYear()},
            ${firstTruck.type || 'dry_van'},
            ${firstTruck.avg_mpg || 6.5},
            ${firstTruck.telematics_provider !== 'none' ? firstTruck.telematics_provider : null},
            NOW()
          )
          RETURNING id
        `;
        truckId = truckResult[0].id;
      }
    }

    // Store cost breakdown in user_settings or a separate table if needed
    if (costs && (costs.driver_pay_per_mile || costs.insurance_per_mile || costs.maintenance_per_mile)) {
      // Check if user_settings exists for this user
      const existingSettings = await sql`
        SELECT id FROM user_settings WHERE user_id = ${userId} LIMIT 1
      `;

      const costBreakdown = JSON.stringify({
        driver_pay_per_mile: costs.driver_pay_per_mile,
        insurance_per_mile: costs.insurance_per_mile,
        maintenance_per_mile: costs.maintenance_per_mile,
      });

      if (existingSettings.length === 0) {
        await sql`
          INSERT INTO user_settings (user_id, cost_breakdown, created_at)
          VALUES (${userId}, ${costBreakdown}::jsonb, NOW())
          ON CONFLICT (user_id) DO UPDATE SET cost_breakdown = ${costBreakdown}::jsonb
        `;
      } else {
        await sql`
          UPDATE user_settings
          SET cost_breakdown = ${costBreakdown}::jsonb
          WHERE user_id = ${userId}
        `;
      }
    }

    // Get the final user data
    const finalUser = await sql`
      SELECT id, email, company_name, fleet_size, operation_type, onboarding_completed
      FROM users WHERE id = ${userId}
    `;

    return Response.json({
      success: true,
      user: {
        id: finalUser[0].id,
        email: finalUser[0].email,
        companyName: finalUser[0].company_name,
        fleetSize: finalUser[0].fleet_size,
        operationType: finalUser[0].operation_type,
        onboardingCompleted: finalUser[0].onboarding_completed,
      },
      truck: truckId ? { id: truckId } : null,
    });
  } catch (error) {
    console.error("Onboarding error:", error);
    return Response.json(
      { error: "Failed to complete onboarding", details: error.message },
      { status: 500 },
    );
  }
}

// GET - Check onboarding status
export async function GET(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session || !session.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const authUserId = session.user.id;

    const userRecord = await sql`
      SELECT
        id,
        company_name,
        fleet_size,
        operation_type,
        home_base_city,
        home_base_state,
        onboarding_completed
      FROM users
      WHERE auth_user_id = ${authUserId}
    `;

    if (userRecord.length === 0) {
      return Response.json({
        onboardingCompleted: false,
        user: null,
      });
    }

    const user = userRecord[0];

    // Check if user has trucks
    const truckCount = await sql`
      SELECT COUNT(*) as count FROM truck_profiles WHERE user_id = ${user.id}
    `;

    return Response.json({
      onboardingCompleted: user.onboarding_completed || false,
      user: {
        id: user.id,
        companyName: user.company_name,
        fleetSize: user.fleet_size,
        operationType: user.operation_type,
        homeBase: user.home_base_city && user.home_base_state
          ? `${user.home_base_city}, ${user.home_base_state}`
          : null,
      },
      hasTrucks: parseInt(truckCount[0].count) > 0,
    });
  } catch (error) {
    console.error("Onboarding status error:", error);
    return Response.json(
      { error: "Failed to get onboarding status" },
      { status: 500 },
    );
  }
}
