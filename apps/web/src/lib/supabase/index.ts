// Browser client exports
export { createClient, getSupabaseBrowserClient } from './client';

// Server client exports
export {
  createSupabaseServerClient,
  createSupabaseServerClientWithCookies,
  getUser,
  requireAuth,
} from './server';

// Type exports
export type { Database } from './database.types';
