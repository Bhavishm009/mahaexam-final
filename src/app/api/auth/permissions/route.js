import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getRoleCapabilities } from "@/lib/rbac";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const session = await getSessionFromRequest(request);
  if (!session?.sub) {
    return NextResponse.json(
      {
        authenticated: false,
        role: "GUEST",
        permissions: ["view:exams", "view:jobs", "view:blogs"],
        capabilities: {
          role: "GUEST",
          canAttemptExams: false,
          canManageUsers: false,
          canManageExams: false,
          canBroadcastNotifications: false,
          canManageBatches: false,
          canViewAdminConsole: false,
          canViewCoachingConsole: false,
        },
      },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      organizationId: true,
    },
  });

  if (!user || user.status === "SUSPENDED") {
    return NextResponse.json(
      { authenticated: false, error: "Account unavailable" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const capabilities = getRoleCapabilities(user.role);
  return NextResponse.json(
    {
      authenticated: true,
      user,
      ...capabilities,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
