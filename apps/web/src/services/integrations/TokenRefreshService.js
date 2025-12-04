/**
 * OAuth Token Refresh Service
 * Story 7.12: OAuth Token Refresh Service
 *
 * Proactively refreshes OAuth tokens before they expire:
 * - Runs as scheduled job every 30 minutes
 * - Refreshes tokens within 1 hour of expiration
 * - Marks connections as 'error' if refresh fails
 * - Notifies users when reconnection is needed
 */

import sql from "@/app/api/utils/sql";
import { decryptToken, encryptToken } from './crypto-utils.server';

class TokenRefreshService {
  constructor() {
    this.refreshThresholdMs = 60 * 60 * 1000; // 1 hour before expiration
  }

  /**
   * Refresh all tokens that are close to expiration
   */
  async refreshAllExpiringTokens() {
    const results = {
      processed: 0,
      refreshed: 0,
      failed: 0,
      errors: []
    };

    // Find ELD connections with tokens expiring within threshold
    const expiringConnections = await sql`
      SELECT
        id,
        user_id,
        provider,
        access_token,
        refresh_token,
        token_expires_at,
        organization_name
      FROM eld_connections
      WHERE status = 'active'
      AND token_expires_at IS NOT NULL
      AND token_expires_at < NOW() + INTERVAL '1 hour'
    `;

    console.log(`[TokenRefresh] Found ${expiringConnections.length} connections needing refresh`);

    for (const connection of expiringConnections) {
      results.processed++;

      try {
        const refreshResult = await this.refreshConnectionToken(connection);

        if (refreshResult.success) {
          results.refreshed++;
          console.log(`[TokenRefresh] Successfully refreshed ${connection.provider} for user ${connection.user_id}`);
        } else {
          results.failed++;
          results.errors.push({
            connectionId: connection.id,
            provider: connection.provider,
            error: refreshResult.error
          });

          // Mark connection as error
          await this.markConnectionError(connection, refreshResult.error);
        }
      } catch (error) {
        results.failed++;
        results.errors.push({
          connectionId: connection.id,
          provider: connection.provider,
          error: error.message
        });

        await this.markConnectionError(connection, error.message);
      }
    }

    // Log sync result
    if (expiringConnections.length > 0) {
      await sql`
        INSERT INTO integration_sync_logs (
          connection_type,
          connection_id,
          sync_type,
          started_at,
          completed_at,
          records_synced,
          status,
          error_message
        ) VALUES (
          'token_refresh',
          ${expiringConnections[0]?.id || null},
          'batch_refresh',
          NOW(),
          NOW(),
          ${results.refreshed},
          ${results.failed > 0 ? 'partial' : 'success'},
          ${results.errors.length > 0 ? JSON.stringify(results.errors) : null}
        )
      `;
    }

    return results;
  }

  /**
   * Refresh token for a specific connection
   */
  async refreshConnectionToken(connection) {
    const { provider, refresh_token, id } = connection;

    if (!refresh_token) {
      return { success: false, error: 'No refresh token available' };
    }

    const refreshTokenDecrypted = decryptToken(refresh_token);
    if (!refreshTokenDecrypted) {
      return { success: false, error: 'Failed to decrypt refresh token' };
    }

    try {
      let tokens;

      switch (provider) {
        case 'samsara':
          tokens = await this.refreshSamsaraToken(refreshTokenDecrypted);
          break;
        case 'motive':
          tokens = await this.refreshMotiveToken(refreshTokenDecrypted);
          break;
        default:
          return { success: false, error: `Unknown provider: ${provider}` };
      }

      if (!tokens || !tokens.access_token) {
        return { success: false, error: 'No access token in refresh response' };
      }

      // Update connection with new tokens
      const expiresAt = tokens.expires_in
        ? new Date(Date.now() + (tokens.expires_in * 1000))
        : new Date(Date.now() + (3600 * 1000)); // Default 1 hour

      await sql`
        UPDATE eld_connections
        SET
          access_token = ${encryptToken(tokens.access_token)},
          refresh_token = ${tokens.refresh_token ? encryptToken(tokens.refresh_token) : connection.refresh_token},
          token_expires_at = ${expiresAt},
          sync_status = 'active',
          sync_error = NULL,
          updated_at = NOW()
        WHERE id = ${id}
      `;

      return { success: true, expiresAt };
    } catch (error) {
      console.error(`[TokenRefresh] Failed to refresh ${provider} token:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Refresh Samsara OAuth token
   */
  async refreshSamsaraToken(refreshToken) {
    const clientId = process.env.SAMSARA_CLIENT_ID;
    const clientSecret = process.env.SAMSARA_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error('Samsara OAuth credentials not configured');
    }

    const response = await fetch('https://api.samsara.com/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Samsara token refresh failed: ${errorText}`);
    }

    return response.json();
  }

