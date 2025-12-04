/**
 * Mock ELD Flow Test Endpoint
 *
 * This endpoint simulates the complete ELD integration flow for testing:
 * 1. Creates mock ELD connection
 * 2. Creates mock vehicle
 * 3. Generates mock telemetry data
 * 4. Runs trip detection
 * 5. Creates mock fuel transactions
 * 6. Runs transaction matching
 * 7. Runs auto-completion
 *
 * IMPORTANT: Only available in development or with admin access
 */

import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    // Auth check - require session or dev mode
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    // Only allow in development or for admin users
    const isDev = process.env.NODE_ENV === 'development';
    const isAdmin = session.user.role === 'admin';

    if (!isDev && !isAdmin) {
      return Response.json(
        { error: "Mock endpoints only available in development" },
        { status: 403 }
      );
    }

    const userId = session.user.id;
    const body = await request.json().catch(() => ({}));
    const {
      tripMiles = 250,
      tripHours = 5,
      fuelGallons = 35,
      fuelCostPerGallon = 3.89,
      revenue = 850,
      includeLoadAnalysis = true,
      cleanupFirst = false
    } = body;

    const results = {
      steps: [],
      summary: {}
    };

    // Optional: Clean up previous test data
    if (cleanupFirst) {
      await cleanupTestData(userId);
      results.steps.push({ step: 'cleanup', success: true, message: 'Cleaned up previous test data' });
    }

    // Step 1: Create mock ELD connection
    const connectionResult = await createMockConnection(userId);
    results.steps.push({
      step: 'connection',
      success: true,
      connectionId: connectionResult.id,
      message: 'Created mock Samsara connection'
    });

    // Step 2: Create mock vehicle
    const vehicleResult = await createMockVehicle(connectionResult.id, userId);
    results.steps.push({
      step: 'vehicle',
      success: true,
      vehicleId: vehicleResult.id,
      message: `Created mock vehicle: ${vehicleResult.name}`
    });

    // Step 3: Create mock load analysis (if requested)
    let loadAnalysisId = null;
    if (includeLoadAnalysis) {
      const loadAnalysis = await createMockLoadAnalysis(userId, tripMiles, revenue);
      loadAnalysisId = loadAnalysis.id;
      results.steps.push({
        step: 'load_analysis',
        success: true,
        loadAnalysisId,
        message: 'Created mock load analysis for prediction comparison'
      });
    }

    // Step 4: Generate mock telemetry data (simulating a complete trip)
    const telemetryResult = await generateMockTelemetry(
      vehicleResult.id,
      tripMiles,
      tripHours,
      fuelGallons
    );
    results.steps.push({
      step: 'telemetry',
      success: true,
      recordsCreated: telemetryResult.recordsCreated,
      message: `Generated ${telemetryResult.recordsCreated} telemetry records`
    });

    // Step 5: Run trip detection
    const { TripDetectionService } = await import("@/services/integrations/TripDetectionService");
    const tripService = new TripDetectionService();
    const tripResult = await tripService.detectTripsForVehicle(vehicleResult);
    results.steps.push({
      step: 'trip_detection',
      success: true,
      ...tripResult,
      message: tripResult.tripId
        ? `Detected trip: ${tripResult.tripId}`
        : 'Trip detection processed'
    });

    // Get the created trip
    const trips = await sql`
      SELECT * FROM eld_trips
      WHERE eld_vehicle_id = ${vehicleResult.id}
      ORDER BY created_at DESC
      LIMIT 1
    `;

    let tripId = trips.length > 0 ? trips[0].id : null;

    // If we have a trip and load analysis, link them
    if (tripId && loadAnalysisId) {
      await sql`
        UPDATE eld_trips
        SET load_analysis_id = ${loadAnalysisId}
        WHERE id = ${tripId}
      `;
    }

    // Step 6: Create mock fuel card connection and transactions
    const fuelResult = await createMockFuelData(
      userId,
      tripId,
      fuelGallons,
      fuelCostPerGallon,
      telemetryResult.tripStartTime,
      telemetryResult.tripEndTime
    );
    results.steps.push({
      step: 'fuel_transactions',
      success: true,
      ...fuelResult,
      message: `Created ${fuelResult.transactionsCreated} fuel transactions`
    });

    // Step 7: Run transaction matching
    const { TransactionMatcherService } = await import("@/services/integrations/TransactionMatcherService");
    const matcherService = new TransactionMatcherService();
    const matchResult = await matcherService.matchAllUnmatchedTransactions();
    results.steps.push({
      step: 'transaction_matching',
      success: true,
      ...matchResult,
      message: `Matched ${matchResult.matched} of ${matchResult.processed} transactions`
    });

    // Step 8: Complete the trip to trigger auto-completion
    if (tripId) {
      await sql`
        UPDATE eld_trips
        SET
          status = 'completed',
          auto_completed = true
        WHERE id = ${tripId}
      `;
    }

    // Step 9: Run auto-completion
    const { AutoCompletionService } = await import("@/services/integrations/AutoCompletionService");
    const completionService = new AutoCompletionService();
    const completionResult = await completionService.processAllPendingCompletions();
    results.steps.push({
      step: 'auto_completion',
      success: true,
      ...completionResult,
      message: `Auto-completed ${completionResult.completed} trips`
    });

    // Get final completion record
    const completion = await sql`
      SELECT * FROM trip_completions
      WHERE eld_trip_id = ${tripId}
      ORDER BY created_at DESC
      LIMIT 1
    `;

    // Summary
    results.summary = {
      tripId,
      loadAnalysisId,
      connectionId: connectionResult.id,
      vehicleId: vehicleResult.id,
      completionId: completion.length > 0 ? completion[0].id : null,
      actualProfit: completion.length > 0 ? parseFloat(completion[0].actual_profit) : null,
      actualFuelCost: completion.length > 0 ? parseFloat(completion[0].actual_fuel_cost) : null,
      predictedProfit: includeLoadAnalysis ? (revenue - (fuelGallons * fuelCostPerGallon)) : null,
      dataQualityScore: completion.length > 0 ? parseFloat(completion[0].data_quality_score) : null,
      message: 'Mock ELD flow completed successfully! Check your dashboard for the auto-completed trip.'
    };

    return Response.json({
      success: true,
      results
    });

  } catch (error) {
    console.error("Mock ELD flow error:", error);
    return Response.json(
      { error: "Mock flow failed", details: error.message },
      { status: 500 }
    );
  }
}

