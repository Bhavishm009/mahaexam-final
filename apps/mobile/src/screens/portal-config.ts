import type { ToolKey } from "../services/workspace-tools";

export type Row = Record<string, unknown>;

export const TOOL_ROUTES: Partial<Record<ToolKey, [string, string[]]>> = {
  blogs: ["/api/admin/blogs", ["blogs"]],
  jobs: ["/api/admin/jobs", ["jobAlerts", "jobs"]],
  users: ["/api/admin/users", ["users"]],
  organizations: ["/api/admin/organizations", ["organizations"]],
  globalExams: ["/api/admin/global-exams", ["exams"]],
  questions: ["/api/coaching/questions", ["questions"]],
  analytics: ["/api/coaching/analytics", ["rows", "analytics"]],
  payments: ["/api/admin/payments", ["payments"]],
  finance: ["/api/admin/payments", ["payments"]],
  plans: ["/api/admin/plans", ["plans"]],
  seo: ["/api/admin/seo", ["settings", "pages"]],
  logs: ["/api/admin/logs", ["logs"]],
  students: ["/api/coaching/students", ["students"]],
  teachers: ["/api/coaching/teachers", ["teachers"]],
  batches: ["/api/coaching/batches", ["batches"]],
  invites: ["/api/coaching/invites", ["invites"]],
  exams: ["/api/coaching/exams", ["exams"]],
  results: ["/api/coaching/analytics", ["rows"]],
};

export interface ToolCapabilities {
  canAdd: boolean;
  canEdit: boolean;
  canToggle: boolean;
  canDelete: boolean;
  useCoachingEditor: boolean;
}

export function resolveToolRoute(
  tool: ToolKey | null,
  isAdmin: boolean,
): [string, string[]] | undefined {
  if (!tool) return undefined;
  if (tool === "finance" && !isAdmin) return ["/api/coaching/payout-account", ["account"]];
  if (tool === "analytics" && isAdmin) return ["/api/admin/analytics", ["summary"]];
  if (tool === "questions" && isAdmin) return ["/api/questions/bank", ["questions"]];
  return TOOL_ROUTES[tool];
}

export function getToolCapabilities(tool: ToolKey | null, role?: string): ToolCapabilities {
  const isSuper = role === "SUPER_ADMIN";
  const isAdmin = isSuper || role === "ADMIN";
  const isCoaching = role === "COACHING_ADMIN" || role === "TEACHER";

  switch (tool) {
    case "blogs":
    case "jobs":
      return {
        canAdd: isAdmin,
        canEdit: isAdmin,
        canToggle: isAdmin,
        canDelete: isAdmin,
        useCoachingEditor: false,
      };
    case "globalExams":
      return {
        canAdd: isSuper,
        canEdit: isSuper,
        canToggle: isSuper,
        canDelete: isSuper,
        useCoachingEditor: false,
      };
    case "questions":
      return {
        canAdd: isAdmin || isCoaching,
        canEdit: isSuper || isCoaching,
        canToggle: isSuper || isCoaching,
        canDelete: isSuper || isCoaching,
        useCoachingEditor: true,
      };
    case "users":
      return {
        canAdd: isSuper,
        canEdit: isSuper,
        canToggle: isSuper,
        canDelete: isSuper,
        useCoachingEditor: false,
      };
    case "organizations":
      return {
        canAdd: isAdmin,
        canEdit: false,
        canToggle: false,
        canDelete: isAdmin,
        useCoachingEditor: false,
      };
    case "plans":
      return {
        canAdd: false,
        canEdit: isSuper,
        canToggle: isSuper,
        canDelete: false,
        useCoachingEditor: false,
      };
    case "seo":
      return {
        canAdd: isSuper,
        canEdit: isSuper,
        canToggle: false,
        canDelete: isSuper,
        useCoachingEditor: false,
      };
    case "students":
      return {
        canAdd: isCoaching || isSuper,
        canEdit: isCoaching || isSuper,
        canToggle: isCoaching || isSuper,
        canDelete: isCoaching || isSuper,
        useCoachingEditor: false,
      };
    case "teachers":
      return {
        canAdd: role === "COACHING_ADMIN" || isSuper,
        canEdit: false,
        canToggle: false,
        canDelete: false,
        useCoachingEditor: false,
      };
    case "batches":
    case "invites":
    case "exams":
      return {
        canAdd: true,
        canEdit: false,
        canToggle: false,
        canDelete: false,
        useCoachingEditor: true,
      };
    case "finance":
      return {
        canAdd: role === "COACHING_ADMIN",
        canEdit: role === "COACHING_ADMIN",
        canToggle: false,
        canDelete: false,
        useCoachingEditor: false,
      };
    default:
      return {
        canAdd: false,
        canEdit: false,
        canToggle: false,
        canDelete: false,
        useCoachingEditor: false,
      };
  }
}

