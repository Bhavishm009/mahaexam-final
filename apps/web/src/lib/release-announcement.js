import { prisma } from "@/lib/db";
import { sendAndroidReleasePush } from "@/lib/android-release-push";
import { sendWebPushNotification } from "@/lib/push-notification-service";

export async function announceRelease(manifest) {
  const code = Number(manifest.latestVersionCode);
  if (!Number.isSafeInteger(code) || code < 1) return { skipped: true };
  const existing = await prisma.mobileReleaseAnnouncement.findUnique({
    where: { versionCode: code },
  });
  if (existing?.androidComplete && existing?.browserComplete) return { skipped: true };
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + 15 * 60 * 1000);
  await prisma.mobileReleaseAnnouncement.upsert({
    where: { versionCode: code },
    create: { versionCode: code, leaseUntil: new Date(0) },
    update: {},
  });
  const claimed = await prisma.mobileReleaseAnnouncement.updateMany({
    where: {
      versionCode: code,
      leaseUntil: { lte: now },
      OR: [{ androidComplete: false }, { browserComplete: false }],
    },
    data: { leaseUntil },
  });
  if (!claimed.count) return { skipped: true };
  const state = await prisma.mobileReleaseAnnouncement.findUnique({ where: { versionCode: code } });
  const result = {};
  let androidComplete = state.androidComplete;
  let browserComplete = state.browserComplete;
  try {
    if (!androidComplete) {
      try {
        result.android = await sendAndroidReleasePush(
          code,
          manifest.latestVersionName,
          manifest.releaseNotes,
        );
        androidComplete = result.android.failed === 0;
      } catch {
        result.android = { failed: true };
      }
    }
    if (!browserComplete) {
      result.browser = await sendWebPushNotification({
        title: "MahaExam update available",
        body: manifest.releaseNotes || "A new Android version is ready.",
        url: "/download",
      });
      browserComplete =
        result.browser.success &&
        (result.browser.failCount || 0) === 0 &&
        (!(result.browser.totalTargeted > 0) || result.browser.sentCount > 0);
    }
    return result;
  } finally {
    await prisma.mobileReleaseAnnouncement.update({
      where: { versionCode: code },
      data: { androidComplete, browserComplete, leaseUntil: new Date(0) },
    });
  }
}
