import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { listStudentAvailableExams } from "@/lib/exam-access-service";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const s = await getSessionFromRequest(request);
  let userId = s?.sub || null;

  if (!userId) {
    try {
      const nextAuthSession = await auth();
      userId = nextAuthSession?.user?.id || null;
    } catch {}
  }

  const exams = await listStudentAvailableExams(userId);
  return NextResponse.json({ exams });
}
