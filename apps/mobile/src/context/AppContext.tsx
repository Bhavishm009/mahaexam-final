import { registerAndroidPushDevice } from "../services/android-push";
import { notificationDestination } from "../services/notification-destination";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Alert, AppState, Platform, useColorScheme } from "react-native";
import * as Notifications from "expo-notifications";
import {
  hasPermission,
  type AdminStatsDto,
  type AnalyticsResponse,
  type AppVersionManifestDto,
  type BlogPostDto,
  type ExamCategoryDto,
  type ExamItemDto,
  type ExamQuestionDto,
  type JobAlertDto,
  type NotificationDto,
  type ResultDetailResponse,
  type ResultSummaryDto,
  type UserDto,
} from "@mahaexam/shared";
import { api } from "../services/api";
import { clearAllCache } from "../services/cache";
import { storage } from "../services/storage";
import { notifyForAvailableUpdate, registerReleaseChecks } from "../services/update-check";
import { DarkPalette, LightPalette, type ThemePalette } from "../theme/tokens";
import {
  CHANNELS,
  getNotificationPermissionStatus,
  requestNotificationPermission,
  setupNotificationChannels,
  showLocalNotification,
} from "../services/notifications";
import {
  checkOtaUpdateSilently,
  downloadAndInstallApk,
  getInstalledVersionInfo,
} from "../services/updater";
import {
  authenticateBiometric,
  clearBiometricCredential,
  createBiometricKeyMaterial,
  getBiometricAppLock,
  getBiometricCapabilities,
  getSavedBiometricCredential,
  saveBiometricCredential,
  setBiometricAppLock,
} from "../services/biometrics";
import { type ActivePaymentOrder } from "../components/RazorpayModal";

export type MainTab =
  | "home"
  | "exams"
  | "results"
  | "jobs"
  | "notifications"
  | "profile"
  | "admin"
  | "updates"
  | "portal"
  | "settings"
  | "academy"
  | "insights"
  | "payments";

export interface ActiveAttemptState {
  attemptId: string;
  examId: string;
  title: string;
  durationMinutes: number;
  remainingSeconds: number;
  questions: ExamQuestionDto[];
  currentIndex: number;
  answers: Record<string, string>;
  markedForReview: string[];
  isSyncing: boolean;
  isSubmitting: boolean;
}

interface AppContextValue {
  booting: boolean;
  isLoggedIn: boolean;
  authModalOpen: boolean;
  openAuthPrompt: (pendingExamId?: string) => void;
  closeAuthPrompt: () => void;
  authLoading: boolean;
  authError: string | null;
  pendingMfaTicket: string | null;
  clearAuthError: () => void;
  cancelMfa: () => void;
  verifyMfaCode: (code: string) => Promise<void>;
  user: UserDto | null;
  token: string | null;
  updateStudentProfile: (fields: {
    name?: string;
    phone?: string;
    profilePhoto?: string;
  }) => Promise<void>;
  permissions: string[];
  can: (perm: string) => boolean;

  language: "mr" | "en";
  isMarathi: boolean;
  setLanguage: (lang: "mr" | "en") => void;

  themeMode: "SYSTEM" | "LIGHT" | "DARK";
  setThemeMode: (mode: "SYSTEM" | "LIGHT" | "DARK") => void;
  palette: ThemePalette;

  reducedMotion: boolean;
  setReducedMotion: (val: boolean) => void;

  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;

  examsLoading: boolean;
  categories: ExamCategoryDto[];
  exams: ExamItemDto[];
  selectedCategory: string;
  setSelectedCategory: (slug: string) => void;
  examSearchQuery: string;
  setExamSearchQuery: (q: string) => void;
  refreshExams: () => Promise<void>;

