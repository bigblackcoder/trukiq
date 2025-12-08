import pkg from 'uuid';
const { v4: uuidv4 } = pkg;

/**
 * Samsara OAuth Connect - Initiates OAuth flow
 * GET: Returns the Samsara OAuth URL to redirect user to
 *
 * OAuth Flow:
 * 1. User clicks "Connect Samsara" in TrukIQ
 * 2. This endpoint generates OAuth URL with state token
 * 3. User is redirected to Samsara to authorize
 * 4. Samsara redirects back to /api/integrations/eld/samsara/callback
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

    // Check if Samsara OAuth is configured
    const clientId = process.env.SAMSARA_CLIENT_ID;
    const redirectUri = process.env.SAMSARA_REDIRECT_URI ||
      `${process.env.AUTH_URL || 'http://localhost:3000'}/api/integrations/eld/samsara/callback`;

    if (!clientId) {
      return Response.json({
        success: false,
        error: "Samsara integration not configured",
        message: "Please contact support to enable Samsara integration",
        configured: false
      }, { status: 503 });
    }

    // Generate state token for CSRF protection
    // In production, this should be stored in session/database and verified on callback
    const stateToken = uuidv4();

    // Store state token with user ID (in production, use Redis or database)
    // For now, we'll encode user info in the state (base64)
    const stateData = {
      userId: session.user.id,
      token: stateToken,
      timestamp: Date.now()
    };
    const state = Buffer.from(JSON.stringify(stateData)).toString('base64url');

    // Samsara OAuth scopes we need
    const scopes = [
      'vehicles:read',           // Read vehicle list and info
      'vehicle_stats:read',      // Read telemetry data
      'eld_compliance:read',     // Read HOS logs
      'fuel:read'                // Read fuel purchase data
    ].join(' ');

    // Build Samsara OAuth URL
    const samsaraAuthUrl = new URL('https://api.samsara.com/oauth2/authorize');
    samsaraAuthUrl.searchParams.set('client_id', clientId);
    samsaraAuthUrl.searchParams.set('response_type', 'code');
    samsaraAuthUrl.searchParams.set('redirect_uri', redirectUri);
    samsaraAuthUrl.searchParams.set('scope', scopes);
    samsaraAuthUrl.searchParams.set('state', state);

    return Response.json({
      success: true,
      authUrl: samsaraAuthUrl.toString(),
      provider: 'samsara',
      message: "Redirect user to authUrl to complete Samsara connection"
    });

  } catch (error) {
    console.error("Samsara connect error:", error);
    return Response.json(
      { error: "Failed to initiate Samsara connection", details: error.message },
      { status: 500 }
    );
  }
}