  /**
   * Refresh Motive OAuth token
   */
  async refreshMotiveToken(refreshToken) {
    const clientId = process.env.MOTIVE_CLIENT_ID;
    const clientSecret = process.env.MOTIVE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error('Motive OAuth credentials not configured');
    }

    const response = await fetch('https://api.gomotive.com/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Motive token refresh failed: ${errorText}`);
    }

    return response.json();
  }

  /**
   * Mark a connection as having an error and notify user
   */
  async markConnectionError(connection, errorMessage) {
    // Update connection status
    await sql`
      UPDATE eld_connections
      SET
        sync_status = 'error',
        sync_error = ${errorMessage},
        updated_at = NOW()
      WHERE id = ${connection.id}
    `;

    // Notify user that reconnection is needed
    await this.notifyUserReconnectionNeeded(connection, errorMessage);
  }

  /**
   * Send notification to user that ELD needs to be reconnected
   */
  async notifyUserReconnectionNeeded(connection, errorReason) {
    try {
      // Get user's push token
      const user = await sql`
        SELECT expo_push_token, email, notification_prefs
        FROM users
        WHERE auth_user_id = ${connection.user_id}
      `;

      if (user.length === 0) {
        console.log(`[TokenRefresh] User not found for connection ${connection.id}`);
        return;
      }

      const userData = user[0];
      const prefs = userData.notification_prefs || { enabled: true };

      if (!prefs.enabled) {
        console.log(`[TokenRefresh] Notifications disabled for user ${connection.user_id}`);
        return;
      }

      // Send push notification if token available
      if (userData.expo_push_token) {
        await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: userData.expo_push_token,
            title: `${this.getProviderName(connection.provider)} Connection Issue`,
            body: 'Your ELD connection needs to be reconnected. Tap to fix.',
            data: {
              type: 'eld_reconnect_needed',
              connectionId: connection.id,
              provider: connection.provider
            },
            sound: 'default',
            priority: 'high'
          })
        });

        console.log(`[TokenRefresh] Sent reconnection notification to user ${connection.user_id}`);
      }

      // TODO: Also send email notification for important connection issues
    } catch (error) {
      console.error(`[TokenRefresh] Failed to notify user:`, error);
    }
  }

  /**
   * Get friendly provider name
   */
  getProviderName(provider) {
    const names = {
      samsara: 'Samsara',
      motive: 'Motive',
      wex: 'WEX',
      comdata: 'Comdata'
    };
    return names[provider] || provider;
  }

  /**
   * Force refresh a specific connection (for manual trigger)
   */
  async forceRefreshConnection(connectionId, userId = null) {
    const connection = await sql`
      SELECT
        id,
        user_id,
        provider,
        access_token,
        refresh_token,
        token_expires_at,
        organization_name
      FROM eld_connections
      WHERE id = ${connectionId}
      ${userId ? sql`AND user_id = ${userId}` : sql``}
    `;

    if (connection.length === 0) {
      throw new Error('Connection not found');
    }

    const result = await this.refreshConnectionToken(connection[0]);

    if (!result.success) {
      throw new Error(result.error || 'Token refresh failed');
    }

    return result;
  }

  /**
   * Check token health for a connection
   */
  async checkTokenHealth(connectionId) {
    const connection = await sql`
      SELECT
        id,
        provider,
        token_expires_at,
        sync_status,
        sync_error,
        last_sync_at
      FROM eld_connections
      WHERE id = ${connectionId}
    `;

    if (connection.length === 0) {
      return { healthy: false, error: 'Connection not found' };
    }

    const conn = connection[0];
    const now = new Date();
    const expiresAt = new Date(conn.token_expires_at);
    const timeUntilExpiry = expiresAt - now;

    return {
      healthy: conn.sync_status === 'active' && timeUntilExpiry > 0,
      status: conn.sync_status,
      expiresAt: conn.token_expires_at,
      timeUntilExpiryMs: timeUntilExpiry,
      needsRefresh: timeUntilExpiry < this.refreshThresholdMs,
      lastSyncAt: conn.last_sync_at,
      error: conn.sync_error
    };
  }
}

export { TokenRefreshService };
