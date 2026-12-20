import { prisma } from "@/lib/db";
import { cacheGetOrSet } from "@/lib/redis";

const pct = (a, b) => (b > 0 ? Math.round((a / b) * 10000) / 100 : 0);
const acc = (correct, wrong) =>
  correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 10000) / 100 : 0;

async function getCachedExamEvalKey(examId) {
  const { data } = await cacheGetOrSet(`exam_eval_key_v1:${examId}`, 600, async () => {
    const eqRows = await prisma.examQuestion.findMany({
      where: { examId },
      orderBy: { questionOrder: "asc" },
      select: {
        marks: true,
        negativeMarks: true,
        question: {
          select: {
            id: true,
            marks: true,
            negativeMarks: true,
            subjectId: true,
            chapterId: true,
            options: {
              where: { isCorrect: true },
              select: { id: true },
            },
          },
        },
      },
    });
    return eqRows
      .filter((eq) => eq.question?.id)
      .map((eq) => ({
        questionId: eq.question.id,
        marks: Number(eq.marks ?? eq.question.marks ?? 1),
        negativeMarks: eq.negativeMarks ?? eq.question.negativeMarks ?? null,
        subjectId: eq.question.subjectId || null,
        chapterId: eq.question.chapterId || null,
        correctOptionIds: (eq.question.options || []).map((o) => o.id),
      }));
  });
  return data || [];
}

