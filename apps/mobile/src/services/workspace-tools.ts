import {
  Activity,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardList,
  CreditCard,
  Database,
  FileText,
  Globe,
  Layers3,
  Link,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react-native";

export type ToolKey =
  | "blogs"
  | "jobs"
  | "users"
  | "organizations"
  | "globalExams"
  | "questions"
  | "analytics"
  | "payments"
  | "finance"
  | "plans"
  | "seo"
  | "logs"
  | "releases"
  | "students"
  | "teachers"
  | "batches"
  | "invites"
  | "exams"
  | "results";

export const toolLabels: Record<ToolKey, [string, string]> = {
  blogs: ["Blogs", "अभ्यास लेख"],
  jobs: ["Job alerts", "भरती जाहिराती"],
  users: ["Users", "वापरकर्ते"],
  organizations: ["Academies", "अकॅडेमी"],
  globalExams: ["Global exams", "जागतिक परीक्षा"],
  questions: ["Questions", "प्रश्नसंच"],
  analytics: ["Analytics", "विश्लेषण"],
  payments: ["Payments", "पेमेंट्स"],
  finance: ["Finance", "आर्थिक माहिती"],
  plans: ["Plans", "योजना"],
  seo: ["SEO", "SEO"],
  logs: ["Activity logs", "नोंदी"],
  releases: ["App releases", "अ‍ॅप आवृत्त्या"],
  students: ["Students", "विद्यार्थी"],
  teachers: ["Teachers", "शिक्षक"],
  batches: ["Batches", "बॅचेस"],
  invites: ["Invitations", "आमंत्रणे"],
  exams: ["Academy exams", "अकॅडेमी परीक्षा"],
  results: ["Results", "निकाल"],
};

export function toolsForRole(role?: string): ToolKey[] {
  if (role === "SUPER_ADMIN" || role === "ADMIN") {
    return [
      "blogs",
      "jobs",
      "users",
      "organizations",
      "globalExams",
      "questions",
      "analytics",
      "payments",
      "finance",
      "plans",
      "seo",
      "logs",
      "releases",
    ];
  }
  if (role === "COACHING_ADMIN") {
    return [
      "students",
      "teachers",
      "batches",
      "invites",
      "exams",
      "questions",
      "results",
      "analytics",
      "finance",
    ];
  }
  if (role === "TEACHER") return ["batches", "exams", "questions", "results", "analytics"];
  return [];
}

export const toolIcons = {
  blogs: FileText,
  jobs: Briefcase,
  users: Users,
  organizations: Building2,
  globalExams: BookOpen,
  questions: Database,
  analytics: BarChart3,
  payments: CreditCard,
  finance: Wallet,
  plans: Settings,
  seo: Globe,
  logs: Activity,
  releases: ShieldCheck,
  students: Users,
  teachers: UserCheck,
  batches: Layers3,
  invites: Link,
  exams: ClipboardList,
  results: BarChart3,
} satisfies Record<ToolKey, typeof FileText>;
