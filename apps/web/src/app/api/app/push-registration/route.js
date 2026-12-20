import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";

const TOKEN_PATTERN =
  /^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$|^MahaInstall\[[A-Za-z0-9_-]{8,80}\]$/;
const INSTALL_KEY_PATTERN = /^MahaInstall\[[A-Za-z0-9_-]{8,80}\]$/;

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const rawToken = typeof body?.token === "string" ? body.token.trim() : "";
  const rawInstallKey = typeof body?.installKey === "string" ? body.installKey.trim() : "";

  if (
    !body ||
    !TOKEN_PATTERN.test(rawToken) ||
    body.platform !== "android" ||
    !Number.isSafeInteger(body.versionCode) ||
    body.versionCode < 1
  ) {
    return NextResponse.json({ error: "Invalid registration" }, { status: 400 });
  }

  const installKey = INSTALL_KEY_PATTERN.test(rawInstallKey)
    ? rawInstallKey
    : INSTALL_KEY_PATTERN.test(rawToken)
      ? rawToken
      : null;

  const session = await getSessionFromRequest(request).catch(() => null);
  const pushProvider = /^(Expo|Exponent)PushToken\[/.test(rawToken)
    ? "EXPO"
    : typeof body.pushProvider === "string" && body.pushProvider.trim()
      ? body.pushProvider.trim().slice(0, 24)
      : "INSTALL_SYNC";

  const sharedData = {
    token: rawToken,
    installKey,
    platform: "android",
    pushProvider,
    notificationsEnabled: Boolean(body.notificationsEnabled),
    deviceName:
      typeof body.deviceName === "string" && body.deviceName.trim()
        ? body.deviceName.trim().slice(0, 80)
        : null,
    versionName:
      typeof body.versionName === "string" && body.versionName.trim()
        ? body.versionName.trim().slice(0, 24)
        : null,
    versionCode: body.versionCode,
    lastSeenAt: new Date(),
  };

  let existingByKey = null;
  if (installKey) {
    existingByKey = await prisma.mobilePushDevice
      .findUnique({ where: { installKey }, select: { id: true, userId: true } })
      .catch(() => null);
  }
  if (!existingByKey) {
    existingByKey = await prisma.mobilePushDevice
      .findUnique({ where: { token: rawToken }, select: { id: true, userId: true } })
      .catch(() => null);
  }

  const resolvedUserId = session?.sub || existingByKey?.userId || null;

  const saved = existingByKey
    ? await prisma.mobilePushDevice.update({
        where: { id: existingByKey.id },
        data: { ...sharedData, userId: resolvedUserId },
      })
    : await prisma.mobilePushDevice.create({
        data: { ...sharedData, userId: resolvedUserId },
      });

  return NextResponse.json({
    registered: true,
    id: saved.id,
    key: saved.token,
    installKey: saved.installKey,
    pushProvider: saved.pushProvider,
    userId: saved.userId,
  });
}

export async function GET() {
  return NextResponse.json(
    { projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID || null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
