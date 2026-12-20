import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { submitSecureAttempt } from "@/lib/secure-exam-service";
import { evaluateAttempt, rankResult } from "@/lib/evaluation-service";
import { logError } from "@/lib/logger";

export async function POST(request) {
  const started = performance.now();
  const timings = {};
  let phase = started;
  let s = null;
  try {
    s = await getSessionFromRequest(request);
    if (!s || !s.sub) {
      return NextResponse.json({ error: "Student login required" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { attemptId, answers = {}, violations = 0, autoSubmitted = false } = body;

    if (!attemptId) {
      return NextResponse.json({ error: "Attempt ID is required" }, { status: 400 });
    }

    // Save all submitted answers into ExamAttemptAnswer and AttemptAnswer
    const answerEntries = Object.entries(answers).filter(([, optionId]) => optionId);
    const batchSize = 4;
    for (let offset = 0; offset < answerEntries.length; offset += batchSize) {
      await Promise.all(
        answerEntries.slice(offset, offset + batchSize).map(([questionId, optionId]) =>
          prisma.examAttemptAnswer.upsert({
            where: {
              attemptId_questionId: {
                attemptId,
                questionId,
              },
            },
            update: {
              optionId: String(optionId),
              answeredAt: new Date(),
            },
            create: {
              attemptId,
              questionId,
              optionId: String(optionId),
              answeredAt: new Date(),
            },
          }),
        ),
      );
    }
    timings.answers = performance.now() - phase;
    phase = performance.now();

    // Submit attempt
    const attempt = await submitSecureAttempt({
      attemptId,
      userId: s.sub,
      reason: autoSubmitted ? "AUTO_SUBMITTED" : "MANUAL_SUBMITTED",
    });
    timings.submit = performance.now() - phase;
    phase = performance.now();

    // Record violations if any
    if (violations > 0) {
      await prisma.examViolation
        .create({
          data: {
            attemptId,
            studentId: s.sub,
            violationType: "TAB_SWITCH",
            warningCount: violations,
            occurredAt: new Date(),
          },
        })
        .catch(() => {});
    }

    // Evaluate result and rank
    const result = await evaluateAttempt(attempt.id);
    timings.evaluate = performance.now() - phase;
    phase = performance.now();
    let ranked = result;
    try {
      ranked = await rankResult(result.id);
    } catch {}
    timings.rank = performance.now() - phase;
    timings.total = performance.now() - started;

    return NextResponse.json(
      {
        success: true,
        attemptId: attempt.id,
        status: attempt.status,
        submittedAt: attempt.submittedAt,
        resultId: ranked.id,
      },
      {
        headers: {
          "Server-Timing": Object.entries(timings)
            .map(([name, ms]) => name + ";dur=" + ms.toFixed(1))
            .join(", "),
        },
      },
    );
  } catch (error) {
    console.error("Error submitting exam attempt:", error);
    await logError({
      message: error.message,
      stack: error.stack,
      source: "SERVER",
      route: "/api/student/exam-attempts/submit",
      userId: s?.sub || null,
      request,
    }).catch(() => {});

    return NextResponse.json(
      { error: error.message || "Failed to submit exam attempt." },
      { status: 400 },
    );
  }
}
