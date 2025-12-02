// This is a compatibility wrapper that re-exports useSupabaseAuth
// Use useSupabaseAuth directly for new code
import useSupabaseAuth from '@/hooks/useSupabaseAuth';

function useAuth() {
  const {
    signInWithCredentials,
    signUpWithCredentials,
    signInWithGoogle,
    signOut,
    user,
    session,
    loading,
    isAuthenticated,
  } = useSupabaseAuth();

  // Stub implementations for social providers not yet configured
  const signInWithFacebook = async () => {
    console.warn('Facebook login not yet configured with Supabase');
    throw new Error('Facebook login not available');
  };

  const signInWithTwitter = async () => {
    console.warn('Twitter login not yet configured with Supabase');
    throw new Error('Twitter login not available');
  };

  return {
    signInWithCredentials,
    signUpWithCredentials,
    signInWithGoogle,
    signInWithFacebook,
    signInWithTwitter,
    signOut,
    user,
    session,
    loading,
    isAuthenticated,
  };
}

export default useAuth;