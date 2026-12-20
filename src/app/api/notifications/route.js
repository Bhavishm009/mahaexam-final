import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/result-service";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const session = await getSessionFromRequest(request);
  if (!session || !session.sub) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  const isSuperAdmin = session.role === "SUPER_ADMIN";
  const notifications = await getNotifications(session.sub, isSuperAdmin);
  const unreadCount = notifications.filter((n) => !n.readAt).length;
  return NextResponse.json(
    {
      notifications,
      unreadCount,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PATCH(request) {
  const session = await getSessionFromRequest(request);
  if (!session?.sub) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  if (body.markAll) {
    await markAllNotificationsRead(session.sub);
  } else if (body.id) {
    await markNotificationRead(body.id, session.sub);
  }
  return NextResponse.json({ success: true });
}

export async function POST(request) {
  const session = await getSessionFromRequest(request);
  if (!session?.sub) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));

  // Allow any user to send themselves a test reminder, or SUPER_ADMIN to broadcast
  if (body.action === "test") {
    const notif = await prisma.notification.create({
      data: {
        userId: session.sub,
        studentId: session.sub,
        title: body.title || "MahaExam Notification Test",
        message:
          body.message ||
          "Notifications are active on your device. You will receive instant updates for live exams and jobs.",
        type: "SYSTEM",
        data: { source: "device_test", route: "exams" },
      },
    });
    return NextResponse.json({ success: true, notification: notif });
  }

  if (session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true },
    take: 500,
  });

  if (users.length > 0) {
    await prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        studentId: u.id,
        title: body.title || "MahaExam Alert",
        message: body.message || "New mock exam and updates are now live!",
        type: body.type || "SYSTEM",
        data: body.data || { route: "exams" },
      })),
    });
  }

  return NextResponse.json({ success: true, notifiedUsers: users.length });
}