/**
 * Create mock ELD connection
 */
async function createMockConnection(userId) {
  // Check for existing mock connection
  const existing = await sql`
    SELECT * FROM eld_connections
    WHERE user_id = ${userId}
    AND provider = 'samsara'
    AND connection_name LIKE '%Mock%'
    LIMIT 1
  `;

  if (existing.length > 0) {
    return existing[0];
  }

  const connection = await sql`
    INSERT INTO eld_connections (
      user_id,
      provider,
      access_token,
      refresh_token,
      token_expires_at,
      status,
      connection_name,
      last_sync_at
    ) VALUES (
      ${userId},
      'samsara',
      'mock_access_token_${Date.now()}',
      'mock_refresh_token',
      ${new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)},
      'active',
      'Mock Samsara Connection (Test)',
      NOW()
    )
    RETURNING *
  `;

  return connection[0];
}

/**
 * Create mock vehicle
 */
async function createMockVehicle(connectionId, userId) {
  // Check for existing mock vehicle
  const existing = await sql`
    SELECT ev.*, ec.user_id
    FROM eld_vehicles ev
    JOIN eld_connections ec ON ev.eld_connection_id = ec.id
    WHERE ev.eld_connection_id = ${connectionId}
    AND ev.vehicle_name LIKE '%Mock%'
    LIMIT 1
  `;

  if (existing.length > 0) {
    return { ...existing[0], user_id: userId };
  }

  // Get or create a truck profile for this user
  let truckProfile = await sql`
    SELECT * FROM truck_profiles
    WHERE user_id = ${userId}
    LIMIT 1
  `;

  let truckProfileId = null;
  if (truckProfile.length > 0) {
    truckProfileId = truckProfile[0].id;
  }

  const vehicle = await sql`
    INSERT INTO eld_vehicles (
      eld_connection_id,
      external_vehicle_id,
      vehicle_name,
      vin,
      make,
      model,
      year,
      truck_profile_id,
      status
    ) VALUES (
      ${connectionId},
      'mock_vehicle_${Date.now()}',
      'Mock Test Truck',
      'MOCK1234567890123',
      'Freightliner',
      'Cascadia',
      2022,
      ${truckProfileId},
      'active'
    )
    RETURNING *
  `;

  return { ...vehicle[0], user_id: userId };
}

