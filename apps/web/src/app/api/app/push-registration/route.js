import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.token !== "string" ||
    !/^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$/.test(body.token) ||
    body.platform !== "android" ||
    !Number.isSafeInteger(body.versionCode) ||
    body.versionCode < 1
  ) {
    return NextResponse.json({ error: "Invalid registration" }, { status: 400 });
  }
  await prisma.mobilePushDevice.upsert({
    where: { token: body.token },
    create: { token: body.token, platform: "android", versionCode: body.versionCode },
    update: { lastSeenAt: new Date(), versionCode: body.versionCode },
  });
  return NextResponse.json({ registered: true });
}

export async function GET() {
  return NextResponse.json(
    { projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID || null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
