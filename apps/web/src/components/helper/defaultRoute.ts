const DASHBOARD_ROLES = [
  "ADMIN",
  "BOD_ADMIN",
  "OPERATIONS",
];

interface DefaultRouteUser {
  roles: string[];
  permissions: string[];
}

export const getDefaultRoute = (
  user: DefaultRouteUser | null
): string => {

  if (!user) {
    return "/unauthorized";
  }

  // ===================================================
  // ADMINISTRATIVE DASHBOARD
  // ===================================================

  const hasDashboardRole = user.roles.some(
    (role) => DASHBOARD_ROLES.includes(role)
  );

  if (
    hasDashboardRole &&
    user.permissions.includes("ADMIN_MANAGE")
  ) {
    return "/BodDashboard";
  }

  // ===================================================
  // AGENT PROFILE
  // ===================================================

  if (
    user.permissions.includes("PROFILE_ACCESS")
  ) {
    return "/Profile";
  }

  // ===================================================
  // SSP OPERATIONS
  // ===================================================

  if (
    user.permissions.includes("DASHBOARD_ACCESS")
  ) {
    return "/";
  }

  // ===================================================
  // UNAUTHORIZED
  // ===================================================

  return "/unauthorized";
};