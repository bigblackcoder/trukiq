import { useState, useEffect } from "react";
import {
  Users,
  UserPlus,
  Crown,
  Shield,
  Mail,
  Check,
  X,
  Trash2,
  Building2,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useTeam } from "@/hooks/useTeam";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";

export function TeamManagementCard() {
  const {
    teams,
    invitations,
    isLoading,
    createTeam,
    inviteMember,
    removeMember,
    getMembers,
    acceptInvitation,
    declineInvitation,
  } = useTeam();

  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [expandedTeam, setExpandedTeam] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState({
    open: false,
    memberId: null,
    memberName: null,
  });

  // Load team members when a team is selected
  useEffect(() => {
    if (selectedTeam) {
      loadMembers(selectedTeam.id);
    }
  }, [selectedTeam]);

  const loadMembers = async (teamId) => {
    const result = await getMembers(teamId);
    if (result.success) {
      setTeamMembers(result.members || []);
      setIsAdmin(result.is_admin);
    }
  };

  const handleCreateTeam = async () => {
    if (!newTeamName.trim()) return;
    setIsSubmitting(true);
    const result = await createTeam(newTeamName.trim());
    setIsSubmitting(false);
    if (result.success) {
      setShowCreateTeam(false);
      setNewTeamName("");
      toast.success("Team created!", {
        description: `${newTeamName.trim()} is ready. Start inviting members!`,
      });
    } else {
      toast.error("Failed to create team", {
        description: result.error || "Please try again.",
      });
    }
  };

  const handleInviteMember = async () => {
    if (!inviteEmail.trim() || !selectedTeam) return;
    setIsSubmitting(true);
    const result = await inviteMember(selectedTeam.id, inviteEmail.trim(), inviteRole);
    setIsSubmitting(false);
    if (result.success) {
      setShowInviteForm(false);
      setInviteEmail("");
      setInviteRole("member");
      toast.success("Invitation sent!", {
        description: `${inviteEmail.trim()} will receive an email invitation.`,
      });
      loadMembers(selectedTeam.id);
    } else {
      toast.error("Failed to send invitation", {
        description: result.error || "Please try again.",
      });
    }
  };

  const handleRemoveMember = (memberId, memberName) => {
    setConfirmRemove({
      open: true,
      memberId,
      memberName: memberName || "this member",
    });
  };

  const confirmRemoveMember = async () => {
    const { memberId } = confirmRemove;
    if (!selectedTeam || !memberId) return;

    const result = await removeMember(selectedTeam.id, memberId);
    if (result.success) {
      toast.success("Team member removed", {
        description: `${confirmRemove.memberName} has been removed from the team.`,
      });
      loadMembers(selectedTeam.id);
    } else {
      toast.error("Failed to remove member", {
        description: result.error || "Please try again.",
      });
    }
    setConfirmRemove({ open: false, memberId: null, memberName: null });
  };

  const handleAcceptInvitation = async (invitationId) => {
    const result = await acceptInvitation(invitationId);
    if (result.success) {
      toast.success("Invitation accepted!", {
        description: "You've been added to the team.",
      });
    } else {
      toast.error("Failed to accept invitation", {
        description: result.error || "Please try again.",
      });
    }
  };

  const handleDeclineInvitation = async (invitationId) => {
    const result = await declineInvitation(invitationId);
    if (result.success) {
      toast.success("Invitation declined", {
        description: "The invitation has been removed.",
      });
    } else {
      toast.error("Failed to decline invitation", {
        description: result.error || "Please try again.",
      });
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case "admin":
        return <Crown size={14} className="text-yellow-500" />;
      case "manager":
        return <Shield size={14} className="text-blue-500" />;
      default:
        return <Users size={14} className="text-gray-400" />;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "active":
        return (
          <span className="px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-700">
            Active
          </span>
        );
      case "pending":
        return (
          <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-100 text-yellow-700">
            Pending
          </span>
        );
      default:
        return null;
    }
  };

  // Clear message after 5 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="h-10 bg-gray-200 rounded"></div>
          <div className="h-10 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const allTeams = [...teams.owned, ...teams.member_of];
  const hasTeams = allTeams.length > 0;

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Building2 size={20} className="text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Team Management</h3>
        </div>
        {!showCreateTeam && (
          <button
            onClick={() => setShowCreateTeam(true)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <UserPlus size={16} />
            Create Team
          </button>
        )}
      </div>

      {/* Status Message */}
      {message && (
        <div
          className={`mb-4 p-3 rounded-lg text-sm ${
            message.type === "success"
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="text-sm font-medium text-blue-800 mb-3 flex items-center gap-2">
            <Mail size={16} />
            Pending Invitations ({invitations.length})
          </h4>
          <div className="space-y-2">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between bg-white p-3 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-900">{inv.team_name}</p>
                  <p className="text-xs text-gray-500">
                    Invited by {inv.invited_by_name || inv.invited_by_email} • Role: {inv.role}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAcceptInvitation(inv.id)}
                    className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200"
                    title="Accept"
                  >
                    <Check size={16} />
                  </button>
                  <button
                    onClick={() => handleDeclineInvitation(inv.id)}
                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                    title="Decline"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Team Form */}
      {showCreateTeam && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Create New Team</h4>
          <div className="flex gap-2">
            <input
              type="text"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="Team name (e.g., ABC Trucking)"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              onKeyPress={(e) => e.key === "Enter" && handleCreateTeam()}
            />
            <button
              onClick={handleCreateTeam}
              disabled={isSubmitting || !newTeamName.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Creating..." : "Create"}
            </button>
            <button
              onClick={() => {
                setShowCreateTeam(false);
                setNewTeamName("");
              }}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Teams List */}
      {hasTeams ? (
        <div className="space-y-3">
          {allTeams.map((team) => {
            const isOwned = teams.owned.some((t) => t.id === team.id);
            const isExpanded = expandedTeam === team.id;

            return (
              <div
                key={team.id}
                className="border border-gray-200 rounded-lg overflow-hidden"
              >
                {/* Team Header */}
                <div
                  className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100"
                  onClick={() => {
                    setExpandedTeam(isExpanded ? null : team.id);
                    if (!isExpanded) {
                      setSelectedTeam(team);
                    }
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Building2 size={18} className="text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{team.name}</h4>
                      <p className="text-xs text-gray-500">
                        {isOwned ? "Owner" : `Role: ${team.role}`} •{" "}
                        {team.member_count || 0} members
                        {team.pending_count > 0 && ` • ${team.pending_count} pending`}
                      </p>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp size={20} className="text-gray-400" />
                  ) : (
                    <ChevronDown size={20} className="text-gray-400" />
                  )}
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="p-4 border-t border-gray-200">
                    {/* Invite Form (Admin only) */}
                    {isAdmin && (
                      <div className="mb-4">
                        {showInviteForm ? (
                          <div className="p-3 bg-blue-50 rounded-lg">
                            <div className="flex flex-col gap-2">
                              <input
                                type="email"
                                value={inviteEmail}
                                onChange={(e) => setInviteEmail(e.target.value)}
                                placeholder="Email address"
                                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              />
                              <div className="flex gap-2">
                                <select
                                  value={inviteRole}
                                  onChange={(e) => setInviteRole(e.target.value)}
                                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                                >
                                  <option value="member">Member</option>
                                  <option value="manager">Manager</option>
                                  <option value="admin">Admin</option>
                                </select>
                                <button
                                  onClick={handleInviteMember}
                                  disabled={isSubmitting || !inviteEmail.trim()}
                                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                                >
                                  {isSubmitting ? "..." : "Invite"}
                                </button>
                                <button
                                  onClick={() => {
                                    setShowInviteForm(false);
                                    setInviteEmail("");
                                  }}
                                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => setShowInviteForm(true)}
                            className="flex items-center gap-2 px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 w-full justify-center"
                          >
                            <UserPlus size={16} />
                            Invite Team Member
                          </button>
                        )}
                      </div>
                    )}

                    {/* Members List */}
                    <div className="space-y-2">
                      <h5 className="text-sm font-medium text-gray-700 mb-2">
                        Team Members
                      </h5>
                      {teamMembers.length === 0 ? (
                        <p className="text-sm text-gray-500 text-center py-4">
                          No members yet. Invite your team!
                        </p>
                      ) : (
                        teamMembers.map((member) => (
                          <div
                            key={member.id}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                                {member.name ? (
                                  member.name.charAt(0).toUpperCase()
                                ) : (
                                  <Mail size={14} className="text-gray-400" />
                                )}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-gray-900 text-sm">
                                    {member.name || member.email}
                                  </span>
                                  {getRoleIcon(member.role)}
                                </div>
                                {member.name && (
                                  <p className="text-xs text-gray-500">{member.email}</p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {getStatusBadge(member.status)}
                              {isAdmin &&
                                member.user_id !== team.owner_id &&
                                member.status === "active" && (
                                  <button
                                    onClick={() => handleRemoveMember(member.id, member.name || member.email)}
                                    className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                                    title="Remove member"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8">
          <Users size={48} className="mx-auto text-gray-300 mb-3" />
          <h4 className="font-medium text-gray-900 mb-1">No Teams Yet</h4>
          <p className="text-sm text-gray-500 mb-4">
            Create a team to invite fleet managers and dispatchers
          </p>
          <button
            onClick={() => setShowCreateTeam(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <UserPlus size={16} />
            Create Your First Team
          </button>
        </div>
      )}

      {/* Plan Info */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-500">
          <span className="font-medium">Fleet Plan:</span> Up to 25 team members •
          Multi-user access • Role-based permissions
        </p>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmRemove.open}
        onOpenChange={(open) => setConfirmRemove({ ...confirmRemove, open })}
        title="Remove team member?"
        description={`Are you sure you want to remove ${confirmRemove.memberName} from this team? They will lose access to team data and features.`}
        confirmLabel="Remove Member"
        cancelLabel="Cancel"
        onConfirm={confirmRemoveMember}
        destructive={true}
      />
    </div>
  );
}

export default TeamManagementCard;