  attemptStarting: boolean;
  startingExamId: string | null;
  activeAttempt: ActiveAttemptState | null;
  activePaymentOrder: ActivePaymentOrder | null;
  paymentVerifying: boolean;
  closePaymentModal: (reason?: string) => void;
  confirmPaymentSuccess: (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => Promise<void>;
  startExam: (examId: string) => Promise<void>;
  selectAnswer: (questionId: string, optionId: string) => void;
  toggleMarkForReview: (questionId: string) => void;
  jumpToQuestion: (index: number) => void;
  submitActiveExam: (autoSubmitted?: boolean) => Promise<void>;
  exitAttemptWithoutSubmit: () => void;

  resultsLoading: boolean;
  results: ResultSummaryDto[];
  analytics: AnalyticsResponse | null;
  selectedResultDetail: ResultDetailResponse | null;
  resultDetailLoading: boolean;
  openResultDetail: (id: string) => Promise<void>;
  closeResultDetail: () => void;
  refreshResults: () => Promise<void>;

  notificationsLoading: boolean;
  notifications: NotificationDto[];
  unreadCount: number;
  notifPermissionGranted: boolean;
  requestOsNotificationPermission: () => Promise<boolean>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  sendDeviceTestNotification: () => Promise<void>;

  jobs: JobAlertDto[];
  blogs: BlogPostDto[];

  installedVersion: { versionCode: number; versionName: string };
  updateManifest: AppVersionManifestDto | null;
  checkingUpdate: boolean;
  downloadProgress: number | null;
  updateError: string | null;
  checkForUpdates: (silent?: boolean) => Promise<void>;
  installAppUpdate: () => Promise<void>;

  adminLoading: boolean;
  adminStats: AdminStatsDto | null;
  adminUsers: UserDto[];
  refreshAdminConsole: () => Promise<void>;
  updateUserRoleOrStatus: (id: string, role?: string, status?: string) => Promise<void>;
  broadcastGlobalAlert: (title: string, message: string) => Promise<void>;
  publishAppRelease: (
    versionCode: number,
    versionName: string,
    forceUpdate: boolean,
    notes: string,
  ) => Promise<void>;

  login: (identifier: string, password: string) => Promise<void>;
  loginWithBiometric: () => Promise<void>;
  forgotPasswordRequest: (identifier: string) => Promise<{ message: string; maskedEmail?: string }>;
  resetPasswordConfirm: (
    identifier: string,
    otp: string,
    newPassword: string,
  ) => Promise<{ message: string }>;
  biometricAvailable: boolean;
  biometricEnrolled: boolean;
  biometricLabelEn: string;
  biometricLabelMr: string;
  biometricPasskeyEmail: string | null;
  biometricAppLock: boolean;
  biometricLockPending: boolean;
  biometricBusy: boolean;
  enableBiometricPasskey: () => Promise<boolean>;
  disableBiometricPasskey: () => Promise<void>;
  toggleBiometricAppLock: (enabled: boolean) => Promise<void>;
  unlockAppWithBiometric: () => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    targetExam: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

async function syncPlatformBroadcastAlerts(checkPermissionFirst: boolean) {
  try {
    const res = await api.fetchAppAlerts();
    const alerts = res.alerts || [];
    if (!alerts.length) return;
    const seen = await storage.getSeenBroadcastIds();
    const unseen = alerts.filter((a) => !seen.has(a.id));
    if (!unseen.length) return;
    const allowed = checkPermissionFirst ? await getNotificationPermissionStatus() : true;
    if (allowed) {
      await showLocalNotification({
        title: unseen[0].title,
        body: unseen[0].body,
        channelId: CHANNELS.EXAMS,
        tab: "notifications",
      }).catch(() => {});
    }
    await storage.addSeenBroadcastIds(unseen.map((a) => a.id));
  } catch {}
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [booting, setBooting] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingMfaTicket, setPendingMfaTicket] = useState<string | null>(null);
  const pendingExamIdRef = useRef<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserDto | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);

  const [language, setLanguageState] = useState<"mr" | "en">("mr");
  const [themeMode, setThemeModeState] = useState<"SYSTEM" | "LIGHT" | "DARK">("SYSTEM");
  const [reducedMotion, setReducedMotionState] = useState(false);
  const [activeTab, setActiveTab] = useState<MainTab>("home");

