export interface UserDto {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  role: string;
  status: string;
  organizationId?: string | null;
  preferredLanguage?: string | null;
  profilePhoto?: string | null;
  hasAcademy?: boolean;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  mfaRequired?: boolean;
  mfaTicket?: string;
  user?: UserDto;
  error?: string;
}

export interface PermissionsResponse {
  authenticated: boolean;
  role: string;
  permissions: string[];
  user?: UserDto;
}

export interface ExamCategoryDto {
  id: string;
  slug: string;
  name: string;
  nameMr: string;
  titleEn: string;
  titleMr: string;
  descriptionEn: string;
  descriptionMr: string;
  examCount: number;
}

export interface ExamItemDto {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  examType: string;
  language: string;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  negativeMarks: number;
  passingScore?: number | null;
  isFree: boolean;
  price: number;
  isPurchased?: boolean;
  status: string;
  categorySlug: string;
  categoryName: string;
  categoryNameMr: string;
}

export interface RazorpayOrderDto {
  alreadyPurchased?: boolean;
  orderId?: string;
  amount?: number;
  currency?: string;
  keyId?: string;
  paymentOrderId?: string;
  examId?: string;
  examTitle?: string;
  userName?: string;
  userEmail?: string;
}

export interface RazorpayVerifyPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface QuestionOptionDto {
  id: string;
  text: string;
  textMr: string;
  optionText?: string;
  optionTextMr?: string;
  order: number;
  isCorrect?: boolean | null;
}

export interface ExamQuestionDto {
  id: string;
  order: number;
  text: string;
  textMr: string;
  questionText?: string;
  questionTextMr?: string;
  explanation?: string | null;
  explanationMr?: string | null;
  marks: number;
  negativeMarks: number;
  options: QuestionOptionDto[];
}

export interface StartExamResponse {
  success: boolean;
  resumed?: boolean;
  attempt?: {
    id: string;
    startedAt: string;
    answers: Record<string, string>;
  };
  exam?: {
    id: string;
    slug: string;
    title: string;
    durationMinutes: number;
    totalMarks: number;
    totalQuestions: number;
    negativeMarks: number;
    questions: ExamQuestionDto[];
  };
  error?: string;
}

export interface ResultSummaryDto {
  id: string;
  attemptId: string;
  resultId: string;
  examId: string;
  exam: {
    id: string;
    title: string;
    totalQuestions: number;
    totalMarks: number;
    durationMinutes: number;
    examType?: string | null;
  };
  score: number;
  totalMarks: number;
  percentage: number;
  correct: number;
  wrong: number;
  unanswered: number;
  passed: boolean;
  rank?: number | null;
  percentile?: number | null;
  evaluatedAt: string;
}

export interface ReviewedQuestionDto {
  id: string;
  order: number;
  subjectName: string;
  questionText: string;
  questionTextMr: string;
  selectedOptionId?: string | null;
  correctOptionId?: string | null;
  isCorrect?: boolean | null;
  isAnswered: boolean;
  explanation?: string | null;
  explanationMr?: string | null;
  options: QuestionOptionDto[];
}

export interface ResultDetailResponse {
  result?: {
    id: string;
    attemptId: string;
    examId: string;
    exam: {
      id: string;
      title: string;
      totalQuestions: number;
      totalMarks: number;
    };
    obtainedMarks: number;
    totalMarks: number;
    percentage: number;
    correctCount: number;
    wrongCount: number;
    unansweredCount: number;
    passed: boolean;
    rank?: number | null;
    percentile?: number | null;
    subjectResults: Array<{
      id: string;
      subjectId: string;
      subjectName: string;
      totalQuestions: number;
      correct: number;
      wrong: number;
      score: number;
      percentage: number;
      accuracy: number;
    }>;
  };
  answersLocked: boolean;
  questions: ReviewedQuestionDto[];
}

export interface AnalyticsResponse {
  results: Array<{
    id: string;
    title: string;
    percentage: number;
    rank?: number | null;
    evaluatedAt: string;
  }>;
  subjects: Array<{
    name: string;
    attempts: number;
    obtained: number;
    total: number;
    correct: number;
    wrong: number;
    percentage: number;
    accuracy: number;
  }>;
}

export interface NotificationDto {
  id: string;
  title: string;
  message: string;
  type: string;
  readAt?: string | null;
  createdAt: string;
  examId?: string | null;
  data?: Record<string, unknown> | null;
}

export interface JobAlertDto {
  id: string;
  slug: string;
  department: string;
  departmentMr?: string | null;
  title: string;
  titleMr?: string | null;
  vacancies: string;
  qualification: string;
  qualificationMr?: string | null;
  lastDate: string;
  status: string;
  officialUrl?: string | null;
  notificationPdf?: string | null;
  selectionProcess?: string | null;
  description: string;
  descriptionMr?: string | null;
  salaryRange?: string | null;
  ageLimit?: string | null;
}

export interface BlogPostDto {
  id: string;
  slug: string;
  title: string;
  titleMr?: string | null;
  excerpt?: string | null;
  content: string;
  contentMr?: string | null;
  category: string;
  authorName?: string | null;
  createdAt: string;
}

export interface AppVersionManifestDto {
  appId: string;
  latestVersionCode: number;
  latestVersionName: string;
  minSupportedVersionCode: number;
  forceUpdate: boolean;
  updateAvailable: boolean;
  apkUrl: string;
  releaseNotes: string;
  releaseNotesMr: string;
  fileSizeBytes: number;
  publishedAt: string;
}

export interface AdminStatsDto {
  organizations: number;
  users: number;
  students: number;
  exams: number;
  results: number;
  activeExamAttempts: number;
  onlineUsers: number;
}
