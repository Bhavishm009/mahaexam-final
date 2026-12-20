import release from "../../../public/downloads/version.json";
import Link from "next/link";
import { CheckCircle2, Download, ShieldCheck, Smartphone } from "lucide-react";
import { getBaseUrl } from "@/lib/base-url";
import { getSeoForRoute } from "@/lib/seo-service";

export async function generateMetadata() {
  return await getSeoForRoute("/download", {
    title: `Download MahaExam v${release.latestVersionName} Android APK — मोफत सराव परीक्षा अ‍ॅप`,
    description:
      "MahaExam अधिकृत Android App (.apk) डाउनलोड करा. पोलीस भरती, तलाठी, MPSC व सरळसेवा २५+ मोफत मॉक टेस्ट्स, झटपट निकाल आणि बायोमेट्रिक लॉगिन.",
  });
}

export const dynamic = "force-dynamic";

export default function DownloadPage() {
  const baseUrl = getBaseUrl();
  const sizeMb = release.fileSizeBytes
    ? (Number(release.fileSizeBytes) / (1024 * 1024)).toFixed(1)
    : "35.0";

  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "MahaExam — Maharashtra Competitive Exam Portal",
    operatingSystem: "ANDROID",
    applicationCategory: "EducationalApplication",
    softwareVersion: release.latestVersionName,
    fileSize: `${sizeMb}MB`,
    downloadUrl: `${baseUrl}/downloads/mahaexam-latest.apk`,
    installUrl: `${baseUrl}/download`,
    url: `${baseUrl}/download`,
    inLanguage: ["mr", "en"],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    publisher: {
      "@type": "Organization",
      name: "MahaExam",
      url: baseUrl,
    },
  };

  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }}
      />
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4">
          <Smartphone className="h-9 w-9 text-blue-600 dark:text-blue-400" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Verified Release · {sizeMb} MB
          </span>
        </div>
        <h1 className="mt-4 text-3xl font-extrabold text-slate-900 dark:text-white">
          Download MahaExam for Android
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Version {release.latestVersionName} (Build {release.latestVersionCode}) · २५+ मोफत
          TCS/IBPS मॉक टेस्ट्स
        </p>
        <a
          href="/downloads/mahaexam-latest.apk"
          download="MahaExam.apk"
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-blue-900 px-6 py-3 font-bold text-white hover:bg-blue-950"
        >
          <Download className="h-5 w-5" /> Download APK (v{release.latestVersionName})
        </a>

        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {[
            "२५+ मोफत पोलीस भरती, तलाठी व MPSC पेपर्स",
            "मराठी व English द्विभाषिक प्रश्नसंच",
            "झटपट निकाल, रँक व सविस्तर स्पष्टीकरण",
            "बायोमेट्रिक पासकी आणि ऑटो-अपडेट अलर्ट्स",
          ].map((item) => (
            <div
              key={item}
              className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <h2 className="mt-8 text-xl font-bold text-slate-900 dark:text-white">
          Install on Android (इन्स्टॉल कसे करावे)
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-slate-700 dark:text-slate-300">
          <li>Download the APK on your Android device.</li>
          <li>
            Open MahaExam.apk from your downloads and allow installation if Android prompts you.
          </li>
          <li>
            Open MahaExam after installation. Updates appear automatically on the home screen.
          </li>
        </ol>
        <Link
          href="/"
          className="mt-8 inline-block text-sm font-bold text-blue-700 dark:text-blue-300"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
