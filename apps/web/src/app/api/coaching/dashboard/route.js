import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getCoachingDashboard, getTeacherDashboard } from "@/lib/coaching-dashboard-service";
export async function GET(request) {
  const s = await getSessionFromRequest(request);
  if (!s || !["SUPER_ADMIN", "COACHING_ADMIN", "TEACHER"].includes(s.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const dashboard =
      s.role === "TEACHER" ? await getTeacherDashboard(s) : await getCoachingDashboard(s);
    return NextResponse.json(dashboard);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
