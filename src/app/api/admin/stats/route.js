import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { adminStats } from "@/lib/admin-service";

async function guard(request) {
  const s = await getSessionFromRequest(request);
  if (!s || s.role !== "SUPER_ADMIN") {
    return null;
  }
  return s;
}
export async function GET(request) {
  if (!(await guard(request))) {
    return NextResponse.json({ error: "Super admin access required" }, { status: 403 });
  }
  return NextResponse.json(await adminStats());
}
