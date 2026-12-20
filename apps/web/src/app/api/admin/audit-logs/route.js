import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(_request) {
  const s = await getSessionFromRequest();
  if (!s || !["COACHING_ADMIN", "SUPER_ADMIN"].includes(s.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const logs = await prisma.auditLog.findMany({
    where: s.role === "SUPER_ADMIN" ? {} : { organizationId: s.organizationId },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { name: true, email: true } } },
  });
  return NextResponse.json({ logs });
}
