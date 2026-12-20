import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { validateDraft } from "@/lib/exam-draft-service";
export async function GET(request, { params }) {
  const s = await getSessionFromRequest();
  if (!s || !["SUPER_ADMIN", "COACHING_ADMIN", "TEACHER"].includes(s.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json(await validateDraft((await params).id, s));
}
