import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { EXAM_CATEGORIES, getCategorySlugFromExam } from "@/lib/exam-category-helper";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryFilter = (searchParams.get("category") || "ALL").trim().toLowerCase();
    const q = (searchParams.get("q") || "").trim().toLowerCase();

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

    const formatted = exams
      .map((exam) => {
        const categorySlug = getCategorySlugFromExam(exam);
        const categoryObj = EXAM_CATEGORIES.find((c) => c.slug === categorySlug);
        return {
          ...exam,
          totalQuestions: exam._count?.questions || exam.totalQuestions,
          categorySlug,
          categoryName: categoryObj?.badgeEn || exam.examType,
          categoryNameMr: categoryObj?.badgeMr || exam.examType,
        };
      })
      .filter((exam) => {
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

    return NextResponse.json(
      {
        success: true,
        count: formatted.length,
        categories: EXAM_CATEGORIES.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.badgeEn,
          nameMr: c.badgeMr,
          titleEn: c.titleEn,
          titleMr: c.titleMr,
          descriptionEn: c.descriptionEn,
          descriptionMr: c.descriptionMr,
          examCount: formatted.filter((e) => e.categorySlug === c.slug).length,
        })),
        exams: formatted,
      },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } },
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message, exams: [] }, { status: 500 });
  }
}
