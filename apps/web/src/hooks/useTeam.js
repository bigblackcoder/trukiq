/**
 * useTeam Hook
 * Manages team data, members, and invitations
 */

import { useState, useEffect, useCallback } from "react";

export function useTeam() {
  const [teams, setTeams] = useState({ owned: [], member_of: [] });
  const [invitations, setInvitations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch teams
  const fetchTeams = useCallback(async () => {
    try {
      const response = await fetch("/api/teams");
      const data = await response.json();
      if (data.success) {
        setTeams({ owned: data.owned || [], member_of: data.member_of || [] });
      }
    } catch (err) {
      console.error("Error fetching teams:", err);
      setError("Failed to load teams");
    }
  }, []);

  // Fetch invitations
  const fetchInvitations = useCallback(async () => {
    try {
      const response = await fetch("/api/teams/invitations");
      const data = await response.json();
      if (data.success) {
        setInvitations(data.invitations || []);
      }
    } catch (err) {
      console.error("Error fetching invitations:", err);
    }
  }, []);

  // Initial load
  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      await Promise.all([fetchTeams(), fetchInvitations()]);
      setIsLoading(false);
    };
    load();
  }, [fetchTeams, fetchInvitations]);

  // Create team
  const createTeam = async (name) => {
    try {
      const response = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (data.success) {
        await fetchTeams();
        return { success: true, team: data.team };
      }
      return { success: false, error: data.error };
    } catch (err) {
      return { success: false, error: "Failed to create team" };
    }
  };

  // Invite member
  const inviteMember = async (teamId, email, role = "member") => {
    try {
      const response = await fetch("/api/teams/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId, email, role }),
      });
      const data = await response.json();
      return data;
    } catch (err) {
      return { success: false, error: "Failed to send invitation" };
    }
  };

  // Remove member
  const removeMember = async (teamId, memberId) => {
    try {
      const response = await fetch(
        `/api/teams/members?teamId=${teamId}&memberId=${memberId}`,
        { method: "DELETE" }
      );
      const data = await response.json();
      return data;
    } catch (err) {
      return { success: false, error: "Failed to remove member" };
    }
  };

  // Get team members
  const getMembers = async (teamId) => {
    try {
      const response = await fetch(`/api/teams/members?teamId=${teamId}`);
      const data = await response.json();
      return data;
    } catch (err) {
      return { success: false, error: "Failed to load members" };
    }
  };

  // Accept invitation
  const acceptInvitation = async (invitationId) => {
    try {
      const response = await fetch("/api/teams/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId, action: "accept" }),
      });
      const data = await response.json();
      if (data.success) {
        await Promise.all([fetchTeams(), fetchInvitations()]);
      }
      return data;
    } catch (err) {
      return { success: false, error: "Failed to accept invitation" };
    }
  };

  // Decline invitation
  const declineInvitation = async (invitationId) => {
    try {
      const response = await fetch("/api/teams/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId, action: "decline" }),
      });
      const data = await response.json();
      if (data.success) {
        await fetchInvitations();
      }
      return data;
    } catch (err) {
      return { success: false, error: "Failed to decline invitation" };
    }
  };

  return {
    teams,
    invitations,
    isLoading,
    error,
    createTeam,
    inviteMember,
    removeMember,
    getMembers,
    acceptInvitation,
    declineInvitation,
    refetch: () => Promise.all([fetchTeams(), fetchInvitations()]),
  };
}

export default useTeam;