  const [examsLoading, setExamsLoading] = useState(false);
  const [categories, setCategories] = useState<ExamCategoryDto[]>([]);
  const [exams, setExams] = useState<ExamItemDto[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [examSearchQuery, setExamSearchQuery] = useState("");

  const [attemptStarting, setAttemptStarting] = useState(false);
  const [startingExamId, setStartingExamId] = useState<string | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<ActiveAttemptState | null>(null);
  const [activePaymentOrder, setActivePaymentOrder] = useState<ActivePaymentOrder | null>(null);
  const [paymentVerifying, setPaymentVerifying] = useState(false);

  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;

  const [resultsLoading, setResultsLoading] = useState(false);
  const [results, setResults] = useState<ResultSummaryDto[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [selectedResultDetail, setSelectedResultDetail] = useState<ResultDetailResponse | null>(
    null,
  );
  const [resultDetailLoading, setResultDetailLoading] = useState(false);

  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifPermissionGranted, setNotifPermissionGranted] = useState(false);

  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnrolled, setBiometricEnrolled] = useState(false);
  const [biometricLabelEn, setBiometricLabelEn] = useState("Fingerprint / Passkey");
  const [biometricLabelMr, setBiometricLabelMr] = useState("फिंगरप्रिंट / पासकी");
  const [biometricPasskeyEmail, setBiometricPasskeyEmail] = useState<string | null>(null);
  const [biometricAppLock, setBiometricAppLockState] = useState(false);
  const [biometricLockPending, setBiometricLockPending] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);

  const [jobs, setJobs] = useState<JobAlertDto[]>([]);
  const [blogs, setBlogs] = useState<BlogPostDto[]>([]);

  const installedVersion = getInstalledVersionInfo();
  const [updateManifest, setUpdateManifest] = useState<AppVersionManifestDto | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [adminLoading, setAdminLoading] = useState(false);
  const [adminStats, setAdminStats] = useState<AdminStatsDto | null>(null);
  const [adminUsers, setAdminUsers] = useState<UserDto[]>([]);

  const activeAttemptRef = useRef<ActiveAttemptState | null>(null);
  activeAttemptRef.current = activeAttempt;
  const examsCountRef = useRef(0);
  examsCountRef.current = exams.length;
  const resultsCountRef = useRef(0);
  resultsCountRef.current = results.length;
  const notificationsCountRef = useRef(0);
  notificationsCountRef.current = notifications.length;
  const adminStatsRef = useRef<AdminStatsDto | null>(null);
  adminStatsRef.current = adminStats;

  const isDark =
    themeMode === "DARK" ? true : themeMode === "LIGHT" ? false : systemScheme === "dark";
  const palette = isDark ? DarkPalette : LightPalette;

  const can = useCallback(
    (perm: string) => {
      if (!user) {
        return (
          perm === "view:exams" ||
          perm === "attempt:exams" ||
          perm === "view:jobs" ||
          perm === "view:blogs"
        );
      }
      return hasPermission(user.role, permissions, perm);
    },
    [user, permissions],
  );

  const refreshExams = useCallback(async (overrideToken?: string | null) => {
    if (examsCountRef.current === 0) setExamsLoading(true);
    try {
      const authTok = overrideToken !== undefined ? overrideToken : tokenRef.current;
      const resp = await api.fetchExams("all", "", authTok);
      setCategories(resp.categories || []);
      setExams(resp.exams || []);
    } catch {}
    setExamsLoading(false);
  }, []);

  const refreshJobsAndBlogs = useCallback(async () => {
    await Promise.all([
      api
        .fetchJobs()
        .then((j) => setJobs(j.jobs || []))
        .catch(() => {}),
      api
        .fetchBlogs()
        .then((b) => setBlogs(b.blogs || []))
        .catch(() => {}),
    ]);
  }, []);

  const refreshResults = useCallback(async () => {
    if (!token) return;
    if (resultsCountRef.current === 0) setResultsLoading(true);
    try {
      void api
        .fetchAnalytics(token)
        .then(setAnalytics)
        .catch(() => {});
      const resList = await api.fetchResults(token);
      setResults(resList.results || []);
    } catch {}
    setResultsLoading(false);
  }, [token]);

  const refreshNotifications = useCallback(async () => {
    if (!token) return;
    if (notificationsCountRef.current === 0) setNotificationsLoading(true);
    try {
      const resp = await api.fetchNotifications(token);
      setNotifications(resp.notifications || []);
      setUnreadCount(resp.unreadCount || 0);

      const seen = await storage.getSeenNotificationIds();
      const fresh = (resp.notifications || []).filter((n) => !n.readAt && !seen.has(n.id));
      if (fresh.length > 0) {
        await showLocalNotification({
          title: fresh[0].title,
          body: fresh[0].message,
          channelId: fresh[0].type === "RESULT" ? CHANNELS.RESULTS : CHANNELS.EXAMS,
          tab:
            notificationDestination(fresh[0].data) || (fresh[0].examId ? "exams" : "notifications"),
        });
        await storage.addSeenNotificationIds(fresh.map((n) => n.id));
      }
    } catch {}
    setNotificationsLoading(false);
  }, [token]);

  const refreshAdminConsole = useCallback(async () => {
    if (!token || user?.role !== "SUPER_ADMIN") return;
    if (!adminStatsRef.current) setAdminLoading(true);
    try {
      const [stats, usrResp] = await Promise.all([
        api.fetchAdminStats(token).catch(() => null),
        api.fetchAdminUsers(token).catch(() => ({ users: [] })),
      ]);
      setAdminStats(stats);
      setAdminUsers(usrResp.users || []);
    } catch {}
    setAdminLoading(false);
  }, [token, user?.role]);

  const checkForUpdates = useCallback(
    async (silent = false) => {
      if (!silent) {
        setCheckingUpdate(true);
        setUpdateError(null);
      }
      try {
        await checkOtaUpdateSilently();
        const manifest = await api.checkAppVersion(installedVersion.versionCode);
        setUpdateManifest(manifest);
        await notifyForAvailableUpdate(manifest).catch(() => {});
        if (!silent && !manifest.updateAvailable) {
          Alert.alert(
            language === "mr" ? "अ‍ॅप अद्ययावत आहे" : "Up to Date",
            language === "mr"
              ? `तुम्ही नवीनतम आवृत्ती (v${installedVersion.versionName}) वापरत आहात.`
              : `You are running the latest version (v${installedVersion.versionName}).`,
          );
        }
      } catch (err: any) {
        if (!silent) setUpdateError(err?.message || "Update check failed");
      } finally {
        if (!silent) setCheckingUpdate(false);
      }
    },
    [installedVersion.versionCode, installedVersion.versionName, language],
  );

  // Bootstrap stored session, preferences & launch guest/logged UI immediately without network blocking
  useEffect(() => {
    let mounted = true;
    (async () => {
      await setupNotificationChannels();
      void registerReleaseChecks();
      const [lang, theme, rm, session, existingPerm, prompted, bioCaps, savedBio, bioLock] =
        await Promise.all([
          storage.getLanguage(),
          storage.getThemeMode(),
          storage.getReducedMotion(),
          storage.getSession(),
          getNotificationPermissionStatus(),
          storage.wasNotifPrompted(),
          getBiometricCapabilities(),
          getSavedBiometricCredential(),
          getBiometricAppLock(),
        ]);
      let permGranted = existingPerm;
      if (Platform.OS === "android" && !permGranted && !prompted) {
        await storage.markNotifPrompted();
        permGranted = await requestNotificationPermission().catch(() => false);
      }
      void registerAndroidPushDevice(session.token).catch(() => {});
      if (!mounted) return;
      setLanguageState(lang);
      setThemeModeState(theme);
      setReducedMotionState(rm);
      setNotifPermissionGranted(permGranted);
      setBiometricAvailable(bioCaps.supported);
      setBiometricEnrolled(bioCaps.enrolled);
      setBiometricLabelEn(bioCaps.labelEn);
      setBiometricLabelMr(bioCaps.labelMr);
      setBiometricPasskeyEmail(savedBio?.email || null);
      setBiometricAppLockState(bioLock);

      if (session.token && session.user) {
        setToken(session.token);
        setUser(session.user);
        setPermissions(session.permissions);
        if (bioLock && bioCaps.enrolled) {
          setBiometricLockPending(true);
        }
      }
      setBooting(false);

      // Background refresh without blocking app startup
      refreshExams();
      refreshJobsAndBlogs();
      checkForUpdates(true);
      if (permGranted) void syncPlatformBroadcastAlerts(false);

      if (session.token && session.user) {
        try {
          const live = await api.fetchPermissions(session.token);
          if (live.authenticated && live.user) {
            setUser(live.user);
            setPermissions(live.permissions);
            await storage.saveSession(session.token, live.user, live.permissions);
          }
        } catch (err: any) {
          const st = Number(err?.status || 0);
          if (
            st === 401 ||
            st === 403 ||
            err?.message?.includes("401") ||
            err?.message?.includes("403")
          ) {
            await storage.clearSession();
            setToken(null);
            setUser(null);
            setPermissions([]);
          }
        }
      }
    })();

    const handleResponse = (response: Notifications.NotificationResponse) => {
      const targetTab = notificationDestination(response.notification.request.content.data);
      if (targetTab) setActiveTab(targetTab);
      void Notifications.clearLastNotificationResponseAsync().catch(() => {});
    };
    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
    void Notifications.getLastNotificationResponseAsync()
      .then(async (response) => {
        if (!mounted || !response) return;
        handleResponse(response);
        await Notifications.clearLastNotificationResponseAsync();
      })
      .catch(() => {});

    return () => {
      mounted = false;
      sub.remove();
    };
  }, [checkForUpdates, refreshExams, refreshJobsAndBlogs]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void checkForUpdates(true);
        void syncPlatformBroadcastAlerts(true);
      }
    });
    const timer = setInterval(
      () => {
        if (AppState.currentState === "active") void checkForUpdates(true);
      },
      15 * 60 * 1000,
    );
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, [checkForUpdates]);

  // Auto-sync user data & poll notifications when logged in
  useEffect(() => {
    if (!token) return;
    refreshExams(token);
    refreshResults();
    refreshNotifications();
    if (user?.role === "SUPER_ADMIN") refreshAdminConsole();

    const interval = setInterval(() => {
      refreshNotifications();
    }, 60_000);
    return () => clearInterval(interval);
  }, [token, user?.role, refreshResults, refreshNotifications, refreshAdminConsole]);

  const submitActiveExam = useCallback(
    async (autoSubmitted = false) => {
      const current = activeAttemptRef.current;
      if (!current || !token || current.isSubmitting) return;
      setActiveAttempt((prev) => (prev ? { ...prev, isSubmitting: true } : null));
      try {
        const res = await api.submitExam(token, {
          attemptId: current.attemptId,
          answers: current.answers,
          autoSubmitted,
        });
        setActiveAttempt(null);
        setActiveTab("results");
        void refreshResults();
        void showLocalNotification({
          title: "Exam Evaluated & Submitted",
          body: `${current.title} scorecard & explanations are now ready.`,
          channelId: CHANNELS.RESULTS,
          tab: "results",
        }).catch(() => {});
        if (res.resultId || res.attemptId) {
          setResultDetailLoading(true);
          try {
            const detail = await api.fetchResultDetail(token, res.resultId || res.attemptId);
            setSelectedResultDetail(detail);
          } catch {}
          setResultDetailLoading(false);
        }
      } catch (err: any) {
        setActiveAttempt((prev) => (prev ? { ...prev, isSubmitting: false } : null));
        Alert.alert("Submit Failed", err?.message || "Please retry.");
      }
    },
    [token, refreshResults],
  );

  // Live 1-second exam countdown timer
  useEffect(() => {
    if (!activeAttempt || activeAttempt.isSubmitting) return;
    const timer = setInterval(() => {
      setActiveAttempt((prev) => {
        if (!prev || prev.isSubmitting) return prev;
        if (prev.remainingSeconds <= 1) {
          setTimeout(() => submitActiveExam(true), 0);
          return { ...prev, remainingSeconds: 0 };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeAttempt?.attemptId, activeAttempt?.isSubmitting, submitActiveExam]);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const cancelMfa = useCallback(() => {
    setPendingMfaTicket(null);
    setAuthError(null);
  }, []);

  const openAuthPrompt = useCallback((pendingExamId?: string) => {
    if (pendingExamId) {
      pendingExamIdRef.current = pendingExamId;
    }
    setAuthError(null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthPrompt = useCallback(() => {
    pendingExamIdRef.current = null;
    setPendingMfaTicket(null);
    setAuthError(null);
    setAuthModalOpen(false);
  }, []);

  const closePaymentModal = useCallback((reason?: string) => {
    setActivePaymentOrder(null);
    setPaymentVerifying(false);
    if (reason) {
      Alert.alert("Payment Cancelled", reason);
    }
  }, []);

  const launchExamWithToken = useCallback(async (authToken: string, examId: string) => {
    setAttemptStarting(true);
    setStartingExamId(examId);
    try {
      const resp = await api.startExam(authToken, examId);
      if (!resp.attempt || !resp.exam) throw new Error(resp.error || "Exam start failed");
      setActiveAttempt({
        attemptId: resp.attempt.id,
        examId: resp.exam.id,
        title: resp.exam.title,
        durationMinutes: resp.exam.durationMinutes,
        remainingSeconds: Math.max(10, resp.exam.durationMinutes) * 60,
        questions: resp.exam.questions,
        currentIndex: 0,
        answers: resp.attempt.answers || {},
        markedForReview: [],
        isSyncing: false,
        isSubmitting: false,
      });
    } catch (err: any) {
      if (err?.status === 403 && err?.data?.reason === "PAYMENT_REQUIRED") {
        try {
          const order = await api.createRazorpayOrder(authToken, examId);
          if (order.alreadyPurchased) {
            const retryResp = await api.startExam(authToken, examId);
            if (retryResp.attempt && retryResp.exam) {
              setActiveAttempt({
                attemptId: retryResp.attempt.id,
                examId: retryResp.exam.id,
                title: retryResp.exam.title,
                durationMinutes: retryResp.exam.durationMinutes,
                remainingSeconds: Math.max(10, retryResp.exam.durationMinutes) * 60,
                questions: retryResp.exam.questions,
                currentIndex: 0,
                answers: retryResp.attempt.answers || {},
                markedForReview: [],
                isSyncing: false,
                isSubmitting: false,
              });
              return;
            }
          }
          if (!order.orderId || !order.keyId) {
            throw new Error("Razorpay order could not be created.");
          }
          setActivePaymentOrder({
            examId: order.examId || examId,
            examTitle: order.examTitle || "Paid Mock Test",
            orderId: order.orderId,
            amount: Number(order.amount || 100),
            currency: order.currency || "INR",
            keyId: order.keyId,
            userName: order.userName,
            userEmail: order.userEmail,
          });
          return;
        } catch (payErr: any) {
          Alert.alert("Payment Error", payErr?.message || "Unable to open checkout.");
          return;
        }
      }
      Alert.alert("Cannot Start Exam", err?.message || "Please try again.");
    } finally {
      setAttemptStarting(false);
      setStartingExamId(null);
    }
  }, []);

  const confirmPaymentSuccess = useCallback(
    async (payload: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => {
      const activeTok = tokenRef.current;
      const currentOrder = activePaymentOrder;
      if (!activeTok || !currentOrder) return;
      setPaymentVerifying(true);
      try {
        await api.verifyRazorpayPayment(activeTok, payload);
        setActivePaymentOrder(null);
        setPaymentVerifying(false);
        void refreshExams(activeTok);
        void showLocalNotification({
          title: "Exam Unlocked!",
          body: `${currentOrder.examTitle} is now active. Starting exam...`,
          channelId: CHANNELS.EXAMS,
          tab: "exams",
        }).catch(() => {});
        await launchExamWithToken(activeTok, currentOrder.examId);
      } catch (err: any) {
        setPaymentVerifying(false);
        Alert.alert("Verification Failed", err?.message || "Please contact support if deducted.");
      }
    },
    [activePaymentOrder, launchExamWithToken, refreshExams],
  );

  const finishAuthenticatedSession = async (sessionToken: string, sessionUser: UserDto) => {
    const permResp = await api.fetchPermissions(sessionToken).catch(() => null);
    const perms = permResp?.permissions || [];
    await storage.saveSession(sessionToken, sessionUser, perms);
    setPendingMfaTicket(null);
    setAuthModalOpen(false);
    setToken(sessionToken);
    setUser(sessionUser);
    setPermissions(perms);
    void registerAndroidPushDevice(sessionToken).catch(() => {});

    const pendingExam = pendingExamIdRef.current;
    pendingExamIdRef.current = null;
    if (pendingExam) {
      await launchExamWithToken(sessionToken, pendingExam);
    }
  };

  const login = async (identifier: string, password: string) => {
    if (!identifier.trim() || !password) {
      setAuthError("Please enter email/phone and password.");
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const auth = await api.login(identifier, password);
      if (auth.mfaRequired && auth.mfaTicket) {
        setPendingMfaTicket(auth.mfaTicket);
        setAuthLoading(false);
        return;
      }
      if (!auth.token || !auth.user) {
        throw new Error(auth.error || "Invalid login response");
      }
      await finishAuthenticatedSession(auth.token, auth.user);
    } catch (err: any) {
      setAuthError(err?.message || "Unable to sign in.");
    } finally {
      setAuthLoading(false);
    }
  };

  const verifyMfaCode = async (code: string) => {
    if (!pendingMfaTicket || !code.trim()) {
      setAuthError("Please enter your 6-digit authenticator or backup code.");
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const auth = await api.verifyMfa(pendingMfaTicket, code);
      if (!auth.token || !auth.user) {
        throw new Error(auth.error || "MFA verification failed.");
      }
      await finishAuthenticatedSession(auth.token, auth.user);
    } catch (err: any) {
      setAuthError(err?.message || "Invalid verification code.");
    } finally {
      setAuthLoading(false);
    }
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    targetExam: string;
  }) => {
    if (
      !payload.name.trim() ||
      (!payload.email.trim() && !payload.phone.trim()) ||
      payload.password.length < 6
    ) {
      setAuthError("Name, email/phone, and password (min 6 chars) are required.");
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const auth = await api.register(payload);
      if (!auth.token || !auth.user) throw new Error("Registration failed.");
      await finishAuthenticatedSession(auth.token, auth.user);
      await showLocalNotification({
        title: `Welcome, ${auth.user.name}!`,
        body: "All 24 LIVE real-question Maharashtra mock exams are unlocked.",
        tab: "exams",
      });
    } catch (err: any) {
      setAuthError(err?.message || "Unable to create account.");
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = async () => {
    await api.logout(token);
    await storage.clearSession();
    clearAllCache();
    setToken(null);
    setUser(null);
    setPermissions([]);
    setActiveAttempt(null);
    setResults([]);
    setAnalytics(null);
    setNotifications([]);
    setUnreadCount(0);
    setAdminStats(null);
    setAdminUsers([]);
    setSelectedResultDetail(null);
    setActiveTab("home");
  };

  const startExam = async (examId: string) => {
    if (!token) {
      openAuthPrompt(examId);
      return;
    }
    await launchExamWithToken(token, examId);
  };

  const selectAnswer = (questionId: string, optionId: string) => {
    const current = activeAttemptRef.current;
    if (!current || !token) return;
    const nextAnswers = { ...current.answers };
    if (nextAnswers[questionId] === optionId) {
      delete nextAnswers[questionId];
    } else {
      nextAnswers[questionId] = optionId;
    }
    const chosen = nextAnswers[questionId] ?? null;
    setActiveAttempt({ ...current, answers: nextAnswers, isSyncing: true });

    api
      .syncAnswerDelta(token, {
        attemptId: current.attemptId,
        examId: current.examId,
        questionId,
        optionId: chosen,
        answeredCount: Object.keys(nextAnswers).length,
      })
      .finally(() => {
        setActiveAttempt((prev) => (prev ? { ...prev, isSyncing: false } : null));
      });
  };

  const toggleMarkForReview = (questionId: string) => {
    setActiveAttempt((prev) => {
      if (!prev) return null;
      const exists = prev.markedForReview.includes(questionId);
      return {
        ...prev,
        markedForReview: exists
          ? prev.markedForReview.filter((x) => x !== questionId)
          : [...prev.markedForReview, questionId],
      };
    });
  };

  const jumpToQuestion = (index: number) => {
    setActiveAttempt((prev) => {
      if (!prev || index < 0 || index >= prev.questions.length) return prev;
      return { ...prev, currentIndex: index };
    });
  };

  const openResultDetail = async (id: string) => {
    if (!token) return;
    setResultDetailLoading(true);
    try {
      const detail = await api.fetchResultDetail(token, id);
      setSelectedResultDetail(detail);
    } catch (err: any) {
      Alert.alert("Result Unavailable", err?.message || "Could not load details.");
    } finally {
      setResultDetailLoading(false);
    }
  };

  const requestOsNotificationPermission = async () => {
    const ok = await requestNotificationPermission();
    setNotifPermissionGranted(ok);
    void registerAndroidPushDevice(tokenRef.current).catch(() => {});
    return ok;
  };

  const sendDeviceTestNotification = async () => {
    const ok = await requestOsNotificationPermission();
    const title =
      language === "mr" ? "MahaExam चाचणी सूचना सक्रिय!" : "MahaExam Notification Test Active!";
    const body =
      language === "mr"
        ? "लाइव्ह परीक्षा, सरकारी भरती व निकाल सूचना आता तुमच्या डिव्हाइसवर त्वरित मिळतील."
        : "Instant alerts for LIVE exams, Govt Jobs, and scorecards are working on your device.";

    if (ok) {
      await showLocalNotification({ title, body, channelId: CHANNELS.EXAMS, tab: "notifications" });
    }
    if (token) {
      await api.triggerTestNotification(token, title, body).catch(() => {});
      await refreshNotifications();
    }
  };

  const installAppUpdate = async () => {
    if (!updateManifest?.apkUrl) return;
    setUpdateError(null);
    setDownloadProgress(0);
    try {
      await downloadAndInstallApk(updateManifest.apkUrl, (pct) => setDownloadProgress(pct));
      setDownloadProgress(null);
    } catch (err: any) {
      setDownloadProgress(null);
      setUpdateError(err?.message || "Download or installation failed.");
    }
  };

  return (
    <AppContext.Provider
      value={{
        booting,
        isLoggedIn: Boolean(token && user),
        authModalOpen,
        openAuthPrompt,
        closeAuthPrompt,
        authLoading,
        authError,
        pendingMfaTicket,
        clearAuthError,
        cancelMfa,
        verifyMfaCode,
        user,
        token,
        permissions,
        can,
        language,
        isMarathi: language === "mr",
        setLanguage: (lang) => {
          setLanguageState(lang);
          storage.setLanguage(lang);
        },
        themeMode,
        setThemeMode: (mode) => {
          setThemeModeState(mode);
          storage.setThemeMode(mode);
        },
        palette,
        reducedMotion,
        setReducedMotion: (val) => {
          setReducedMotionState(val);
          storage.setReducedMotion(val);
        },
        updateStudentProfile: async (fields) => {
          if (!token || !user) throw new Error("Please sign in first.");
          const result = await api.updateStudentProfile(token, fields);
          if (!result.success) throw new Error(result.error || "Profile update failed.");
          const updated = { ...user, ...fields };
          setUser(updated);
          await storage.saveSession(token, updated, permissions);
        },
        activeTab,
        setActiveTab,
        examsLoading,
        categories,
        exams,
        selectedCategory,
        setSelectedCategory,
        examSearchQuery,
        setExamSearchQuery,
        refreshExams,
        attemptStarting,
        startingExamId,
        activeAttempt,
        activePaymentOrder,
        paymentVerifying,
        closePaymentModal,
        confirmPaymentSuccess,
        startExam,
        selectAnswer,
        toggleMarkForReview,
        jumpToQuestion,
        submitActiveExam,
        exitAttemptWithoutSubmit: () => setActiveAttempt(null),
        resultsLoading,
        results,
        analytics,
        selectedResultDetail,
        resultDetailLoading,
        openResultDetail,
        closeResultDetail: () => setSelectedResultDetail(null),
        refreshResults,
        notificationsLoading,
        notifications,
        unreadCount,
        notifPermissionGranted,
        requestOsNotificationPermission,
        refreshNotifications,
        markNotificationRead: async (id) => {
          if (!token) return;
          await api.markNotificationRead(token, { id }).catch(() => {});
          await refreshNotifications();
        },
        markAllNotificationsRead: async () => {
          if (!token) return;
          await api.markNotificationRead(token, { markAll: true }).catch(() => {});
          await refreshNotifications();
        },
        sendDeviceTestNotification,
        jobs,
        blogs,
        installedVersion,
        updateManifest,
        checkingUpdate,
        downloadProgress,
        updateError,
        checkForUpdates,
        installAppUpdate,
        adminLoading,
        adminStats,
        adminUsers,
        refreshAdminConsole,
        updateUserRoleOrStatus: async (id, role, status) => {
          if (!token) return;
          await api.updateUserRoleOrStatus(token, { id, role, status });
          await refreshAdminConsole();
        },
        broadcastGlobalAlert: async (title, message) => {
          if (!token) return;
          await api.broadcastGlobalAlert(token, title, message);
          await refreshNotifications();
        },
        publishAppRelease: async (
          latestVersionCode,
          latestVersionName,
          forceUpdate,
          releaseNotes,
        ) => {
          if (!token) return;
          await api.publishAppRelease(token, {
            latestVersionCode,
            latestVersionName,
            forceUpdate,
            releaseNotes,
          });
          await checkForUpdates(true);
        },
        login,
        loginWithBiometric: async () => {
          setAuthError(null);
          if (!biometricEnrolled) {
            setAuthError(
              language === "mr"
                ? "या फोनवर फिंगरप्रिंट / फेस लॉक सेट नाही. फोन सेटिंग्जमध्ये जोडा."
                : "No fingerprint or screen lock biometric is enrolled on this device.",
            );
            return;
          }
          const saved = await getSavedBiometricCredential();
          if (!saved) {
            setAuthError(
              language === "mr"
                ? "बायोमेट्रिक पासकी अद्याप सक्रिय नाही. प्रथम पासवर्डने लॉगिन करून Profile > Biometric Passkey सुरू करा."
                : "No device passkey registered yet. Sign in once with password and enable Biometric Passkey in Profile.",
            );
            return;
          }
          setAuthLoading(true);
          try {
            const promptRes = await authenticateBiometric(
              language === "mr"
                ? `${saved.email || saved.userName} खात्यात लॉगिन करा`
                : `Sign in to ${saved.email || saved.userName}`,
            );
            if (!promptRes.ok) {
              if (promptRes.error !== "Cancelled") {
                setAuthError(promptRes.error || "Biometric verification failed.");
              }
              return;
            }
            const chal = await api.requestBiometricChallenge(saved.credentialId);
            const auth = await api.verifyBiometricLogin({
              credentialId: saved.credentialId,
              challenge: chal.challenge,
              deviceToken: saved.deviceToken,
            });
            if (!auth.token || !auth.user) {
              throw new Error(auth.error || "Biometric login failed");
            }
            await finishAuthenticatedSession(auth.token, auth.user);
          } catch (err: any) {
            const msg = err?.message || "Biometric sign-in failed.";
            if (
              msg.includes("not found") ||
              msg.includes("404") ||
              msg.includes("not registered")
            ) {
              await clearBiometricCredential();
              setBiometricPasskeyEmail(null);
            }
            setAuthError(msg);
          } finally {
            setAuthLoading(false);
          }
        },
        forgotPasswordRequest: async (identifier: string) => {
          if (!identifier.trim()) {
            throw new Error(
              language === "mr"
                ? "कृपया ईमेल किंवा मोबाईल क्रमांक टाका."
                : "Enter your email or mobile number.",
            );
          }
          return api.forgotPassword(identifier);
        },
        resetPasswordConfirm: async (identifier: string, otp: string, newPassword: string) => {
          return api.resetPassword(identifier, otp, newPassword);
        },
        biometricAvailable,
        biometricEnrolled,
        biometricLabelEn,
        biometricLabelMr,
        biometricPasskeyEmail,
        biometricAppLock,
        biometricLockPending,
        biometricBusy,
        enableBiometricPasskey: async () => {
          if (!token || !user) return false;
          if (!biometricEnrolled) {
            Alert.alert(
              language === "mr" ? "बायोमेट्रिक उपलब्ध नाही" : "Biometric Not Enrolled",
              language === "mr"
                ? "कृपया प्रथम फोन सेटिंग्जमध्ये Fingerprint किंवा Face Unlock जोडा."
                : "Please enroll Fingerprint or Face Unlock in your Android device settings first.",
            );
            return false;
          }
          setBiometricBusy(true);
          try {
            const promptRes = await authenticateBiometric(
              language === "mr"
                ? "MahaExam पासकी सक्रिय करण्यासाठी फिंगरप्रिंट स्कॅन करा"
                : "Verify biometric to register your device Passkey",
            );
            if (!promptRes.ok) return false;

            const { credentialId, deviceToken } = await createBiometricKeyMaterial();
            await api.registerBiometricPasskey(token, {
              credentialId,
              deviceToken,
              deviceName: "Android Device",
            });
            await saveBiometricCredential({
              credentialId,
              deviceToken,
              email: user.email || user.phone || user.name,
              userName: user.name,
              registeredAt: new Date().toISOString(),
            });
            setBiometricPasskeyEmail(user.email || user.phone || user.name);
            return true;
          } catch (err: any) {
            const st = Number(err?.status || 0);
            if (st === 401 || st === 403) {
              await storage.clearSession();
              setToken(null);
              setUser(null);
              setPermissions([]);
              Alert.alert(
                language === "mr" ? "सत्र कालबाह्य झाले" : "Session Expired",
                language === "mr"
                  ? "हे खाते कालबाह्य किंवा काढलेले आहे. कृपया सध्याच्या खात्यात पुन्हा लॉगिन करा."
                  : "Your previous session is no longer active. Please sign in again.",
              );
              openAuthPrompt();
              return false;
            }
            Alert.alert(
              "Passkey Setup Failed",
              err?.message || "Unable to register biometric passkey.",
            );
            return false;
          } finally {
            setBiometricBusy(false);
          }
        },
        disableBiometricPasskey: async () => {
          setBiometricBusy(true);
          try {
            const saved = await getSavedBiometricCredential();
            if (saved && token) {
              await api.removeBiometricPasskey(token, saved.credentialId).catch(() => {});
            }
            await clearBiometricCredential();
            setBiometricPasskeyEmail(null);
            setBiometricAppLockState(false);
            setBiometricLockPending(false);
          } finally {
            setBiometricBusy(false);
          }
        },
        toggleBiometricAppLock: async (enabled: boolean) => {
          if (!biometricEnrolled) {
            Alert.alert(
              language === "mr" ? "बायोमेट्रिक उपलब्ध नाही" : "Biometric Unavailable",
              language === "mr"
                ? "फोनवर बायोमेट्रिक लॉक सेट केलेले नाही."
                : "Enroll biometric unlock in Android Settings first.",
            );
            return;
          }
          const check = await authenticateBiometric(
            enabled
              ? language === "mr"
                ? "अ‍ॅप लॉक सुरू करण्यासाठी पडताळणी करा"
                : "Verify biometric to enable App Lock"
              : language === "mr"
                ? "अ‍ॅप लॉक बंद करण्यासाठी पडताळणी करा"
                : "Verify biometric to disable App Lock",
          );
          if (!check.ok) return;
          await setBiometricAppLock(enabled);
          setBiometricAppLockState(enabled);
        },
        unlockAppWithBiometric: async () => {
          setBiometricBusy(true);
          try {
            const res = await authenticateBiometric(
              language === "mr" ? "MahaExam अनलॉक करा" : "Unlock MahaExam",
            );
            if (res.ok) {
              setBiometricLockPending(false);
            }
          } finally {
            setBiometricBusy(false);
          }
        },
        register,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
