"use client";

import { useState, useEffect } from "react";
import { useSession } from "@auth/create/react";

/**
 * useUserRole Hook
 * 
 * Fetches and manages user role from profile API.
 * Provides role information and permission checks.
 */
export function useUserRole() {
  const { data: session } = useSession();
  const [role, setRole] = useState("owner_operator");
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProfile = async () => {
    if (!session?.user?.id) {
      setRole("owner_operator");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/user/profile");
      const data = await response.json();

      if (data.success) {
        setRole(data.data.role || "owner_operator");
        setProfile(data.data);
      } else {
        setRole("owner_operator"); // Default on error
      }
    } catch (error) {
      console.error("Failed to fetch user profile:", error);
      setRole("owner_operator"); // Default on error
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [session?.user?.id]);

  const updateRole = async (newRole) => {
    try {
      const response = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });

      const data = await response.json();
      if (data.success) {
        setRole(data.data.role);
        setProfile(data.data);
        return { success: true };
      }
      return { success: false, error: data.error };
    } catch (error) {
      console.error("Failed to update role:", error);
      return { success: false, error: error.message };
    }
  };

  return {
    role,
    profile,
    isLoading,
    updateRole,
    refreshProfile: fetchProfile,
  };
}

