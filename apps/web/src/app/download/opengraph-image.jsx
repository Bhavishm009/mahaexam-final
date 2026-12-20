import { createDynamicOgResponse, size, contentType } from "@/lib/og-template";
import release from "../../../public/downloads/version.json";

export const runtime = "nodejs";
export const alt = "MahaExam Android App (.apk) डाउनलोड करा — मोफत महाराष्ट्र स्पर्धा परीक्षा अ‍ॅप";
export { size, contentType };

export default async function Image() {
  const versionName = release?.latestVersionName || "1.7.2";
  const sizeMb = release?.fileSizeBytes
    ? `${(Number(release.fileSizeBytes) / (1024 * 1024)).toFixed(1)} MB`
    : "35 MB";

  return await createDynamicOgResponse({
    categoryBadge: `📱 अधिकृत Android App • v${versionName}`,
    badgeColor: "#38bdf8",
    badgeBg: "rgba(56, 189, 248, 0.16)",
    badgeBorder: "rgba(56, 189, 248, 0.35)",
    title: `MahaExam Android App (v${versionName}) डाउनलोड करा`,
    subtitle: "पोलीस भरती • तलाठी • MPSC • सरळसेवा • झटपट निकाल",
    description:
      "२५+ मोफत TCS/IBPS सराव परीक्षा, मराठी व इंग्रजी प्रश्नसंच, बायोमेट्रिक पासकी आणि ऑटो-अपडेट सुविधेसह अधिकृत Android APK.",
    accentGradient:
      "radial-gradient(circle at 12% 18%, rgba(249, 115, 22, 0.42), transparent 44%), radial-gradient(circle at 88% 82%, rgba(37, 99, 235, 0.55), transparent 48%)",
    stats: [
      { label: `v${versionName}`, sub: `अधिकृत APK (${sizeMb})`, color: "#38bdf8" },
      { label: "२५+ टेस्ट्स", sub: "१००% मोफत सराव", color: "#4ade80" },
      { label: "झटपट अलर्ट", sub: "भरती व ऑटो-अपडेट", color: "#fbbf24" },
    ],
    footerAction: "मोफत APK डाउनलोड करा ➔",
  });
}
