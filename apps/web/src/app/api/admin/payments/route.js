import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { listPayments } from "@/lib/admin-service";
export async function GET() {
  const s = await getSessionFromRequest();
  if (!s || s.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json({ payments: await listPayments() });
}