export function getFieldKeys(tool: ToolKey, isNew: boolean, isAdmin: boolean): string[] {
  switch (tool) {
    case "blogs":
      return [
        "title",
        "titleMr",
        "category",
        "excerpt",
        "content",
        "contentMr",
        "authorName",
        "imageUrl",
      ];
    case "jobs":
      return [
        "title",
        "titleMr",
        "department",
        "departmentMr",
        "qualification",
        "qualificationMr",
        "vacancies",
        "lastDate",
        "officialUrl",
        "notificationPdf",
        "description",
        "descriptionMr",
        "salaryRange",
        "ageLimit",
        "selectionProcess",
        "imageUrl",
        "examSlug",
        "status",
      ];
    case "questions":
      return [
        "questionText",
        "questionTextMr",
        "explanation",
        "difficulty",
        "marks",
        "negativeMarks",
        "status",
      ];
    case "globalExams":
      return [
        "title",
        "examType",
        "description",
        "durationMinutes",
        "totalQuestions",
        "totalMarks",
        "negativeMarks",
        "passingScore",
        "price",
        "status",
      ];
    case "users":
      return isNew
        ? ["name", "email", "password", "phone", "role", "academyName"]
        : ["role", "status"];
    case "organizations":
      return ["name", "adminName", "email", "phone", "district", "state", "subscriptionPlan"];
    case "plans":
      return ["name", "description", "price", "maxStudents", "maxBatches", "maxExams"];
    case "seo":
      return ["route", "title", "titleMr", "description", "keywords", "ogImage"];
    case "students":
    case "teachers":
      return ["name", "email", "phone"];
    case "finance":
      return isAdmin ? [] : ["accountName", "accountEmail", "contact"];
    default:
      return [];
  }
}

export function getDefaultFieldValues(
  tool: ToolKey,
  item: Row,
  isNew: boolean,
): Record<string, string> {
  const defaults: Record<string, string> =
    tool === "jobs"
      ? { status: "ACTIVE" }
      : tool === "globalExams"
        ? {
            examType: "Police Bharti",
            durationMinutes: "90",
            totalQuestions: "100",
            totalMarks: "100",
            negativeMarks: "0",
            passingScore: "35",
            price: "0",
            status: "DRAFT",
          }
        : tool === "users"
          ? { role: "STUDENT", status: "ACTIVE" }
          : tool === "organizations"
            ? { state: "Maharashtra", subscriptionPlan: "PROFESSIONAL" }
            : tool === "questions"
              ? { difficulty: "MEDIUM", marks: "1", negativeMarks: "0", status: "PUBLISHED" }
              : {};

  const out: Record<string, string> = {};
  for (const k of getFieldKeys(tool, isNew, false)) {
    const val = item[k];
    out[k] = val !== undefined && val !== null ? String(val) : (defaults[k] ?? "");
  }
  return out;
}

export function getSelectOptions(tool: ToolKey, key: string): string[] | null {
  if (key === "status") {
    if (tool === "questions") return ["PUBLISHED", "DRAFT", "ARCHIVED"];
    if (tool === "globalExams") return ["LIVE", "DRAFT", "SCHEDULED", "ARCHIVED"];
    if (tool === "users") return ["ACTIVE", "SUSPENDED", "INVITED", "PENDING"];
    return ["ACTIVE", "INACTIVE", "CLOSED"];
  }
  if (key === "role") return ["STUDENT", "TEACHER", "COACHING_ADMIN", "SUPER_ADMIN"];
  if (key === "difficulty") return ["EASY", "MEDIUM", "HARD"];
  if (key === "subscriptionPlan") return ["FREE", "BASIC", "PROFESSIONAL", "ENTERPRISE"];
  return null;
}

export function isRowActive(tool: ToolKey | null, row: Row): boolean {
  if (tool === "blogs") return row.published === true;
  if (tool === "questions") return row.status === "PUBLISHED";
  if (tool === "globalExams") return row.status === "LIVE";
  if (tool === "plans") return row.active === true;
  return row.status === "ACTIVE";
}

export const MULTILINE_FIELDS = new Set([
  "content",
  "contentMr",
  "description",
  "descriptionMr",
  "questionText",
  "questionTextMr",
  "explanation",
  "keywords",
]);

export const NUMERIC_FIELDS = new Set([
  "durationMinutes",
  "totalQuestions",
  "totalMarks",
  "negativeMarks",
  "passingScore",
  "price",
  "marks",
  "maxStudents",
  "maxBatches",
  "maxExams",
  "vacancies",
]);
