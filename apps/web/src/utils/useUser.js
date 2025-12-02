import * as React from 'react';
import { createClient } from '@/lib/supabase/client';

const useUser = () => {
  const supabase = createClient();
  const [user, setUser] = React.useState(null);
  const [profile, setProfile] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  const fetchProfile = React.useCallback(async (userId) => {
    if (!userId) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }

    return data;
  }, [supabase]);

  const refetchUser = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data: { user: authUser }, error } = await supabase.auth.getUser();

      if (error || !authUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser(authUser);
      const profileData = await fetchProfile(authUser.id);
      setProfile(profileData);
    } catch (err) {
      console.error('Error fetching user:', err);
      setUser(null);
      setProfile(null);
    }
    setLoading(false);
  }, [supabase.auth, fetchProfile]);

  React.useEffect(() => {
    refetchUser();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setUser(session.user);
          const profileData = await fetchProfile(session.user.id);
          setProfile(profileData);
        } else {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase.auth, refetchUser, fetchProfile]);

  // Return a combined user object for backward compatibility
  const combinedUser = React.useMemo(() => {
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      name: profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name,
      image: profile?.avatar_url || user.user_metadata?.avatar_url,
      ...profile,
    };
  }, [user, profile]);

  return {
    user: combinedUser,
    data: combinedUser,
    loading,
    refetch: refetchUser,
    profile,
    authUser: user,
  };
};

export { useUser };

export default useUser;