/**
 * Create mock load analysis for prediction comparison
 */
async function createMockLoadAnalysis(userId, tripMiles, revenue) {
  const estimatedFuelGallons = tripMiles / 7; // Assume 7 MPG
  const estimatedFuelCost = estimatedFuelGallons * 4.00; // Assume $4/gal
  const predictedProfit = revenue - estimatedFuelCost;

  const analysis = await sql`
    INSERT INTO load_analyses (
      user_id,
      origin_address,
      destination_address,
      distance_miles,
      rate_offered,
      predicted_profit,
      predicted_fuel_cost,
      fuel_cost,
      status,
      created_at
    ) VALUES (
      ${userId},
      '123 Mock Origin St, Chicago, IL 60601',
      '456 Mock Destination Ave, Indianapolis, IN 46201',
      ${tripMiles},
      ${revenue},
      ${predictedProfit},
      ${estimatedFuelCost},
      ${estimatedFuelCost},
      'analyzed',
      NOW()
    )
    RETURNING *
  `;

  return analysis[0];
}

/**
 * Generate mock telemetry data simulating a trip
 */
async function generateMockTelemetry(vehicleId, tripMiles, tripHours, fuelGallons) {
  const now = new Date();
  const tripEndTime = new Date(now.getTime() - 30 * 60 * 1000); // 30 minutes ago
  const tripStartTime = new Date(tripEndTime.getTime() - tripHours * 60 * 60 * 1000);

  // Starting conditions
  const startOdometer = 150000; // 150,000 miles
  const startFuelPercent = 85;
  const endFuelPercent = startFuelPercent - (fuelGallons / 200 * 100); // Assume 200 gallon tank

  // Generate telemetry points every 15 minutes
  const intervalMs = 15 * 60 * 1000;
  const numPoints = Math.ceil((tripEndTime - tripStartTime) / intervalMs) + 2;

  let recordsCreated = 0;

  // Starting location (Chicago)
  let lat = 41.8781;
  let lng = -87.6298;

  // Ending location (Indianapolis)
  const endLat = 39.7684;
  const endLng = -86.1581;

  for (let i = 0; i < numPoints; i++) {
    const timestamp = new Date(tripStartTime.getTime() + i * intervalMs);
    const progress = i / (numPoints - 1);

    // Interpolate position
    const currentLat = lat + (endLat - lat) * progress;
    const currentLng = lng + (endLng - lng) * progress;

    // Interpolate odometer and fuel
    const currentOdometer = startOdometer + tripMiles * progress;
    const currentFuelPercent = startFuelPercent - (startFuelPercent - endFuelPercent) * progress;

    // Engine is on during trip, off at start and end
    const engineState = (i === 0) ? 'Off' : (i === numPoints - 1) ? 'Off' : 'On';

    await sql`
      INSERT INTO eld_telemetry_logs (
        eld_vehicle_id,
        timestamp,
        latitude,
        longitude,
        speed_mph,
        heading,
        odometer_miles,
        fuel_percent,
        engine_state,
        engine_hours,
        raw_data
      ) VALUES (
        ${vehicleId},
        ${timestamp},
        ${currentLat},
        ${currentLng},
        ${engineState === 'On' ? 55 + Math.random() * 15 : 0},
        ${Math.random() * 360},
        ${currentOdometer},
        ${currentFuelPercent},
        ${engineState},
        ${1000 + tripHours * progress},
        ${JSON.stringify({ source: 'mock', generated_at: now.toISOString() })}
      )
    `;

    recordsCreated++;
  }

  return {
    recordsCreated,
    tripStartTime,
    tripEndTime,
    startLat: lat,
    startLng: lng,
    endLat,
    endLng
  };
}

