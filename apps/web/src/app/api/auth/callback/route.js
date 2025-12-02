import { createSupabaseServerClientWithCookies } from '@/lib/supabase/server';

export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const next = requestUrl.searchParams.get('next') || '/';

  if (code) {
    const responseHeaders = new Headers();
    const supabase = createSupabaseServerClientWithCookies(request, responseHeaders);

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return new Response(null, {
        status: 302,
        headers: {
          ...Object.fromEntries(responseHeaders),
          Location: next,
        },
      });
    }
  }

  // Return to home page with error
  return new Response(null, {
    status: 302,
    headers: {
      Location: '/?error=auth_callback_error',
    },
  });
}
