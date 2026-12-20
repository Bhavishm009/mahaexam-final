import { NextResponse } from "next/server";
import { announceRelease } from "@/lib/release-announcement";
import manifest from "../../../../../public/downloads/version.json";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await announceRelease(manifest));
  } catch {
    return NextResponse.json({ error: "Release announcement unavailable" }, { status: 503 });
  }
}