/**
 * Create mock fuel card connection and transactions
 */
async function createMockFuelData(userId, tripId, fuelGallons, pricePerGallon, tripStart, tripEnd) {
  // Create or get mock fuel card connection
  let connection = await sql`
    SELECT * FROM fuel_card_connections
    WHERE user_id = ${userId}
    AND provider = 'wex'
    AND connection_name LIKE '%Mock%'
    LIMIT 1
  `;

  if (connection.length === 0) {
    connection = await sql`
      INSERT INTO fuel_card_connections (
        user_id,
        provider,
        encrypted_credentials,
        status,
        connection_name,
        last_sync_at
      ) VALUES (
        ${userId},
        'wex',
        'mock_encrypted_credentials',
        'active',
        'Mock WEX Card (Test)',
        NOW()
      )
      RETURNING *
    `;
  }

  const connectionId = connection[0].id;

  // Create fuel transaction(s) during the trip
  // Split into 1-2 transactions for realism
  const numTransactions = fuelGallons > 50 ? 2 : 1;
  const gallonsPerTx = fuelGallons / numTransactions;

  let transactionsCreated = 0;

  for (let i = 0; i < numTransactions; i++) {
    // Transaction time during the trip (roughly at fuel stops)
    const txProgress = numTransactions === 1 ? 0.5 : (i === 0 ? 0.3 : 0.7);
    const txTime = new Date(tripStart.getTime() + (tripEnd - tripStart) * txProgress);

    // Location somewhere along the route
    const txLat = 41.8781 + (39.7684 - 41.8781) * txProgress;
    const txLng = -87.6298 + (-86.1581 - (-87.6298)) * txProgress;

    const gallons = gallonsPerTx + (Math.random() - 0.5) * 5; // Add some variance
    const totalAmount = gallons * pricePerGallon;

    await sql`
      INSERT INTO fuel_transactions (
        fuel_card_connection_id,
        external_transaction_id,
        transaction_time,
        merchant_name,
        merchant_address,
        location_lat,
        location_lng,
        gallons,
        price_per_gallon,
        total_amount,
        fuel_type,
        card_last_four,
        driver_id,
        odometer_reading,
        match_status,
        raw_data
      ) VALUES (
        ${connectionId},
        ${'mock_tx_' + Date.now() + '_' + i},
        ${txTime},
        ${i === 0 ? 'Love\'s Travel Stop' : 'Pilot Flying J'},
        ${i === 0 ? '1234 Interstate Dr, Lafayette, IN 47905' : '5678 Highway Ave, Crawfordsville, IN 47933'},
        ${txLat},
        ${txLng},
        ${gallons},
        ${pricePerGallon},
        ${totalAmount},
        'diesel',
        '4321',
        'MOCK_DRIVER_001',
        ${150000 + 250 * txProgress},
        'unmatched',
        ${JSON.stringify({ source: 'mock', generated_at: new Date().toISOString() })}
      )
    `;

    transactionsCreated++;
  }

  return {
    connectionId,
    transactionsCreated,
    totalGallons: fuelGallons,
    totalCost: fuelGallons * pricePerGallon
  };
}

/**
 * Clean up previous test data for a user
 */
