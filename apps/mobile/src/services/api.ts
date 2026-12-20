import Constants from "expo-constants";
import {
  API_BASE_URL,
  type AdminStatsDto,
  type AnalyticsResponse,
  type AppVersionManifestDto,
  type AuthResponse,
  type BlogPostDto,
  type ExamCategoryDto,
  type ExamItemDto,
  type JobAlertDto,
  type NotificationDto,
  type PermissionsResponse,
  type RazorpayOrderDto,
  type RazorpayVerifyPayload,
  type ResultDetailResponse,
  type ResultSummaryDto,
  type StartExamResponse,
  type UserDto,
} from "@mahaexam/shared";

export type AcademySummary = {
  id: string;
  name: string;
  slug: string;
  district?: string | null;
  batches?: { id: string; name: string }[];
  exams?: { id: string; title: string }[];
};

const BASE = (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) || API_BASE_URL;

async function request<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    token?: string | null;
    body?: unknown;
  } = {},
): Promise<T> {
  const { method = "GET", token, body } = options;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      data?: Record<string, unknown>;
    };
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data as T;
}

export const api = {
  fetchPushProject() {
    return request<{ projectId: string | null }>("/api/app/push-registration");
  },
  registerPushDevice(
    payload: {
      token: string;
      installKey: string;
      versionCode: number;
      versionName?: string;
      pushProvider?: string;
      notificationsEnabled?: boolean;
      deviceName?: string;
    },
    authToken?: string | null,
  ) {
    return request<{ registered: boolean; key?: string }>("/api/app/push-registration", {
      method: "POST",
      token: authToken || null,
      body: { ...payload, platform: "android" },
    });
  },
  fetchAppAlerts() {
    return request<{
      alerts: { id: string; title: string; body: string; url?: string; createdAt: string }[];
    }>("/api/app/alerts");
  },
  baseUrl: BASE,

  updateStudentProfile(
    token: string,
    fields: { name?: string; phone?: string; profilePhoto?: string },
  ) {
    return request<{ success: boolean; error?: string }>("/api/student/profile", {
      method: "PATCH",
      token,
      body: fields,
    });
  },

  async uploadProfilePhoto(
    token: string,
    asset: { uri: string; fileName?: string | null; mimeType?: string | null },
  ) {
    const body = new FormData();
    body.append("file", {
      uri: asset.uri,
      name: asset.fileName || "profile.jpg",
      type: asset.mimeType || "image/jpeg",
    } as unknown as Blob);
    const response = await fetch(`${BASE}/api/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body,
    });
    const data = await response.json();
    if (!response.ok || !data.url) throw new Error(data.error || "Photo upload failed.");
    return data.url as string;
  },

  login(identifier: string, password: string) {
    return request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: { identifier: identifier.trim(), password },
    });
  },

  verifyMfa(mfaTicket: string, code: string) {
    return request<AuthResponse>("/api/auth/mfa/verify-login", {
      method: "POST",
      body: { mfaTicket, code: code.trim() },
    });
  },

  forgotPassword(identifier: string) {
    return request<{ success: boolean; message: string; maskedEmail?: string }>(
      "/api/auth/forgot-password",
      {
        method: "POST",
        body: { identifier: identifier.trim() },
      },
    );
  },

  resetPassword(identifier: string, otp: string, newPassword: string) {
    return request<{ success: boolean; message: string }>("/api/auth/reset-password", {
      method: "POST",
      body: { identifier: identifier.trim(), otp: otp.trim(), newPassword },
    });
  },

  registerBiometricPasskey(
    token: string,
    payload: { credentialId: string; deviceToken: string; deviceName?: string },
  ) {
    return request<{ success: boolean; credentialId: string; message: string }>(
      "/api/auth/biometric/register",
      {
        method: "POST",
        token,
        body: payload,
      },
    );
  },

  requestBiometricChallenge(credentialId: string) {
    return request<{ success: boolean; challenge: string }>("/api/auth/biometric/challenge", {
      method: "POST",
      body: { credentialId },
    });
  },

  verifyBiometricLogin(payload: { credentialId: string; challenge: string; deviceToken: string }) {
    return request<AuthResponse>("/api/auth/biometric/verify", {
      method: "POST",
      body: payload,
    });
  },

  removeBiometricPasskey(token: string, credentialId: string) {
    return request<{ success: boolean }>(
      `/api/auth/webauthn/credentials?credentialId=${encodeURIComponent(credentialId)}`,
      {
        method: "DELETE",
        token,
      },
    );
  },

  register(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    targetExam: string;
  }) {
    return request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: payload,
    });
  },

  fetchPermissions(token: string) {
    return request<PermissionsResponse>("/api/auth/permissions", { token });
  },

  logout(token?: string | null) {
    return request<{ success: boolean }>("/api/auth/logout", {
      method: "POST",
      token,
      body: {},
    }).catch(() => ({ success: true }));
  },

  fetchExams(category = "all", q = "", token?: string | null) {
    const query = encodeURIComponent(q);
    return request<{
      success: boolean;
      categories: ExamCategoryDto[];
      exams: ExamItemDto[];
    }>(`/api/exams?category=${encodeURIComponent(category)}&q=${query}`, { token });
  },

  createRazorpayOrder(token: string, examId: string) {
    return request<RazorpayOrderDto>("/api/payments/razorpay/order", {
      method: "POST",
      token,
      body: { examId },
    });
  },

  verifyRazorpayPayment(token: string, payload: RazorpayVerifyPayload) {
    return request<{ success: boolean; status: string; examId?: string }>(
      "/api/payments/razorpay/verify",
      {
        method: "POST",
        token,
        body: payload,
      },
    );
  },

  startExam(token: string, examId: string) {
    return request<StartExamResponse>("/api/student/exam-attempts/start", {
      method: "POST",
      token,
      body: { examId },
    });
  },

  syncAnswerDelta(
    token: string,
    payload: {
      attemptId: string;
      examId: string;
      questionId: string;
      optionId: string | null;
      answeredCount: number;
    },
  ) {
    return request<{ success: boolean }>("/api/student/exam-attempts/sync", {
      method: "POST",
      token,
      body: {
        attemptId: payload.attemptId,
        examId: payload.examId,
        answeredCount: payload.answeredCount,
        delta: {
          questionId: payload.questionId,
          optionId: payload.optionId,
        },
      },
    });
  },

  submitExam(
    token: string,
    payload: { attemptId: string; answers: Record<string, string>; autoSubmitted: boolean },
  ) {
    return request<{
      success: boolean;
      attemptId: string;
      resultId: string;
      status: string;
    }>("/api/student/exam-attempts/submit", {
      method: "POST",
      token,
      body: payload,
    });
  },

  fetchResults(token: string) {
    return request<{ results: ResultSummaryDto[] }>("/api/student/results", { token });
  },

  fetchResultDetail(token: string, id: string) {
    return request<ResultDetailResponse>(`/api/student/results/${id}`, { token });
  },

  fetchAnalytics(token: string) {
    return request<AnalyticsResponse>("/api/student/analytics", { token });
  },

  fetchNotifications(token: string) {
    return request<{ notifications: NotificationDto[]; unreadCount: number }>(
      "/api/notifications",
      { token },
    );
  },

  markNotificationRead(token: string, payload: { id?: string; markAll?: boolean }) {
    return request<{ success: boolean }>("/api/notifications", {
      method: "PATCH",
      token,
      body: payload,
    });
  },

  triggerTestNotification(token: string, title: string, message: string) {
    return request<{ success: boolean }>("/api/notifications", {
      method: "POST",
      token,
      body: { action: "test", title, message },
    });
  },

  fetchJobs() {
    return request<{ success: boolean; jobs: JobAlertDto[] }>("/api/jobs?status=ALL");
  },

  fetchBlogs() {
    return request<{ success: boolean; blogs: BlogPostDto[] }>("/api/blogs");
  },

  checkAppVersion(currentVersionCode: number) {
    return request<AppVersionManifestDto>(
      `/api/app/version?versionCode=${currentVersionCode}&t=${Date.now()}`,
    );
  },

  workspaceRequest<T>(
    token: string,
    path: string,
    method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE" = "GET",
    body?: unknown,
  ) {
    return request<T>(path, { token, method, body });
  },

  fetchMyAcademies(token: string) {
    return request<{ organizations: AcademySummary[]; hasAcademy: boolean }>(
      "/api/student/academies",
      { token },
    );
  },

  fetchAcademyDirectory() {
    return request<{ academies: AcademySummary[] }>("/api/academy-directory");
  },

  joinAcademy(token: string, code: string) {
    return request<{ success: boolean; message: string }>("/api/student/academies", {
      token,
      method: "POST",
      body: { code },
    });
  },

  publishEditorialContent(token: string, kind: "jobs" | "blogs", fields: Record<string, unknown>) {
    return request<{ success?: boolean; error?: string }>(`/api/admin/${kind}`, {
      method: "POST",
      token,
      body: fields,
    });
  },

  fetchAdminStats(token: string) {
    return request<AdminStatsDto>("/api/admin/stats", { token });
  },

  fetchAdminUsers(token: string) {
    return request<{ users: UserDto[] }>("/api/admin/users", { token });
  },

  updateUserRoleOrStatus(token: string, payload: { id: string; role?: string; status?: string }) {
    return request<{ user: UserDto }>("/api/admin/users", {
      method: "PATCH",
      token,
      body: payload,
    });
  },

  broadcastGlobalAlert(token: string, title: string, message: string) {
    return request<{ success: boolean; notifiedUsers: number }>("/api/notifications", {
      method: "POST",
      token,
      body: { title, message, type: "SYSTEM" },
    });
  },

  publishAppRelease(
    token: string,
    payload: {
      latestVersionCode: number;
      latestVersionName: string;
      forceUpdate: boolean;
      releaseNotes: string;
    },
  ) {
    return request<{ success: boolean; manifest: AppVersionManifestDto }>("/api/app/version", {
      method: "POST",
      token,
      body: { ...payload, releaseNotesMr: payload.releaseNotes },
    });
  },
};
