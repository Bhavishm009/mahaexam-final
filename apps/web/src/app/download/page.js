import release from "../../../public/downloads/version.json";
import Link from "next/link";
import { Download, Smartphone } from "lucide-react";

export const metadata = {
  title: "Download MahaExam for Android",
  description: "Get the latest MahaExam Android APK and view installation steps.",
};

export const dynamic = "force-dynamic";

export default function DownloadPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:py-20">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9 dark:border-slate-800 dark:bg-slate-900">
        <Smartphone className="mb-4 h-9 w-9 text-blue-600 dark:text-blue-400" />
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          Download MahaExam for Android
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Version {release.latestVersionName}
        </p>
        <a
          href="/downloads/mahaexam-latest.apk"
          download="MahaExam.apk"
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-blue-900 px-6 py-3 font-bold text-white hover:bg-blue-950"
        >
          <Download className="h-5 w-5" /> Download APK
        </a>
        <h2 className="mt-8 text-xl font-bold text-slate-900 dark:text-white">
          Install on Android
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-slate-700 dark:text-slate-300">
          <li>Download the APK on your Android device.</li>
          <li>
            Open MahaExam.apk from your downloads and follow the Android installation prompts.
          </li>
          <li>
            Open MahaExam after installation. Check App Updates in the menu for newer releases.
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