async function cleanupTestData(userId) {
  // Delete in reverse dependency order

  // 1. Delete trip completions linked to mock ELD trips
  await sql`
    DELETE FROM trip_completions
    WHERE eld_trip_id IN (
      SELECT et.id FROM eld_trips et
      JOIN eld_vehicles ev ON et.eld_vehicle_id = ev.id
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      WHERE ec.user_id = ${userId}
      AND ec.connection_name LIKE '%Mock%'
    )
  `;

  // 2. Delete fuel transactions from mock connections
  await sql`
    DELETE FROM fuel_transactions
    WHERE fuel_card_connection_id IN (
      SELECT id FROM fuel_card_connections
      WHERE user_id = ${userId}
      AND connection_name LIKE '%Mock%'
    )
  `;

  // 3. Delete mock fuel card connections
  await sql`
    DELETE FROM fuel_card_connections
    WHERE user_id = ${userId}
    AND connection_name LIKE '%Mock%'
  `;

  // 4. Delete ELD trips from mock vehicles
  await sql`
    DELETE FROM eld_trips
    WHERE eld_vehicle_id IN (
      SELECT ev.id FROM eld_vehicles ev
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      WHERE ec.user_id = ${userId}
      AND ec.connection_name LIKE '%Mock%'
    )
  `;

  // 5. Delete telemetry from mock vehicles
  await sql`
    DELETE FROM eld_telemetry_logs
    WHERE eld_vehicle_id IN (
      SELECT ev.id FROM eld_vehicles ev
      JOIN eld_connections ec ON ev.eld_connection_id = ec.id
      WHERE ec.user_id = ${userId}
      AND ec.connection_name LIKE '%Mock%'
    )
  `;

  // 6. Delete mock vehicles
  await sql`
    DELETE FROM eld_vehicles
    WHERE eld_connection_id IN (
      SELECT id FROM eld_connections
      WHERE user_id = ${userId}
      AND connection_name LIKE '%Mock%'
    )
  `;

  // 7. Delete mock ELD connections
  await sql`
    DELETE FROM eld_connections
    WHERE user_id = ${userId}
    AND connection_name LIKE '%Mock%'
  `;

  // 8. Delete mock load analyses
  await sql`
    DELETE FROM load_analyses
    WHERE user_id = ${userId}
    AND origin_address LIKE '%Mock%'
  `;
}

/**
 * GET endpoint for test status/documentation
 */
export async function GET() {
  return Response.json({
    endpoint: '/api/integrations/test/mock-eld-flow',
    description: 'Simulates complete ELD integration flow for testing',
    method: 'POST',
    authentication: 'Session required (dev mode or admin)',
    parameters: {
      tripMiles: 'Number of miles for mock trip (default: 250)',
      tripHours: 'Duration of mock trip in hours (default: 5)',
      fuelGallons: 'Fuel consumed in gallons (default: 35)',
      fuelCostPerGallon: 'Price per gallon (default: 3.89)',
      revenue: 'Load revenue for profit calculation (default: 850)',
      includeLoadAnalysis: 'Create load_analysis for prediction comparison (default: true)',
      cleanupFirst: 'Remove previous test data before running (default: false)'
    },
    steps: [
      '1. Creates mock Samsara ELD connection',
      '2. Creates mock vehicle linked to connection',
      '3. Optionally creates load_analysis for prediction',
      '4. Generates telemetry data simulating a complete trip',
      '5. Runs trip detection to create eld_trip record',
      '6. Creates mock WEX fuel card connection and transactions',
      '7. Runs transaction matching to link fuel to trip',
      '8. Runs auto-completion to create trip_completion record',
      '9. Returns summary with actual vs predicted profit'
    ],
    example: {
      request: {
        tripMiles: 300,
        tripHours: 6,
        fuelGallons: 42,
        fuelCostPerGallon: 3.75,
        revenue: 1000,
        cleanupFirst: true
      }
    }
  });
}
