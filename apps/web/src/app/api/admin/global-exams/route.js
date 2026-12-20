import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { scheduleExamNotifications } from "@/lib/exam-scheduler-service";
import { redisDel } from "@/lib/redis";

export async function GET() {
  const s = await getSessionFromRequest();
  if (!s || s.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const exams = await prisma.exam.findMany({
    where: { visibilityMode: { in: ["GLOBAL", "FREE_GLOBAL"] } },
    include: {
      _count: {
        select: {
          questions: true,
          attempts: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ exams });
}

export async function POST(request) {
  const s = await getSessionFromRequest();
  if (!s || s.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const b = await request.json();
    if (!b.title || !b.title.trim()) {
      return NextResponse.json(
        { error: "Validation Error: Exam Title is required." },
        { status: 400 },
      );
    }
    const duration = Number(b.durationMinutes);
    const questionsCount = Number(b.totalQuestions);

    if (isNaN(duration) || duration <= 0) {
      return NextResponse.json(
        { error: "Validation Error: Duration must be a positive number of minutes." },
        { status: 400 },
      );
    }
    if (isNaN(questionsCount) || questionsCount <= 0) {
      return NextResponse.json(
        { error: "Validation Error: Total Questions must be at least 1." },
        { status: 400 },
      );
    }

    if (b.startAt && b.endAt && new Date(b.endAt) <= new Date(b.startAt)) {
      return NextResponse.json(
        { error: "Validation Error: End time must be after the Start time." },
        { status: 400 },
      );
    }

    const cleanSlug = (b.slug || b.title || "exam")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
    const generatedSlug = b.slug
      ? cleanSlug
      : `${cleanSlug || "exam"}-${Math.random().toString(36).substring(2, 6)}`;

    const exam = await prisma.exam.create({
      data: {
        title: b.title.trim(),
        slug: generatedSlug,
        description: b.description ? b.description.trim() : null,
        examType: b.examType || "Police Bharti",
        language: b.language || "mr",
        durationMinutes: duration,
        totalQuestions:
          Array.isArray(b.selectedQuestionIds) && b.selectedQuestionIds.length > 0
            ? b.selectedQuestionIds.length
            : questionsCount,
        totalMarks: Number(b.totalMarks || questionsCount),
        negativeMarks: Number(b.negativeMarks || 0),
        passingScore:
          b.passingScore === null || b.passingScore === undefined ? null : Number(b.passingScore),
        fullscreenRequired: b.fullscreenRequired !== false,
        startAt: b.startAt ? new Date(b.startAt) : null,
        endAt: b.endAt ? new Date(b.endAt) : null,
        status: b.status || "DRAFT",
        createdBy: s.sub,
        organizationId: null,
        visibilityMode: b.isFree === false ? "GLOBAL" : "FREE_GLOBAL",
        isFree: b.isFree !== false,
        price: b.isFree === false ? Number(b.price || 0) : 0,
      },
    });

    // Link ONLY questions explicitly selected by the administrator
    if (Array.isArray(b.selectedQuestionIds) && b.selectedQuestionIds.length > 0) {
      await prisma.examQuestion.createMany({
        data: b.selectedQuestionIds.map((qId, idx) => ({
          examId: exam.id,
          questionId: qId,
          questionOrder: idx + 1,
          marks: 1,
          negativeMarks: Number(b.negativeMarks || 0),
        })),
        skipDuplicates: true,
      });
    }

    // Only send notification if explicitly chosen AND exam has questions and is LIVE or SCHEDULED
    if (
      b.sendNotification === true &&
      Array.isArray(b.selectedQuestionIds) &&
      b.selectedQuestionIds.length > 0 &&
      ["LIVE", "SCHEDULED"].includes(exam.status)
    ) {
      await scheduleExamNotifications(exam, { isReschedule: false }).catch(() => {});
    }

    await redisDel("public_exams_catalog_v1").catch(() => {});

    return NextResponse.json(
      { exam, success: true, message: "Examination created successfully!" },
      { status: 201 },
    );
  } catch (e) {
    console.error("Global exam creation error:", e);
    return NextResponse.json(
      { error: e.message || "Failed to create examination." },
      { status: 500 },
    );
  }
}

export async function PATCH(request) {
  const s = await getSessionFromRequest();
  if (!s || s.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const {
      id,
      status,
      title,
      description,
      examType,
      durationMinutes,
      totalQuestions,
      totalMarks,
      passingScore,
      negativeMarks,
      startAt,
      endAt,
      isFree,
      price,
      sendNotification,
    } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "Exam ID is required" }, { status: 400 });
    }

    if (startAt && endAt && new Date(endAt) <= new Date(startAt)) {
      return NextResponse.json(
        { error: "Validation Error: End date & time must be after the Start date & time." },
        { status: 400 },
      );
    }

    const dataToUpdate = {};
    if (status) {
      dataToUpdate.status = status;
    }
    if (title !== undefined) {
      dataToUpdate.title = title.trim();
    }
    if (description !== undefined) {
      dataToUpdate.description = description ? description.trim() : null;
    }
    if (examType !== undefined) {
      dataToUpdate.examType = examType;
    }
    if (isFree !== undefined) {
      dataToUpdate.isFree = Boolean(isFree);
      dataToUpdate.visibilityMode = isFree ? "FREE_GLOBAL" : "GLOBAL";
    }
    if (price !== undefined) {
      dataToUpdate.price = Number(price);
    }
    if (durationMinutes !== undefined) {
      dataToUpdate.durationMinutes = Number(durationMinutes);
    }
    if (totalQuestions !== undefined) {
      dataToUpdate.totalQuestions = Number(totalQuestions);
    }
    if (totalMarks !== undefined) {
      dataToUpdate.totalMarks = Number(totalMarks);
    }
    if (passingScore !== undefined) {
      dataToUpdate.passingScore =
        passingScore === null || passingScore === "" ? null : Number(passingScore);
    }
    if (negativeMarks !== undefined) {
      dataToUpdate.negativeMarks = Number(negativeMarks);
    }
    if (startAt !== undefined) {
      dataToUpdate.startAt = startAt ? new Date(startAt) : null;
    }
    if (endAt !== undefined) {
      dataToUpdate.endAt = endAt ? new Date(endAt) : null;
    }

    const updated = await prisma.exam.update({
      where: { id },
      data: dataToUpdate,
    });

    // Only dispatch notification if explicitly requested
    if (sendNotification === true) {
      await scheduleExamNotifications(updated, { isReschedule: true }).catch(() => {});
    }

    await redisDel("public_exams_catalog_v1").catch(() => {});

    return NextResponse.json({ exam: updated, success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}

export async function DELETE(request) {
  const s = await getSessionFromRequest();
  if (!s || s.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Exam ID is required" }, { status: 400 });
    }
    const [purchaseCount, attemptCount] = await Promise.all([
      prisma.examPurchase.count({ where: { examId: id } }),
      prisma.examAttempt.count({ where: { examId: id } }),
    ]);

    if (purchaseCount > 0 || attemptCount > 0) {
      await prisma.exam.update({
        where: { id },
        data: { status: "ARCHIVED" },
      });
      await redisDel("public_exams_catalog_v1").catch(() => {});
      return NextResponse.json({
        success: true,
        archived: true,
        message: "Exam archived to preserve student purchase records and scores.",
      });
    }

    await prisma.exam.delete({ where: { id } });
    await redisDel("public_exams_catalog_v1").catch(() => {});
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
