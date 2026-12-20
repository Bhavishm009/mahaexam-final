export const PERMISSIONS = {
  VIEW_EXAMS: "view:exams",
  ATTEMPT_EXAMS: "attempt:exams",
  VIEW_RESULTS: "view:results",
  VIEW_ANALYTICS: "view:analytics",
  VIEW_LEADERBOARD: "view:leaderboard",
  VIEW_JOBS: "view:jobs",
  VIEW_BLOGS: "view:blogs",
  MANAGE_OWN_PROFILE: "manage:own_profile",
  RECEIVE_NOTIFICATIONS: "receive:notifications",
  MANAGE_BATCHES: "manage:batches",
  MANAGE_STUDENTS: "manage:students",
  MANAGE_TEACHERS: "manage:teachers",
  MANAGE_INVITES: "manage:invites",
  MANAGE_COACHING_EXAMS: "manage:coaching_exams",
  MANAGE_QUESTIONS: "manage:questions",
  VIEW_COACHING_FINANCE: "view:coaching_finance",
  MANAGE_USERS: "manage:users",
  MANAGE_ORGANIZATIONS: "manage:organizations",
  MANAGE_GLOBAL_EXAMS: "manage:global_exams",
  MANAGE_JOBS: "manage:jobs",
  MANAGE_BLOGS: "manage:blogs",
  MANAGE_PUSH: "manage:push",
  MANAGE_SEO: "manage:seo",
  MANAGE_PAYMENTS: "manage:payments",
  MANAGE_APP_RELEASES: "manage:app_releases",
  VIEW_LOGS: "view:logs",
  VIEW_DB_HEALTH: "view:db_health",
};

const ROLE_PERMISSION_MAP = {
  STUDENT: [
    PERMISSIONS.VIEW_EXAMS,
    PERMISSIONS.ATTEMPT_EXAMS,
    PERMISSIONS.VIEW_RESULTS,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.VIEW_LEADERBOARD,
    PERMISSIONS.VIEW_JOBS,
    PERMISSIONS.VIEW_BLOGS,
    PERMISSIONS.MANAGE_OWN_PROFILE,
    PERMISSIONS.RECEIVE_NOTIFICATIONS,
  ],
  TEACHER: [
    PERMISSIONS.VIEW_EXAMS,
    PERMISSIONS.ATTEMPT_EXAMS,
    PERMISSIONS.VIEW_RESULTS,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.VIEW_JOBS,
    PERMISSIONS.VIEW_BLOGS,
    PERMISSIONS.MANAGE_OWN_PROFILE,
    PERMISSIONS.RECEIVE_NOTIFICATIONS,
    PERMISSIONS.MANAGE_BATCHES,
    PERMISSIONS.MANAGE_QUESTIONS,
    PERMISSIONS.MANAGE_COACHING_EXAMS,
  ],
  COACHING_ADMIN: [
    PERMISSIONS.VIEW_EXAMS,
    PERMISSIONS.ATTEMPT_EXAMS,
    PERMISSIONS.VIEW_RESULTS,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.VIEW_JOBS,
    PERMISSIONS.VIEW_BLOGS,
    PERMISSIONS.MANAGE_OWN_PROFILE,
    PERMISSIONS.RECEIVE_NOTIFICATIONS,
    PERMISSIONS.MANAGE_BATCHES,
    PERMISSIONS.MANAGE_STUDENTS,
    PERMISSIONS.MANAGE_TEACHERS,
    PERMISSIONS.MANAGE_INVITES,
    PERMISSIONS.MANAGE_COACHING_EXAMS,
    PERMISSIONS.MANAGE_QUESTIONS,
    PERMISSIONS.VIEW_COACHING_FINANCE,
  ],
  SUPER_ADMIN: Object.values(PERMISSIONS),
};

export function getPermissionsForRole(role) {
  return ROLE_PERMISSION_MAP[role] || ROLE_PERMISSION_MAP.STUDENT;
}

export function hasPermission(role, permission) {
  return getPermissionsForRole(role).includes(permission);
}

export function getRoleCapabilities(role) {
  const perms = getPermissionsForRole(role);
  return {
    role: role || "STUDENT",
    permissions: perms,
    canAttemptExams: perms.includes(PERMISSIONS.ATTEMPT_EXAMS),
    canManageUsers: perms.includes(PERMISSIONS.MANAGE_USERS),
    canManageExams:
      perms.includes(PERMISSIONS.MANAGE_GLOBAL_EXAMS) ||
      perms.includes(PERMISSIONS.MANAGE_COACHING_EXAMS),
    canBroadcastNotifications: perms.includes(PERMISSIONS.MANAGE_PUSH),
    canManageBatches: perms.includes(PERMISSIONS.MANAGE_BATCHES),
    canViewAdminConsole: role === "SUPER_ADMIN",
    canViewCoachingConsole: role === "COACHING_ADMIN" || role === "TEACHER",
  };
}
