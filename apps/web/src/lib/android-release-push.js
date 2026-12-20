import { prisma } from "@/lib/db";

export async function sendAndroidReleasePush(versionCode, versionName, notes) {
  const devices = await prisma.mobilePushDevice.findMany({
    where: { versionCode: { lt: versionCode }, notifiedVersionCode: { lt: versionCode } },
    select: { token: true },
  });
  let accepted = 0;
  let failed = 0;
  for (let i = 0; i < devices.length; i += 100) {
    const batch = devices.slice(i, i + 100);
    try {
      const response = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(
          batch.map(({ token }) => ({
            to: token,
            title: "MahaExam update available",
            body: notes || "Version " + versionName + " is ready to download.",
            sound: "default",
            channelId: "mahaexam_updates",
            data: { tab: "updates", versionName },
          })),
        ),
      });
      if (!response.ok) throw new Error("Push delivery request failed");
      const result = await response.json();
      const tickets = Array.isArray(result.data) ? result.data : [];
      const acceptedTokens = batch
        .filter((_, index) => tickets[index]?.status === "ok")
        .map((d) => d.token);
      const expired = batch
        .filter((_, index) => tickets[index]?.details?.error === "DeviceNotRegistered")
        .map((d) => d.token);
      if (acceptedTokens.length) {
        await prisma.mobilePushDevice.updateMany({
          where: { token: { in: acceptedTokens } },
          data: { notifiedVersionCode: versionCode },
        });
      }
      if (expired.length)
        await prisma.mobilePushDevice.deleteMany({ where: { token: { in: expired } } });
      accepted += acceptedTokens.length;
      failed += batch.length - acceptedTokens.length - expired.length;
    } catch {
      failed += batch.length;
    }
  }
  return { targeted: devices.length, accepted, failed };
}
