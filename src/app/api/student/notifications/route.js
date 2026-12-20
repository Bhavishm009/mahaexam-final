import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const s = await getSessionFromRequest(request);
  if (!s || !s.sub) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  const notifications = await prisma.notification.findMany({
    where: { OR: [{ studentId: s.sub }, { userId: s.sub }] },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const isSuperAdmin = s.role === "SUPER_ADMIN";
  const safeList = isSuperAdmin
    ? notifications
    : notifications.filter((n) => {
        const titleLower = (n.title || "").toLowerCase();
        const msgLower = (n.message || "").toLowerCase();
        return !(
          titleLower.includes("database") ||
          msgLower.includes("database") ||
          titleLower.includes("failover") ||
          msgLower.includes("failover")
        );
      });

  return NextResponse.json({
    notifications: safeList,
    unreadCount: safeList.filter((n) => !n.readAt).length,
  });
}

export async function POST(request) {
  const s = await getSessionFromRequest(request);
  if (!s?.sub) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  if (body.markAll) {
    await prisma.notification.updateMany({
      where: { OR: [{ studentId: s.sub }, { userId: s.sub }], readAt: null },
      data: { readAt: new Date() },
    });
  } else if (body.id) {
    await prisma.notification.updateMany({
      where: { id: body.id, OR: [{ studentId: s.sub }, { userId: s.sub }] },
      data: { readAt: new Date() },
    });
  }
  return NextResponse.json({ success: true });
}
