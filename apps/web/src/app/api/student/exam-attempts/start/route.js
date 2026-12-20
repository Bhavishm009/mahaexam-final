import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getStudentExamAccess } from "@/lib/exam-access-service";
import { prisma } from "@/lib/db";
import { distributedRateLimit } from "@/lib/rate-limit";
import { cacheGetOrSet } from "@/lib/redis";
import { logError } from "@/lib/logger";
import { shuffleOptionsDeterministically } from "@/lib/option-shuffler";

export async function POST(request) {
  const startedAtPerf = performance.now();
  let s = null;
  try {
    s = await getSessionFromRequest(request);
    if (!s || !s.sub) {
      return NextResponse.json({ error: "Student login required" }, { status: 401 });
    }

    const rl = await distributedRateLimit(`secure-start:${s.sub}`, 30, 60000);
    if (!rl.ok) {
      return NextResponse.json({ error: "Too many attempts. Try again shortly." }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));
    const examId = body.examId;
    if (!examId) {
      return NextResponse.json({ error: "Exam ID is required" }, { status: 400 });
    }

    const access = await getStudentExamAccess(s.sub, examId);
    if (!access.allowed) {
      return NextResponse.json(
        {
          error: access.reason || "Exam access denied",
          reason: access.reason || "ACCESS_DENIED",
          exam: access.exam
            ? {
                id: access.exam.id,
                slug: access.exam.slug,
                title: access.exam.title,
                price: access.exam.price,
                isFree: access.exam.isFree,
              }
            : null,
        },
        { status: 403 },
      );
    }

    const realExamId = access.exam.id;

    // Fetch cached flat ExamQuestionSnapshot paper (falls back to ExamQuestion join only if snapshots absent)
    const { data: examPaper, cacheHit } = await cacheGetOrSet(
      `exam_paper_v2:${realExamId}`,
      300,
      async () => {
        const [examMeta, snapshots] = await Promise.all([
          prisma.exam.findUnique({
            where: { id: realExamId },
            select: {
              id: true,
              slug: true,
              title: true,
              examType: true,
              durationMinutes: true,
              totalMarks: true,
              passingScore: true,
              negativeMarks: true,
              randomizeOptions: true,
              fullscreenRequired: true,
            },
          }),
          prisma.examQuestionSnapshot.findMany({
            where: { examId: realExamId },
            orderBy: { position: "asc" },
            select: {
              id: true,
              sourceQuestionId: true,
              position: true,
              marks: true,
              negativeMarks: true,
              snapshot: true,
            },
          }),
        ]);
        if (!examMeta) return null;

        if (snapshots.length > 0) {
          const seenIds = new Set();
          const seenTexts = new Set();
          const normalized = [];
          for (let idx = 0; idx < snapshots.length; idx++) {
            const snapRow = snapshots[idx];
            const snap = snapRow.snapshot || {};
            const qId = snap.id || snapRow.sourceQuestionId || snapRow.id || `q-${idx + 1}`;
            const qText = snap.questionText || "";
            if ((qId && seenIds.has(qId)) || (qText && seenTexts.has(qText))) continue;
            if (qId) seenIds.add(qId);
            if (qText) seenTexts.add(qText);

            const rawOpts = (snap.options || []).map((o, optIdx) => ({
              id: o.id || `opt-${optIdx + 1}`,
              text: o.text || o.optionText || "",
              textMr: o.textMr || o.optionTextMr || o.text || o.optionText || "",
              optionText: o.text || o.optionText || "",
              optionTextMr: o.textMr || o.optionTextMr || o.text || o.optionText || "",
              order: o.order || o.optionOrder || optIdx + 1,
            }));

            normalized.push({
              id: qId,
              questionText: qText,
              questionTextMr: snap.questionTextMr || qText,
              explanation: snap.explanation || "",
              explanationMr: snap.explanationMr || "",
              marks: snapRow.marks || snap.marks || 1,
              negativeMarks: snapRow.negativeMarks || snap.negativeMarks || 0,
              rawOpts,
            });
          }
          return { examMeta, normalized };
        }

        // Legacy fallback when exam was created without ExamQuestionSnapshot rows
        const rawExam = await prisma.exam.findUnique({
          where: { id: realExamId },
          include: {
            questions: {
              include: {
                question: {
                  include: { options: { orderBy: { optionOrder: "asc" } } },
                },
              },
              orderBy: { questionOrder: "asc" },
            },
          },
        });
        if (!rawExam) return null;

        const seenIds = new Set();
        const seenTexts = new Set();
        const normalized = [];
        for (let idx = 0; idx < (rawExam.questions || []).length; idx++) {
          const eq = rawExam.questions[idx];
          const q = eq.question || {};
          const qId = q.id || eq.id || `q-${idx + 1}`;
          const qText = q.questionText || "";
          if ((qId && seenIds.has(qId)) || (qText && seenTexts.has(qText))) continue;
          if (qId) seenIds.add(qId);
          if (qText) seenTexts.add(qText);

          normalized.push({
            id: qId,
            questionText: qText,
            questionTextMr: q.questionTextMr || qText,
            explanation: q.explanation || "",
            explanationMr: q.explanationMr || "",
            marks: eq.marks || q.marks || 1,
            negativeMarks: eq.negativeMarks || q.negativeMarks || 0,
            rawOpts: (q.options || []).map((o, optIdx) => ({
              id: o.id || `opt-${optIdx + 1}`,
              text: o.optionText || "",
              textMr: o.optionTextMr || o.optionText || "",
              optionText: o.optionText || "",
              optionTextMr: o.optionTextMr || o.optionText || "",
              order: o.optionOrder || optIdx + 1,
            })),
          });
        }
        return { examMeta, normalized };
      },
    );

    if (!examPaper?.examMeta) {
      return NextResponse.json({ error: "Exam details not found" }, { status: 404 });
    }
    const examData = examPaper.examMeta;

    if (!examPaper.normalized || examPaper.normalized.length === 0) {
      return NextResponse.json(
        {
          error:
            "This examination currently has no questions assigned. Please contact the administrator.",
        },
        { status: 400 },
      );
    }

    // Deterministically shuffle options per student without re-querying DB questions
    const questions = examPaper.normalized.map((q, idx) => ({
      id: q.id,
      order: idx + 1,
      text: q.questionText,
      textMr: q.questionTextMr,
      questionText: q.questionText,
      questionTextMr: q.questionTextMr,
      explanation: q.explanation,
      explanationMr: q.explanationMr,
      marks: q.marks,
      negativeMarks: q.negativeMarks,
      options: shuffleOptionsDeterministically(q.rawOpts, `${realExamId}_${q.id}_${s.sub}`),
    }));

    // Check for existing IN_PROGRESS attempt
    const existing = await prisma.examAttempt.findFirst({
      where: { studentId: s.sub, examId: realExamId, status: "IN_PROGRESS" },
      include: {
        secureAnswers: true,
        answers: true,
      },
      orderBy: { startedAt: "desc" },
    });

    let attempt;
    const answersMap = {};

    if (existing) {
      attempt = existing;
      if (existing.secureAnswers && existing.secureAnswers.length > 0) {
        for (const ans of existing.secureAnswers) {
          if (ans.optionId) {
            answersMap[ans.questionId] = ans.optionId;
          }
        }
      } else if (existing.answers && existing.answers.length > 0) {
        for (const ans of existing.answers) {
          if (ans.selectedOptionId) {
            answersMap[ans.questionId] = ans.selectedOptionId;
          }
        }
      }
    } else {
      attempt = await prisma.examAttempt.create({
        data: {
          studentId: s.sub,
          examId: realExamId,
          status: "IN_PROGRESS",
          startedAt: new Date(),
          totalQuestions: questions.length,
        },
      });

      await prisma.examAttemptEvent.create({
        data: {
          attemptId: attempt.id,
          userId: s.sub,
          type: "STARTED",
          metadata: { questionCount: questions.length },
        },
      });
    }

    return NextResponse.json(
      {
        success: true,
        resumed: Boolean(existing),
        attempt: {
          id: attempt.id,
          startedAt: attempt.startedAt,
          answers: answersMap,
        },
        exam: {
          id: examData.id,
          slug: examData.slug,
          title: examData.title,
          titleMr: examData.title,
          duration: examData.durationMinutes || 60,
          durationMinutes: examData.durationMinutes || 60,
          totalMarks: examData.totalMarks || questions.length,
          totalQuestions: questions.length,
          negativeMarks: examData.negativeMarks || 0,
          fullscreenRequired: examData.fullscreenRequired ?? true,
          questions,
        },
      },
      {
        headers: {
          "Server-Timing": `start;dur=${(performance.now() - startedAtPerf).toFixed(1)}, paper;desc=${cacheHit ? "HIT" : "MISS"}`,
        },
      },
    );
  } catch (error) {
    console.error("Error starting exam attempt:", error);
    await logError({
      message: error.message,
      stack: error.stack,
      source: "SERVER",
      route: "/api/student/exam-attempts/start",
      userId: s?.sub || null,
      request,
    }).catch(() => {});

    return NextResponse.json(
      { error: error.message || "Failed to initialize exam session." },
      { status: 500 },
    );
  }
}
