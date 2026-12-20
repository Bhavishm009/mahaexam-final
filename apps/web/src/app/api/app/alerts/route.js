import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { cacheGetOrSet } from "@/lib/redis";

export async function GET() {
  try {
    const { data } = await cacheGetOrSet("platform_broadcasts_v1", 30, async () => {
      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const alerts = await prisma.platformBroadcast.findMany({
        where: { createdAt: { gte: since } },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: {
          id: true,
          title: true,
          body: true,
          url: true,
          target: true,
          createdAt: true,
        },
      });
      return { alerts };
    });

    return NextResponse.json(
      { alerts: data?.alerts || [] },
      { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } },
    );
  } catch (error) {
    console.error("App alerts error:", error);
    return NextResponse.json({ alerts: [] });
  }
}
