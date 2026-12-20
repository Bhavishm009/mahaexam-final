"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  GraduationCap,
  ArrowRight,
  Building2,
  LayoutDashboard,
  BookOpen,
  Download,
} from "lucide-react";
import { LinkSpinner } from "@/components/link-spinner";
import { useLanguage } from "@/components/language-provider";
import { useAuth } from "@/components/auth-provider";

/**
 * HeroCta — Hero call-to-action buttons with calm Sahyadri actions & Android APK download.
 */
export function HeroCta() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    setAuthReady(true);
  }, []);

  if (authReady && user) {
    const dashboardHref =
      user.role === "SUPER_ADMIN"
        ? "/admin"
        : user.role === "COACHING_ADMIN" || user.role === "TEACHER"
          ? "/coaching/dashboard"
          : "/student/dashboard";

    return (
      <div className="mt-8 flex min-h-[116px] flex-wrap items-center justify-center gap-3 sm:min-h-[58px] sm:gap-4">
        <Link
          href={dashboardHref}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#EA580C] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors duration-100 hover:bg-[#C2410C] sm:px-7 sm:py-4 sm:text-base"
        >
          <LayoutDashboard className="h-5 w-5" />
          <span>माझा डॅशबोर्ड (My Dashboard)</span>
          <LinkSpinner />
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/student/exams"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-[#1E3A8A] shadow-sm transition-colors duration-100 hover:bg-slate-100 sm:px-7 sm:py-4 sm:text-base dark:border-slate-700 dark:bg-[#111C33] dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <BookOpen className="h-5 w-5 text-[#1E3A8A] dark:text-blue-400" />
          <span>सर्व उपलब्ध परीक्षा (All Exams)</span>
        </Link>
        <a
          href="/downloads/mahaexam-latest.apk"
          download="MahaExam.apk"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#1E3A8A] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors duration-100 hover:bg-[#172554] sm:px-7 sm:py-4 sm:text-base"
        >
          <Download className="h-5 w-5" />
          <span>Android App (.apk)</span>
        </a>
      </div>
    );
  }

  return (
    <div className="mt-8 flex min-h-[116px] flex-wrap items-center justify-center gap-3 sm:min-h-[58px] sm:gap-4">
      <Link
        href="/exams"
        className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#EA580C] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors duration-100 hover:bg-[#C2410C] sm:px-7 sm:py-4 sm:text-base"
      >
        <GraduationCap className="h-5 w-5" />
        <span>{t.heroCtaMock}</span>
        <LinkSpinner />
        <ArrowRight className="h-4 w-4" />
      </Link>
      <a
        href="/downloads/mahaexam-latest.apk"
        download="MahaExam.apk"
        className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#1E3A8A] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors duration-100 hover:bg-[#172554] sm:px-7 sm:py-4 sm:text-base"
      >
        <Download className="h-5 w-5" />
        <span>Download Android App (.apk)</span>
      </a>
      <Link
        href="/coaching/register"
        className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-[#1E3A8A] shadow-sm transition-colors duration-100 hover:bg-slate-100 sm:px-7 sm:py-4 sm:text-base dark:border-slate-700 dark:bg-[#111C33] dark:text-slate-100 dark:hover:bg-slate-800"
      >
        <Building2 className="h-5 w-5 text-[#1E3A8A] dark:text-blue-400" />
        <span>{t.heroCtaCoaching}</span>
      </Link>
    </div>
  );
}
