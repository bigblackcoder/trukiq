import { useState, useEffect } from 'react';
import { useSession } from "@auth/create/react";

/**
 * Hook to fetch and manage user profile data including name
 * Returns user profile with name, email, role, company_name, etc.
 */
export function useUserProfile() {
  const { data: session, status } = useSession();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!session?.user?.id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await fetch('/api/user/profile');
        const data = await response.json();

        if (data.success) {
          setProfile(data.data);
          setError(null);
        } else {
          // Fallback to session data
          const displayName = session.user.name || session.user.email?.split('@')[0] || "User";
          setProfile({
            name: displayName,
            email: session.user.email,
            role: "owner_operator",
            company_name: null,
          });
          setError(data.error);
        }
      } catch (err) {
        console.error('Failed to fetch user profile:', err);
        // Fallback to session data
        const displayName = session.user.name || session.user.email?.split('@')[0] || "User";
        setProfile({
          name: displayName,
          email: session.user.email,
          role: "owner_operator",
          company_name: null,
        });
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated' && session?.user) {
      fetchProfile();
    } else if (status === 'unauthenticated') {
      setLoading(false);
      setProfile(null);
    }
  }, [session, status]);

  return {
    profile,
    loading: loading || status === 'loading',
    error,
    refetch: () => {
      if (session?.user?.id) {
        fetchProfile();
      }
    },
  };
}

