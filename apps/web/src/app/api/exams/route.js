import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { EXAM_CATEGORIES, getCategorySlugFromExam } from "@/lib/exam-category-helper";
import { cacheGetOrSet } from "@/lib/redis";
import { getSessionFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

const loadCatalogWithNextCache = unstable_cache(
  async () => {
    const exams = await prisma.exam.findMany({
      where: {
        status: { in: ["LIVE", "SCHEDULED"] },
      },
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        examType: true,
        language: true,
        durationMinutes: true,
        totalQuestions: true,
        totalMarks: true,
        negativeMarks: true,
        passingScore: true,
        isFree: true,
        price: true,
        status: true,
        visibilityMode: true,
        _count: { select: { questions: true } },
      },
    });

    return exams.map((exam) => {
      const categorySlug = getCategorySlugFromExam(exam);
      const categoryObj = EXAM_CATEGORIES.find((c) => c.slug === categorySlug);
      return {
        id: exam.id,
        slug: exam.slug,
        title: exam.title,
        description: exam.description,
        examType: exam.examType,
        language: exam.language,
        durationMinutes: exam.durationMinutes,
        totalQuestions: exam._count?.questions || exam.totalQuestions,
        totalMarks: exam.totalMarks,
        negativeMarks: exam.negativeMarks,
        passingScore: exam.passingScore,
        isFree: exam.isFree,
        price: exam.price,
        status: exam.status,
        visibilityMode: exam.visibilityMode,
        categorySlug,
        categoryName: categoryObj?.badgeEn || exam.examType,
        categoryNameMr: categoryObj?.badgeMr || exam.examType,
      };
    });
  },
  ["public-exams-catalog-v1"],
  { revalidate: 60, tags: ["exams", "public-exams"] },
);

export async function GET(request) {
  const started = performance.now();
  try {
    const { searchParams } = new URL(request.url);
    const categoryFilter = (searchParams.get("category") || "ALL").trim().toLowerCase();
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const limitParam = Number.parseInt(searchParams.get("limit") || "50", 10);
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 100) : 50;
    const offsetParam = Number.parseInt(searchParams.get("offset") || "0", 10);
    const offset = Number.isFinite(offsetParam) && offsetParam >= 0 ? offsetParam : 0;

    const authHeader = request.headers.get("authorization") || "";
    const cookieHeader = request.headers.get("cookie") || "";
    const hasAuthCandidate =
      authHeader.startsWith("Bearer ") || cookieHeader.includes("mahaexam_session");

    const [{ data: baseExams, cacheHit }, session] = await Promise.all([
      cacheGetOrSet("public_exams_catalog_v1", 45, loadCatalogWithNextCache),
      hasAuthCandidate ? getSessionFromRequest(request).catch(() => null) : Promise.resolve(null),
    ]);

    const purchasedSet = new Set();
    if (session?.sub) {
      const [purchases, entitlements] = await Promise.all([
        prisma.examPurchase.findMany({
          where: { userId: session.sub, status: "PAID" },
          select: { examId: true },
        }),
        prisma.examEntitlement.findMany({
          where: {
            studentId: session.sub,
            status: "ACTIVE",
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
          select: { examId: true },
        }),
      ]);
      for (const p of purchases) purchasedSet.add(p.examId);
      for (const e of entitlements) purchasedSet.add(e.examId);
    }

    const withAccess = (baseExams || []).map((exam) => ({
      ...exam,
      isPurchased: Boolean(exam.isFree || purchasedSet.has(exam.id)),
    }));

    const filtered = withAccess.filter((exam) => {
      const matchCategory =
        categoryFilter === "all" ||
        !categoryFilter ||
        exam.categorySlug === categoryFilter ||
        exam.examType?.toLowerCase().includes(categoryFilter);
      const matchQuery =
        !q ||
        exam.title?.toLowerCase().includes(q) ||
        exam.description?.toLowerCase().includes(q) ||
        exam.examType?.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });

    const paginated = filtered.slice(offset, offset + limit);
    const durationMs = performance.now() - started;

    const headers = {
      "Server-Timing": `catalog;dur=${durationMs.toFixed(1)}, cache;desc=${cacheHit ? "HIT" : "MISS"}`,
      "Cache-Control": session?.sub
        ? "private, no-store"
        : "public, s-maxage=30, stale-while-revalidate=60",
    };

    return NextResponse.json(
      {
        success: true,
        count: filtered.length,
        total: filtered.length,
        limit,
        offset,
        categories: EXAM_CATEGORIES.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.badgeEn,
          nameMr: c.badgeMr,
          titleEn: c.titleEn,
          titleMr: c.titleMr,
          descriptionEn: c.descriptionEn,
          descriptionMr: c.descriptionMr,
          examCount: filtered.filter((e) => e.categorySlug === c.slug).length,
        })),
        exams: paginated,
      },
      { headers },
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message, exams: [] }, { status: 500 });
  }
}
