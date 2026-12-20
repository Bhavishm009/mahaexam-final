import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const academies = await prisma.organization.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, slug: true, district: true },
      orderBy: { name: "asc" },
      take: 200,
    });
    return NextResponse.json({ academies });
  } catch {
    return NextResponse.json({ error: "Unable to load academies." }, { status: 500 });
  }
}
