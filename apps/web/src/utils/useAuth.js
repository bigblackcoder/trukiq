import { useCallback, useMemo } from 'react';
import { signIn, signOut } from "@auth/create/react";

// Validate callback URL to prevent open redirect attacks
// Only allow relative paths or same-origin URLs
function isValidCallbackUrl(url) {
  if (!url) return false;

  // Allow relative paths starting with /
  if (url.startsWith('/') && !url.startsWith('//')) {
    return true;
  }

  // For absolute URLs, verify same origin
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

function useAuth() {
  const callbackUrl = useMemo(() => {
    if (typeof window === 'undefined') return null;

    const rawCallbackUrl = new URLSearchParams(window.location.search).get('callbackUrl');

    // Validate the callback URL to prevent open redirects
    if (rawCallbackUrl && isValidCallbackUrl(rawCallbackUrl)) {
      return rawCallbackUrl;
    }

    return null;
  }, []);

  const signInWithCredentials = useCallback((options) => {
    return signIn("credentials-signin", {
      ...options,
      callbackUrl: callbackUrl ?? options.callbackUrl
    });
  }, [callbackUrl])

  const signUpWithCredentials = useCallback((options) => {
    return signIn("credentials-signup", {
      ...options,
      callbackUrl: callbackUrl ?? options.callbackUrl
    });
  }, [callbackUrl])

  const signInWithGoogle = useCallback((options) => {
    return signIn("google", {
      ...options,
      callbackUrl: callbackUrl ?? options.callbackUrl
    });
  }, [callbackUrl]);
  const signInWithFacebook = useCallback((options) => {
    return signIn("facebook", options);
  }, []);
  const signInWithTwitter = useCallback((options) => {
    return signIn("twitter", options);
  }, []);

  return {
    signInWithCredentials,
    signUpWithCredentials,
    signInWithGoogle,
    signInWithFacebook,
    signInWithTwitter,
    signOut,
  }
}

export default useAuth;