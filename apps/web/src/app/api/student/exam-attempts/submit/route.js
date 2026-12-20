import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { submitSecureAttempt } from "@/lib/secure-exam-service";
import { evaluateAttempt, rankResult } from "@/lib/evaluation-service";
import { distributedRateLimit } from "@/lib/rate-limit";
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

    const rl = await distributedRateLimit(`secure-submit:${s.sub}`, 20, 60000);
    if (!rl.ok) {
      return NextResponse.json({ error: "Too many submit requests." }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));
    const { attemptId, answers = {}, violations = 0, autoSubmitted = false } = body;

    if (!attemptId) {
      return NextResponse.json({ error: "Attempt ID is required" }, { status: 400 });
    }

    // Single SQL bulk UPSERT for up to 100+ answers in one DB round-trip (eliminates 25 sequential loops)
    const answerEntries = Object.entries(answers).filter(
      ([questionId, optionId]) => questionId && optionId,
    );
    if (answerEntries.length > 0) {
      const now = new Date();
      const valueRows = answerEntries.map(
        ([questionId, optionId]) =>
          Prisma.sql`(${crypto.randomUUID()}, ${attemptId}, ${String(questionId)}, ${String(optionId)}, ${now}, ${now})`,
      );
      await prisma.$executeRaw`
        INSERT INTO "ExamAttemptAnswer" ("id", "attemptId", "questionId", "optionId", "answeredAt", "updatedAt")
        VALUES ${Prisma.join(valueRows)}
        ON CONFLICT ("attemptId", "questionId")
        DO UPDATE SET
          "optionId" = EXCLUDED."optionId",
          "answeredAt" = EXCLUDED."answeredAt",
          "updatedAt" = EXCLUDED."updatedAt"
      `;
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
