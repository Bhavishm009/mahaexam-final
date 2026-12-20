import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redisDel } from "@/lib/redis";
import { sendWebPushNotification } from "@/lib/push-notification-service";

async function sendExpoPushToAndroidDevices({ title, body, url, targetUserId }) {
  const where = {
    OR: [
      { token: { startsWith: "ExpoPushToken[" } },
      { token: { startsWith: "ExponentPushToken[" } },
    ],
    ...(targetUserId ? { userId: targetUserId } : {}),
  };
  const devices = await prisma.mobilePushDevice
    .findMany({ where, select: { token: true } })
    .catch(() => []);

  if (!devices.length) return { targeted: 0, accepted: 0, failed: 0 };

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
            title,
            body,
            sound: "default",
            channelId: "mahaexam_exams",
            data: { url, tab: "notifications" },
          })),
        ),
      });
      if (!response.ok) throw new Error("Expo push failed");
      const result = await response.json();
      const tickets = Array.isArray(result.data) ? result.data : [];
      accepted += tickets.filter((t) => t?.status === "ok").length;
      failed += batch.length - tickets.filter((t) => t?.status === "ok").length;
    } catch {
      failed += batch.length;
    }
  }
  return { targeted: devices.length, accepted, failed };
}

export async function GET(request) {
  try {
    const session = await getSessionFromRequest(request);

    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized: Super Admin access required" },
        { status: 403 },
      );
    }

    const [
      activeSubscriptions,
      totalSubscriptions,
      studentSubscriptions,
      androidDevices,
      androidNotifEnabled,
      expoPushDevices,
      linkedAndroidUsers,
      recentAndroidDevices,
    ] = await Promise.all([
      prisma.pushSubscription.count({ where: { isActive: true } }),
      prisma.pushSubscription.count(),
      prisma.pushSubscription.count({
        where: { isActive: true, user: { role: "STUDENT" } },
      }),
      prisma.mobilePushDevice.count(),
      prisma.mobilePushDevice.count({ where: { notificationsEnabled: true } }),
      prisma.mobilePushDevice.count({ where: { pushProvider: "EXPO" } }),
      prisma.mobilePushDevice.count({ where: { userId: { not: null } } }),
      prisma.mobilePushDevice.findMany({
        orderBy: { lastSeenAt: "desc" },
        take: 15,
        select: {
          id: true,
          token: true,
          pushProvider: true,
          notificationsEnabled: true,
          deviceName: true,
          versionName: true,
          versionCode: true,
          lastSeenAt: true,
          user: { select: { name: true, email: true, role: true } },
        },
      }),
    ]);

    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";

    return NextResponse.json({
      success: true,
      stats: {
        activeSubscriptions,
        totalSubscriptions,
        studentSubscriptions,
        androidDevices,
        androidNotifEnabled,
        expoPushDevices,
        linkedAndroidUsers,
        recentAndroidDevices,
        vapidConfigured: Boolean(process.env.VAPID_PRIVATE_KEY),
        vapidPublicKey,
      },
    });
  } catch (error) {
    console.error("Admin push stats error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load push stats" },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  try {
    const session = await getSessionFromRequest(request);

    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized: Super Admin access required" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const {
      title = "MahaExam Official Alert",
      body: messageBody = "नवीन परीक्षा व सराव चाचण्या उपलब्ध आहेत!",
      url = "/student/exams",
      target = "all", // "all" | "me" | "students"
      broadcastInApp = true,
    } = body;

    if (!title?.trim() || !messageBody?.trim()) {
      return NextResponse.json(
        { error: "Notification title and body are required" },
        { status: 400 },
      );
    }

    let targetUserId = null;
    if (target === "me") {
      targetUserId = session.sub;
    }

    const [pushResult, expoResult] = await Promise.all([
      sendWebPushNotification({
        title: title.trim(),
        body: messageBody.trim(),
        url: url.trim() || "/student/exams",
        userId: targetUserId,
      }),
      sendExpoPushToAndroidDevices({
        title: title.trim(),
        body: messageBody.trim(),
        url: url.trim() || "/student/exams",
        targetUserId,
      }),
    ]);

    if (target !== "me") {
      await prisma.platformBroadcast
        .create({
          data: {
            title: title.trim(),
            body: messageBody.trim(),
            url: url.trim() || "/exams",
            target,
            createdById: session.sub,
          },
        })
        .catch(() => {});
      await redisDel("platform_broadcasts_v1").catch(() => {});
    }

    let inAppCreatedCount = 0;
    if (broadcastInApp) {
      if (target === "me") {
        await prisma.notification.create({
          data: {
            userId: session.sub,
            title: title.trim(),
            message: messageBody.trim(),
            type: "SYSTEM",
            data: { url: url.trim() || "/student/exams" },
          },
        });
        inAppCreatedCount = 1;
      } else {
        const targetUsers = await prisma.user.findMany({
          where: {
            status: "ACTIVE",
            ...(target === "students" ? { role: "STUDENT" } : {}),
          },
          select: { id: true },
          take: 500,
        });

        if (targetUsers.length > 0) {
          await prisma.notification.createMany({
            data: targetUsers.map((u) => ({
              userId: u.id,
              studentId: u.id,
              title: title.trim(),
              message: messageBody.trim(),
              type: "SYSTEM",
              data: { url: url.trim() || "/student/exams" },
            })),
            skipDuplicates: true,
          });
          inAppCreatedCount = targetUsers.length;
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Broadcast queued: ${pushResult.sentCount || 0} web push, ${expoResult.accepted || 0} Expo push, ${inAppCreatedCount} in-app alerts.`,
      pushResult,
      expoResult,
      inAppCreatedCount,
    });
  } catch (error) {
    console.error("Admin send push notification error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to broadcast push notification" },
      { status: 500 },
    );
  }
}
