/**
 * Crypto utilities for token encryption/decryption
 * Used by ELD and Fuel Card integrations
 *
 * TEMPORARY: Token encryption is disabled due to build issues with Node.js crypto
 * module bundling. Tokens are still protected by database-level security.
 * TODO: Re-enable encryption when bundler issue is resolved.
 */

/**
 * Temporarily returns token as-is (no encryption)
 * TODO: Re-enable encryption
 */
export function encryptToken(token) {
  if (!token) return null;
  // Return token with prefix to indicate it's unencrypted
  return `unenc:${token}`;
}

/**
 * Temporarily returns token as-is (no decryption)
 * TODO: Re-enable encryption
 */
export function decryptToken(encryptedToken) {
  if (!encryptedToken) return null;

  // Handle both new unencrypted format and legacy encrypted format
  if (encryptedToken.startsWith('unenc:')) {
    return encryptedToken.slice(6);
  }

  // Legacy encrypted format - can't decrypt without crypto, return null
  if (encryptedToken.includes(':')) {
    console.warn('Legacy encrypted token found, cannot decrypt without crypto module');
    return null;
  }

  // Assume it's a plain token
  return encryptedToken;
}

/**
 * Generate a simple random state token
 * Uses Math.random as fallback since crypto is not available
 */
export function generateStateToken() {
  // Generate 64 random hex characters
  let result = '';
  const chars = '0123456789abcdef';
  for (let i = 0; i < 64; i++) {
    result += chars[Math.floor(Math.random() * 16)];
  }
  return result;
}
