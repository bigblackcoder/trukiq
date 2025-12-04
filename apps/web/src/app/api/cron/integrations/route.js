/**
 * Cron Job Endpoint for ELD & Fuel Card Integrations
 *
 * This endpoint runs all integration sync tasks in sequence:
 * 0. Token refresh (proactive OAuth token renewal)
 * 1. ELD telemetry sync (Samsara/Motive)
 * 2. Trip detection from telemetry
 * 3. Fuel card transaction sync
 * 4. Transaction to trip matching
 * 5. Auto trip completion
 *
 * Should be called every 5-15 minutes by:
 * - GitHub Actions scheduled workflow
 * - External cron service (cron-job.org, Upstash)
 * - Or any scheduler that can make HTTP requests
 *
 * Authorization: Bearer token matching CRON_SECRET env var
 */

export async function POST(request) {
  const startTime = Date.now();

  try {
    // Verify cron authorization
    const authHeader = request.headers.get('Authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      console.warn('CRON_SECRET not configured - cron endpoint disabled');
      return Response.json(
        { error: "Cron not configured" },
        { status: 503 }
      );
    }

    if (authHeader !== `Bearer ${cronSecret}`) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { tasks = ['all'] } = body;

    const results = {
      timestamp: new Date().toISOString(),
      tasks: {},
      errors: []
    };

    // Task 0: Token Refresh (run first to ensure tokens are valid)
    if (tasks.includes('all') || tasks.includes('token_refresh')) {
      try {
        console.log('[Cron] Starting token refresh...');
        const { TokenRefreshService } = await import("@/services/integrations/TokenRefreshService");
        const tokenService = new TokenRefreshService();
        results.tasks.token_refresh = await tokenService.refreshAllExpiringTokens();
      } catch (error) {
        console.error('[Cron] Token refresh failed:', error);
        results.errors.push({ task: 'token_refresh', error: error.message });
        results.tasks.token_refresh = { error: error.message };
      }
    }

    // Task 1: ELD Telemetry Sync
    if (tasks.includes('all') || tasks.includes('eld_sync')) {
      try {
        console.log('[Cron] Starting ELD telemetry sync...');
        const { SamsaraSyncService } = await import("@/services/integrations/SamsaraSyncService");
        const eldService = new SamsaraSyncService();
        results.tasks.eld_sync = await eldService.syncAllConnections();
      } catch (error) {
        console.error('[Cron] ELD sync failed:', error);
        results.errors.push({ task: 'eld_sync', error: error.message });
        results.tasks.eld_sync = { error: error.message };
      }
    }

    // Task 2: Trip Detection
    if (tasks.includes('all') || tasks.includes('trip_detection')) {
      try {
        console.log('[Cron] Starting trip detection...');
        const { TripDetectionService } = await import("@/services/integrations/TripDetectionService");
        const tripService = new TripDetectionService();
        results.tasks.trip_detection = await tripService.detectTripsForAllVehicles();
      } catch (error) {
        console.error('[Cron] Trip detection failed:', error);
        results.errors.push({ task: 'trip_detection', error: error.message });
        results.tasks.trip_detection = { error: error.message };
      }
    }

    // Task 3: Fuel Card Sync
    if (tasks.includes('all') || tasks.includes('fuel_card_sync')) {
      try {
        console.log('[Cron] Starting fuel card sync...');
        const { FuelCardSyncService } = await import("@/services/integrations/FuelCardSyncService");
        const fuelService = new FuelCardSyncService();
        results.tasks.fuel_card_sync = await fuelService.syncAllConnections();
      } catch (error) {
        console.error('[Cron] Fuel card sync failed:', error);
        results.errors.push({ task: 'fuel_card_sync', error: error.message });
        results.tasks.fuel_card_sync = { error: error.message };
      }
    }

    // Task 4: Transaction Matching
    if (tasks.includes('all') || tasks.includes('transaction_matching')) {
      try {
        console.log('[Cron] Starting transaction matching...');
        const { TransactionMatcherService } = await import("@/services/integrations/TransactionMatcherService");
        const matcherService = new TransactionMatcherService();
        results.tasks.transaction_matching = await matcherService.matchAllUnmatchedTransactions();
      } catch (error) {
        console.error('[Cron] Transaction matching failed:', error);
        results.errors.push({ task: 'transaction_matching', error: error.message });
        results.tasks.transaction_matching = { error: error.message };
      }
    }

    // Task 5: Auto Completion
    if (tasks.includes('all') || tasks.includes('auto_completion')) {
      try {
        console.log('[Cron] Starting auto completion...');
        const { AutoCompletionService } = await import("@/services/integrations/AutoCompletionService");
        const completionService = new AutoCompletionService();
        results.tasks.auto_completion = await completionService.processAllPendingCompletions();
      } catch (error) {
        console.error('[Cron] Auto completion failed:', error);
        results.errors.push({ task: 'auto_completion', error: error.message });
        results.tasks.auto_completion = { error: error.message };
      }
    }

    const duration = Date.now() - startTime;
    results.duration_ms = duration;
    results.success = results.errors.length === 0;

    console.log(`[Cron] Integration sync completed in ${duration}ms with ${results.errors.length} errors`);

    return Response.json(results);

  } catch (error) {
    console.error('[Cron] Integration sync failed:', error);
    return Response.json(
      {
        success: false,
        error: error.message,
        duration_ms: Date.now() - startTime
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint for health check / status
 */
export async function GET(request) {
  // Simple auth check for status
  const authHeader = request.headers.get('Authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return Response.json({ status: 'unauthorized' }, { status: 401 });
  }

  return Response.json({
    status: 'ok',
    configured: !!cronSecret,
    endpoint: '/api/cron/integrations',
    tasks: [
      'token_refresh',
      'eld_sync',
      'trip_detection',
      'fuel_card_sync',
      'transaction_matching',
      'auto_completion'
    ],
    usage: {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer <CRON_SECRET>',
        'Content-Type': 'application/json'
      },
      body: {
        tasks: ['all'] // or specific tasks
      }
    }
  });
}
