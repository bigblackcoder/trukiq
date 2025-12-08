/**
 * Permission Utilities
 * 
 * Role-based access control (RBAC) functions for checking user permissions.
 * 
 * User Roles:
 * - owner_operator: Single truck owner, full access to their truck
 * - company_driver: Driver for a company, limited access
 * - fleet_owner: Owns multiple trucks, fleet management access
 * - dispatcher: Manages loads and routes for fleet
 */

/**
 * Check if user can manage fleet
 */
export function canManageFleet(role) {
  return ["fleet_owner", "owner_operator"].includes(role);
}

/**
 * Check if user can dispatch loads
 */
export function canDispatch(role) {
  return ["dispatcher", "fleet_owner"].includes(role);
}

/**
 * Check if user can view fleet analytics
 */
export function canViewFleetAnalytics(role) {
  return ["fleet_owner", "dispatcher"].includes(role);
}

/**
 * Check if user can manage team members
 */
export function canManageTeam(role) {
  return ["fleet_owner"].includes(role);
}

/**
 * Check if user can add/edit trucks
 */
export function canManageTrucks(role) {
  return ["fleet_owner", "owner_operator"].includes(role);
}

/**
 * Check if user can view insights
 */
export function canViewInsights(role) {
  return ["fleet_owner", "owner_operator", "dispatcher"].includes(role);
}

/**
 * Check if user can analyze loads
 */
export function canAnalyzeLoads(role) {
  return ["fleet_owner", "owner_operator", "dispatcher"].includes(role);
}

/**
 * Check if user can view trip history
 */
export function canViewTrips(role) {
  return ["fleet_owner", "owner_operator", "company_driver"].includes(role);
}

/**
 * Check if user can access AI features
 */
export function canAccessAI(role) {
  return ["fleet_owner", "owner_operator", "dispatcher"].includes(role);
}

/**
 * Get role display name
 */
export function getRoleDisplayName(role) {
  const roleNames = {
    owner_operator: "Owner Operator",
    company_driver: "Company Driver",
    fleet_owner: "Fleet Owner",
    dispatcher: "Dispatcher",
  };
  return roleNames[role] || role;
}

/**
 * Get role description
 */
export function getRoleDescription(role) {
  const descriptions = {
    owner_operator: "Single truck owner with full control",
    company_driver: "Driver for a company with limited access",
    fleet_owner: "Owns multiple trucks and manages fleet",
    dispatcher: "Manages loads and routes for fleet",
  };
  return descriptions[role] || "";
}

/**
 * Get features available for role
 */
export function getRoleFeatures(role) {
  const features = {
    owner_operator: [
      "View Dashboard",
      "Manage Fleet",
      "Load Analysis",
      "Trip Planning",
      "View Insights",
      "AI Recommendations",
    ],
    company_driver: [
      "View Dashboard",
      "View Trips",
      "View Insights",
    ],
    fleet_owner: [
      "View Dashboard",
      "Manage Fleet",
      "Load Analysis",
      "Trip Planning",
      "View Insights",
      "AI Recommendations",
      "Team Management",
      "Fleet Analytics",
      "Dispatch Management",
    ],
    dispatcher: [
      "View Dashboard",
      "Load Analysis",
      "Trip Planning",
      "View Insights",
      "AI Recommendations",
      "Dispatch Management",
      "Fleet Analytics",
    ],
  };
  return features[role] || [];
}

