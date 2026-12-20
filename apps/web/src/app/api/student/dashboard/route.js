import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getStudentDashboard } from "@/lib/student-dashboard-service";
export async function GET(request) {
  const s = await getSessionFromRequest(request);
  if (!s || !["STUDENT", "SUPER_ADMIN", "COACHING_ADMIN", "TEACHER"].includes(s.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    return NextResponse.json(await getStudentDashboard(s.sub));
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
