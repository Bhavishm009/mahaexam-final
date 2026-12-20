import { ShieldCheck } from "lucide-react";
import { translations } from "@/lib/translations";

export function HeroTitle() {
  const t = translations.mr;

  return (
    <>
      <div className="inline-flex min-h-[28px] items-center gap-2 rounded-full border border-[#1E3A8A]/20 bg-[#EFF6FF] px-4 py-1.5 text-xs font-bold text-[#1E3A8A] shadow-sm dark:border-blue-800/60 dark:bg-[#111C33] dark:text-blue-300">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
        <span className="font-bold tracking-wide">{t.heroBadge}</span>
      </div>

      <h1 className="mx-auto mt-6 min-h-[96px] max-w-4xl text-3xl font-black leading-[1.2] tracking-tight text-slate-900 sm:min-h-[120px] sm:text-balance sm:text-5xl lg:text-6xl dark:text-slate-50">
        {t.heroTitlePrefix}{" "}
        <span className="bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#EA580C] bg-clip-text text-transparent dark:from-blue-400 dark:via-sky-300 dark:to-orange-400">
          {t.heroTitleHighlight}
        </span>
      </h1>

      <p className="mx-auto mt-5 min-h-[54px] max-w-2xl text-sm leading-relaxed text-slate-600 sm:min-h-[56px] sm:text-balance sm:text-lg dark:text-slate-300">
        {t.heroSubtitle}
      </p>
    </>
  );
}
