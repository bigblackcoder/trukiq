import sql from "@/app/api/utils/sql";
import { encryptToken, decryptToken } from "@/services/integrations/crypto-utils.server";

/**
 * Samsara OAuth Callback - Handles OAuth redirect from Samsara
 * GET: Exchange authorization code for access token
 *
 * OAuth Flow:
 * 1. Samsara redirects here with ?code=xxx&state=xxx
 * 2. We verify the state token
 * 3. Exchange code for access + refresh tokens
 * 4. Store encrypted tokens in database
 * 5. Fetch initial vehicle list
 * 6. Redirect user back to integrations page
 */

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    // Base URL for redirects
    const baseUrl = process.env.AUTH_URL || 'http://localhost:3000';

    // Handle OAuth errors
    if (error) {
      console.error("Samsara OAuth error:", error, errorDescription);
      return Response.redirect(
        `${baseUrl}/settings/integrations?error=${encodeURIComponent(error)}&message=${encodeURIComponent(errorDescription || 'Unknown error')}`
      );
    }

    // Verify required params
    if (!code || !state) {
      return Response.redirect(
        `${baseUrl}/settings/integrations?error=missing_params&message=Invalid OAuth response`
      );
    }

    // Decode and verify state
    let stateData;
    try {
      stateData = JSON.parse(Buffer.from(state, 'base64url').toString());
    } catch (e) {
      return Response.redirect(
        `${baseUrl}/settings/integrations?error=invalid_state&message=Invalid state token`
      );
    }

    // Check state isn't too old (5 minute expiry)
    if (Date.now() - stateData.timestamp > 5 * 60 * 1000) {
      return Response.redirect(
        `${baseUrl}/settings/integrations?error=expired_state&message=Authorization expired, please try again`
      );
    }

    const userId = stateData.userId;
    if (!userId) {
      return Response.redirect(
        `${baseUrl}/settings/integrations?error=no_user&message=User session not found`
      );
    }

    // Exchange code for tokens
    const clientId = process.env.SAMSARA_CLIENT_ID;
    const clientSecret = process.env.SAMSARA_CLIENT_SECRET;
    const redirectUri = process.env.SAMSARA_REDIRECT_URI ||
      `${baseUrl}/api/integrations/eld/samsara/callback`;

    if (!clientId || !clientSecret) {
      return Response.redirect(
        `${baseUrl}/settings/integrations?error=config_error&message=Samsara integration not configured`
      );
    }

    const tokenResponse = await fetch('https://api.samsara.com/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: redirectUri
      })
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error("Samsara token exchange failed:", errorData);
      return Response.redirect(
        `${baseUrl}/settings/integrations?error=token_error&message=Failed to connect to Samsara`
      );
    }

    const tokens = await tokenResponse.json();
    const {
      access_token,
      refresh_token,
      expires_in,
      scope
    } = tokens;

    // Calculate token expiry
    const expiresAt = new Date(Date.now() + (expires_in * 1000));

    // Encrypt tokens before storage
    const encryptedAccessToken = encryptToken(access_token);
    const encryptedRefreshToken = encryptToken(refresh_token);

    // Fetch organization info from Samsara
    let orgInfo = { id: null, name: 'Unknown Organization' };
    try {
      const orgResponse = await fetch('https://api.samsara.com/fleet/organization', {
        headers: {
          'Authorization': `Bearer ${access_token}`
        }
      });
      if (orgResponse.ok) {
        const orgData = await orgResponse.json();
        orgInfo = {
          id: orgData.data?.id || orgData.id,
          name: orgData.data?.name || orgData.name || 'Samsara Organization'
        };
      }
    } catch (e) {
      console.error("Failed to fetch Samsara org info:", e);
    }

    // Store connection in database (upsert)
    await sql`
      INSERT INTO eld_connections (
        user_id,
        provider,
        provider_org_id,
        provider_org_name,
        access_token,
        refresh_token,
        token_expires_at,
        token_scope,
        status,
        connected_at
      ) VALUES (
        ${userId},
        'samsara',
        ${orgInfo.id},
        ${orgInfo.name},
        ${encryptedAccessToken},
        ${encryptedRefreshToken},
        ${expiresAt},
        ${scope},
        'active',
        NOW()
      )
      ON CONFLICT (user_id, provider) DO UPDATE SET
        provider_org_id = ${orgInfo.id},
        provider_org_name = ${orgInfo.name},
        access_token = ${encryptedAccessToken},
        refresh_token = ${encryptedRefreshToken},
        token_expires_at = ${expiresAt},
        token_scope = ${scope},
        status = 'active',
        sync_error = NULL,
        updated_at = NOW()
    `;

    // Get the connection ID for vehicle sync
    const connection = await sql`
      SELECT id FROM eld_connections
      WHERE user_id = ${userId} AND provider = 'samsara'
    `;

    // Fetch and store vehicles
    if (connection.length > 0) {
      const connectionId = connection[0].id;

      try {
        const vehiclesResponse = await fetch('https://api.samsara.com/fleet/vehicles', {
          headers: {
            'Authorization': `Bearer ${access_token}`
          }
        });

        if (vehiclesResponse.ok) {
          const vehiclesData = await vehiclesResponse.json();
          const vehicles = vehiclesData.data || [];

          for (const vehicle of vehicles) {
            await sql`
              INSERT INTO eld_vehicles (
                eld_connection_id,
                provider_vehicle_id,
                vin,
                name,
                make,
                model,
                year,
                license_plate,
                last_synced_at
              ) VALUES (
                ${connectionId}::uuid,
                ${vehicle.id},
                ${vehicle.vin || null},
                ${vehicle.name || 'Unknown'},
                ${vehicle.make || null},
                ${vehicle.model || null},
                ${vehicle.year || null},
                ${vehicle.licensePlate || null},
                NOW()
              )
              ON CONFLICT (eld_connection_id, provider_vehicle_id) DO UPDATE SET
                vin = ${vehicle.vin || null},
                name = ${vehicle.name || 'Unknown'},
                make = ${vehicle.make || null},
                model = ${vehicle.model || null},
                year = ${vehicle.year || null},
                license_plate = ${vehicle.licensePlate || null},
                last_synced_at = NOW(),
                updated_at = NOW()
            `;
          }

          console.log(`Synced ${vehicles.length} vehicles from Samsara for user ${userId}`);
        }
      } catch (e) {
        console.error("Failed to sync Samsara vehicles:", e);
        // Don't fail the whole connection for this
      }
    }

    // Log the connection event
    console.log(`User ${userId} connected Samsara: ${orgInfo.name}`);

    // Redirect to success page
    return Response.redirect(
      `${baseUrl}/settings/integrations?success=samsara&message=Successfully connected to Samsara`
    );

  } catch (error) {
    console.error("Samsara callback error:", error);
    const baseUrl = process.env.AUTH_URL || 'http://localhost:3000';
    return Response.redirect(
      `${baseUrl}/settings/integrations?error=callback_error&message=${encodeURIComponent(error.message)}`
    );
  }
}
