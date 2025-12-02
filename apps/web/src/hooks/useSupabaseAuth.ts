import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User, Session, AuthError } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  error: AuthError | null;
}

interface SignInOptions {
  email: string;
  password: string;
  callbackUrl?: string;
  redirect?: boolean;
}

interface SignUpOptions {
  email: string;
  password: string;
  name?: string;
  callbackUrl?: string;
  redirect?: boolean;
}

// Validate callback URL to prevent open redirect attacks
function isValidCallbackUrl(url: string | undefined | null): boolean {
  if (!url) return false;

  // Allow relative paths starting with /
  if (url.startsWith('/') && !url.startsWith('//')) {
    return true;
  }

  // For absolute URLs, verify same origin
  try {
    if (typeof window === 'undefined') return false;
    const parsed = new URL(url, window.location.origin);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

export function useSupabaseAuth() {
  const supabase = createClient();
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
    error: null,
  });

  const callbackUrl = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const rawCallbackUrl = new URLSearchParams(window.location.search).get('callbackUrl');
    if (rawCallbackUrl && isValidCallbackUrl(rawCallbackUrl)) {
      return rawCallbackUrl;
    }
    return null;
  }, []);

  // Initialize auth state
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          setAuthState({ user: null, session: null, loading: false, error });
          return;
        }

        setAuthState({
          user: session?.user ?? null,
          session: session ?? null,
          loading: false,
          error: null,
        });
      } catch (err) {
        setAuthState({
          user: null,
          session: null,
          loading: false,
          error: err as AuthError,
        });
      }
    };

    initializeAuth();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setAuthState({
          user: session?.user ?? null,
          session: session ?? null,
          loading: false,
          error: null,
        });
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase.auth]);

  const signInWithCredentials = useCallback(
    async (options: SignInOptions) => {
      setAuthState((prev) => ({ ...prev, loading: true, error: null }));

      const { data, error } = await supabase.auth.signInWithPassword({
        email: options.email,
        password: options.password,
      });

      if (error) {
        setAuthState((prev) => ({ ...prev, loading: false, error }));
        throw error;
      }

      setAuthState({
        user: data.user,
        session: data.session,
        loading: false,
        error: null,
      });

      // Handle redirect
      if (options.redirect !== false) {
        const redirectUrl = callbackUrl || options.callbackUrl || '/';
        if (typeof window !== 'undefined') {
          window.location.href = redirectUrl;
        }
      }

      return data;
    },
    [supabase.auth, callbackUrl]
  );

  const signUpWithCredentials = useCallback(
    async (options: SignUpOptions) => {
      setAuthState((prev) => ({ ...prev, loading: true, error: null }));

      const { data, error } = await supabase.auth.signUp({
        email: options.email,
        password: options.password,
        options: {
          data: {
            full_name: options.name,
            name: options.name,
          },
        },
      });

      if (error) {
        setAuthState((prev) => ({ ...prev, loading: false, error }));
        throw error;
      }

      setAuthState({
        user: data.user,
        session: data.session,
        loading: false,
        error: null,
      });

      // Handle redirect
      if (options.redirect !== false) {
        const redirectUrl = callbackUrl || options.callbackUrl || '/onboarding';
        if (typeof window !== 'undefined') {
          window.location.href = redirectUrl;
        }
      }

      return data;
    },
    [supabase.auth, callbackUrl]
  );

  const signInWithGoogle = useCallback(
    async (options?: { callbackUrl?: string }) => {
      const redirectTo = callbackUrl || options?.callbackUrl || '/';
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(redirectTo)}`,
        },
      });

      if (error) {
        throw error;
      }

      return data;
    },
    [supabase.auth, callbackUrl]
  );

  const signOut = useCallback(async () => {
    setAuthState((prev) => ({ ...prev, loading: true }));

    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthState((prev) => ({ ...prev, loading: false, error }));
      throw error;
    }

    setAuthState({
      user: null,
      session: null,
      loading: false,
      error: null,
    });

    // Redirect to home
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  }, [supabase.auth]);

  const resetPassword = useCallback(
    async (email: string) => {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/account/reset-password`,
      });

      if (error) {
        throw error;
      }

      return data;
    },
    [supabase.auth]
  );

  const updatePassword = useCallback(
    async (newPassword: string) => {
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        throw error;
      }

      return data;
    },
    [supabase.auth]
  );

  return {
    user: authState.user,
    session: authState.session,
    loading: authState.loading,
    error: authState.error,
    signInWithCredentials,
    signUpWithCredentials,
    signInWithGoogle,
    signOut,
    resetPassword,
    updatePassword,
    isAuthenticated: !!authState.user,
  };
}

export default useSupabaseAuth;
