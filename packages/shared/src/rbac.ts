export type UserRole = "SUPER_ADMIN" | "COACHING_ADMIN" | "TEACHER" | "STUDENT";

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
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const PERMISSION_DESCRIPTIONS: Record<string, { en: string; mr: string }> = {
  [PERMISSIONS.VIEW_EXAMS]: { en: "Browse Live Exams", mr: "लाइव्ह परीक्षा पाहणे" },
  [PERMISSIONS.ATTEMPT_EXAMS]: { en: "Attempt CBT Mock Tests", mr: "ऑनलाइन परीक्षा सोडवणे" },
  [PERMISSIONS.VIEW_RESULTS]: { en: "View Results & Answer Keys", mr: "निकाल व उत्तरतालिका पाहणे" },
  [PERMISSIONS.VIEW_ANALYTICS]: {
    en: "Subject Accuracy Analytics",
    mr: "प्रगती व विषयवार विश्लेषण",
  },
  [PERMISSIONS.VIEW_LEADERBOARD]: { en: "Rankings & Leaderboard", mr: "गुणवत्ता यादी व रँक" },
  [PERMISSIONS.VIEW_JOBS]: { en: "Govt Recruitment Alerts", mr: "सरकारी भरती जाहिराती" },
  [PERMISSIONS.VIEW_BLOGS]: { en: "Preparation Blogs & Guides", mr: "अभ्यास लेख व मार्गदर्शन" },
  [PERMISSIONS.MANAGE_OWN_PROFILE]: {
    en: "Edit Profile & Preferences",
    mr: "प्रोफाइल व प्राधान्ये बदलणे",
  },
  [PERMISSIONS.RECEIVE_NOTIFICATIONS]: { en: "Push & Exam Alerts", mr: "पुश नोटिफिकेशन्स मिळवणे" },
  [PERMISSIONS.MANAGE_BATCHES]: { en: "Manage Coaching Batches", mr: "बॅच व्यवस्थापन" },
  [PERMISSIONS.MANAGE_QUESTIONS]: { en: "Author Question Bank", mr: "प्रश्नसंच निर्मिती" },
  [PERMISSIONS.MANAGE_USERS]: { en: "Manage User Roles & Access", mr: "वापरकर्ता भूमिका नियंत्रण" },
  [PERMISSIONS.MANAGE_PUSH]: { en: "Broadcast Global Alerts", mr: "जागतिक सूचना प्रसारण" },
  [PERMISSIONS.MANAGE_APP_RELEASES]: {
    en: "Publish Mobile App Updates",
    mr: "अ‍ॅप ऑटो-अपडेट प्रकाशन",
  },
  [PERMISSIONS.VIEW_LOGS]: { en: "View Platform System Logs", mr: "सिस्टम लॉग्स तपासणे" },
};

export const ROLE_PERMISSION_MAP: Record<UserRole, string[]> = {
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

export function getPermissionsForRole(role?: string | null): string[] {
  if (!role) return ROLE_PERMISSION_MAP.STUDENT;
  return ROLE_PERMISSION_MAP[role as UserRole] ?? ROLE_PERMISSION_MAP.STUDENT;
}

export function hasPermission(
  role: string | null | undefined,
  serverPermissions: string[] | Set<string>,
  permission: string,
): boolean {
  if (role === "SUPER_ADMIN") return true;
  const effective =
    serverPermissions instanceof Set
      ? serverPermissions
      : new Set(serverPermissions.length > 0 ? serverPermissions : getPermissionsForRole(role));
  return effective.has(permission);
}
