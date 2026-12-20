import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { createDraft } from "@/lib/exam-draft-service";

export async function POST() {
  const s = await getSessionFromRequest();
  if (!s || !["SUPER_ADMIN", "COACHING_ADMIN", "TEACHER"].includes(s.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json({ draft: await createDraft(s) }, { status: 201 });
}