export async function evaluateAttempt(attemptId) {
  const [attempt, existing, existingSummary] = await Promise.all([
    prisma.examAttempt.findUnique({
      where: { id: attemptId },
      select: {
        id: true,
        examId: true,
        studentId: true,
        status: true,
        startedAt: true,
        submittedAt: true,
        exam: {
          select: {
            id: true,
            negativeMarks: true,
            passingScore: true,
          },
        },
        secureAnswers: {
          select: {
            questionId: true,
            optionId: true,
          },
        },
      },
    }),
    prisma.examResult.findUnique({ where: { attemptId } }),
    prisma.examResultSummary.findUnique({ where: { attemptId } }),
  ]);

  if (!attempt) {
    throw new Error("ATTEMPT_NOT_FOUND");
  }
  if (!["SUBMITTED", "AUTO_SUBMITTED"].includes(attempt.status)) {
    throw new Error("ATTEMPT_NOT_SUBMITTED");
  }
  if (existing && existingSummary) {
    return existingSummary;
  }

  const evalQuestions = await getCachedExamEvalKey(attempt.examId);
  const answerMap = new Map(attempt.secureAnswers.map((a) => [a.questionId, a]));
  let totalMarks = 0,
    obtainedMarks = 0,
    correct = 0,
    wrong = 0,
    unanswered = 0;
  const subjects = new Map();
  const chapters = new Map();
  const examNegative = Number(attempt.exam?.negativeMarks ?? 0);

  for (const eq of evalQuestions) {
    const answer = answerMap.get(eq.questionId);
    const marks = Number(eq.marks ?? 1);
    const negative = examNegative > 0 ? Number(eq.negativeMarks ?? examNegative) : 0;
    totalMarks += marks;
    let delta = 0;
    let state = "UNANSWERED";
    if (answer?.optionId) {
      if (eq.correctOptionIds.includes(answer.optionId)) {
        correct++;
        delta = marks;
        state = "CORRECT";
      } else {
        wrong++;
        delta = -negative;
        state = "WRONG";
      }
    } else {
      unanswered++;
    }
    obtainedMarks += delta;

    const subjectId = eq.subjectId;
    if (subjectId) {
      const x = subjects.get(subjectId) || {
        totalQuestions: 0,
        total: 0,
        obtained: 0,
        correctCount: 0,
        wrongCount: 0,
        unansweredCount: 0,
      };
      x.totalQuestions++;
      x.total += marks;
      x.obtained += delta;
      if (state === "CORRECT") x.correctCount++;
      if (state === "WRONG") x.wrongCount++;
      if (state === "UNANSWERED") x.unansweredCount++;
      subjects.set(subjectId, x);
    }
    const chapterId = eq.chapterId;
    if (chapterId) {
      const x = chapters.get(chapterId) || {
        total: 0,
        obtained: 0,
        correct: 0,
        wrong: 0,
        unanswered: 0,
      };
      x.total += marks;
      x.obtained += delta;
      if (state === "CORRECT") x.correct++;
      if (state === "WRONG") x.wrong++;
      if (state === "UNANSWERED") x.unanswered++;
      chapters.set(chapterId, x);
    }
  }

  obtainedMarks = Math.max(0, obtainedMarks);
  const percentage = pct(obtainedMarks, totalMarks);
  const passed =
    attempt.exam.passingScore === null || attempt.exam.passingScore === undefined
      ? true
      : percentage >= Number(attempt.exam.passingScore);
  const started = new Date(attempt.startedAt).getTime();
  const submitted = new Date(attempt.submittedAt || Date.now()).getTime();
  const timeTakenSeconds = Math.max(0, Math.round((submitted - started) / 1000));
  const accuracy = acc(correct, wrong);

  const result = await prisma.$transaction(async (tx) => {
    const r =
      existing ||
      (await tx.examResult.create({
        data: {
          attemptId,
          examId: attempt.examId,
          studentId: attempt.studentId,
          score: obtainedMarks,
          percentage,
          correctCount: correct,
          wrongCount: wrong,
          unansweredCount: unanswered,
          timeTakenSeconds,
          passed,
          obtainedMarks,
          totalMarks,
          accuracy,
          publishedAt: new Date(),
          evaluatedAt: new Date(),
        },
      }));

    if (!existing && subjects.size) {
      await tx.subjectResult.createMany({
        data: [...subjects].map(([subjectId, x]) => ({
          resultId: r.id,
          subjectId,
          totalQuestions: x.totalQuestions,
          correctCount: x.correctCount,
          wrongCount: x.wrongCount,
          unansweredCount: x.unansweredCount,
          score: Math.max(0, x.obtained),
          percentage: pct(Math.max(0, x.obtained), x.total),
        })),
      });
    }

    const summary =
      existingSummary ||
      (await tx.examResultSummary.create({
        data: {
          attemptId,
          studentId: attempt.studentId,
          examId: attempt.examId,
          totalQuestions: evalQuestions.length,
          answered: correct + wrong,
          correct,
          wrong,
          unanswered,
          totalMarks,
          obtainedMarks,
          percentage,
          passed,
          subjectBreakdown: {
            create: [...subjects].map(([subjectId, x]) => ({
              subjectId,
              total: x.total,
              obtained: x.obtained,
              correct: x.correctCount,
              wrong: x.wrongCount,
              unanswered: x.unansweredCount,
            })),
          },
          chapterBreakdown: {
            create: [...chapters].map(([chapterId, x]) => ({
              chapterId,
              total: x.total,
              obtained: x.obtained,
              correct: x.correct,
              wrong: x.wrong,
              unanswered: x.unanswered,
            })),
          },
        },
      }));
    return summary;
  });
  return result;
}

export async function rankResult(resultId) {
  const result = await prisma.examResultSummary.findUnique({ where: { id: resultId } });
  if (!result) {
    throw new Error("RESULT_NOT_FOUND");
  }
  const [better, total] = await Promise.all([
    prisma.examResultSummary.count({
      where: { examId: result.examId, obtainedMarks: { gt: result.obtainedMarks } },
    }),
    prisma.examResultSummary.count({ where: { examId: result.examId } }),
  ]);
  const rank = better + 1;
  const percentile = total <= 1 ? 100 : Math.round(((total - rank) / (total - 1)) * 10000) / 100;
  await prisma.examResult.updateMany({
    where: { attemptId: result.attemptId },
    data: { rank, percentile },
  });
  return prisma.examResultSummary.update({ where: { id: result.id }, data: { rank, percentile } });
}
