import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { runCompleteDatabaseSeed } from "@/lib/seed-service";

export async function POST(request) {
  try {
    const cronHeader = request.headers.get("x-cron-secret");
    const authHeader = request.headers.get("authorization");
    const expectedSecret = process.env.INTERNAL_CRON_SECRET?.trim() || "";

    let authorized = Boolean(
      expectedSecret &&
      (cronHeader === expectedSecret || authHeader === `Bearer ${expectedSecret}`),
    );

    if (!authorized) {
      const session = await getSessionFromRequest(request);
      if (session && session.role === "SUPER_ADMIN") {
        authorized = true;
      }
    }

    if (!authorized) {
      return NextResponse.json(
        { error: "Access Denied: Super Admin authentication required." },
        { status: 403 },
      );
    }

    const result = await runCompleteDatabaseSeed(prisma);
    return NextResponse.json({
      success: true,
      message: "Non-destructive database seed complete. Existing users and data preserved.",
      ...result,
    });
  } catch (error) {
    console.error("Database seed API error:", error);
    return NextResponse.json(
      { error: "Database seed failed", details: error.message },
      { status: 500 },
    );
  }
}
