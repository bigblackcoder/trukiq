/**
 * Supabase Auth helper for server-side authentication
 * This replaces the previous @auth/create integration
 */
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Get the current authenticated session from a request
 * Compatible with the previous auth() function signature
 */
export async function auth(request) {
  // If no request provided, try to get from global context (for React Router loaders)
  if (!request) {
    // Return null session when no request available
    return null;
  }

  try {
    const { supabase } = createSupabaseServerClient(request);
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    // Return session in format compatible with previous Auth.js
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.full_name || user.user_metadata?.name,
        image: user.user_metadata?.avatar_url,
      },
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
    };
  } catch (err) {
    console.error('Auth error:', err);
    return null;
  }
}

// Auth configuration for reference
export const authConfig = {
  pages: {
    signIn: '/account/signin',
    signOut: '/account/logout',
  },
};
