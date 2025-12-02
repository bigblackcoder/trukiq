import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { Database } from './database.types';

// For use in Hono/React Router server context
export function createSupabaseServerClient(request: Request) {
  const cookies = parseCookies(request.headers.get('cookie') || '');
  const responseCookies: string[] = [];

  const supabase = createServerClient<Database>(
    process.env.VITE_SUPABASE_URL!,
    process.env.VITE_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookies[name];
        },
        set(name: string, value: string, options: CookieOptions) {
          responseCookies.push(serializeCookie(name, value, options));
        },
        remove(name: string, options: CookieOptions) {
          responseCookies.push(serializeCookie(name, '', { ...options, maxAge: 0 }));
        },
      },
    }
  );

  return { supabase, responseCookies };
}

// For API routes that need to set cookies
export function createSupabaseServerClientWithCookies(
  request: Request,
  responseHeaders: Headers
) {
  const cookies = parseCookies(request.headers.get('cookie') || '');

  const supabase = createServerClient<Database>(
    process.env.VITE_SUPABASE_URL!,
    process.env.VITE_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookies[name];
        },
        set(name: string, value: string, options: CookieOptions) {
          responseHeaders.append('Set-Cookie', serializeCookie(name, value, options));
        },
        remove(name: string, options: CookieOptions) {
          responseHeaders.append(
            'Set-Cookie',
            serializeCookie(name, '', { ...options, maxAge: 0 })
          );
        },
      },
    }
  );

  return supabase;
}

// Helper to get current user from request
export async function getUser(request: Request) {
  const { supabase } = createSupabaseServerClient(request);
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

// Helper to require authentication (throws if not authenticated)
export async function requireAuth(request: Request) {
  const user = await getUser(request);

  if (!user) {
    throw new Response('Unauthorized', { status: 401 });
  }

  return user;
}

// Cookie parsing helper
function parseCookies(cookieHeader: string): Record<string, string> {
  const cookies: Record<string, string> = {};

  cookieHeader.split(';').forEach((cookie) => {
    const [name, ...rest] = cookie.trim().split('=');
    if (name && rest.length > 0) {
      cookies[name] = decodeURIComponent(rest.join('='));
    }
  });

  return cookies;
}

// Cookie serialization helper
function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions
): string {
  let cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;

  if (options.maxAge !== undefined) {
    cookie += `; Max-Age=${options.maxAge}`;
  }
  if (options.domain) {
    cookie += `; Domain=${options.domain}`;
  }
  if (options.path) {
    cookie += `; Path=${options.path}`;
  }
  if (options.secure) {
    cookie += '; Secure';
  }
  if (options.httpOnly) {
    cookie += '; HttpOnly';
  }
  if (options.sameSite) {
    cookie += `; SameSite=${options.sameSite}`;
  }

  return cookie;
}
