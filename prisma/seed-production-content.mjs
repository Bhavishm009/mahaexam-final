import { PrismaClient } from "@prisma/client";
import { jobs, blogs, subjects, sources } from "./production-content.mjs";
import { allQuestions, constitutionSource } from "./production-questions.mjs";

const apply = process.argv.includes("--apply");
for (const [subject, question, , correct, wrong, , , source] of allQuestions) {
  if (
    !subjects.some((s) => s.slug === subject) ||
    !sources[source] ||
    !question ||
    wrong.length !== 3 ||
    new Set([correct, ...wrong].map((o) => o[0])).size !== 4
  ) {
    throw new Error("Invalid practice question");
  }
}
if (new Set(allQuestions.map((q) => q[1])).size !== allQuestions.length)
  throw new Error("Duplicate question");
console.log(
  `Content package: ${jobs.length} notices, ${blogs.length} guides, ${allQuestions.length} practice questions.`,
);
if (!apply) {
  console.log(
    "Dry run only. Use --apply to write content. CONTENT_CREATOR_ID can override the existing platform question creator.",
  );
} else {
  const prisma = new PrismaClient();
  try {
    const creator =
      process.env.CONTENT_CREATOR_ID ??
      (
        await prisma.question.findFirst({
          where: { organizationId: null, visibilityMode: "FREE_GLOBAL", status: "PUBLISHED" },
          orderBy: { createdAt: "asc" },
          select: { createdBy: true },
        })
      )?.createdBy;
    if (!creator) throw new Error("An existing platform content creator is required.");
    await prisma.$transaction(
      async (tx) => {
        if (!(await tx.user.findUnique({ where: { id: creator }, select: { id: true } }))) {
          throw new Error("Content creator does not exist.");
        }
        for (const { closingAt, ...job } of jobs) {
          const status = Date.now() <= Date.parse(closingAt) ? "ACTIVE" : "CLOSED";
          await tx.jobAlert.upsert({
            where: { slug: job.slug },
            create: { ...job, status },
            update: { status },
          });
        }
        for (const blog of blogs) {
          await tx.blogPost.upsert({
            where: { slug: blog.slug },
            create: { ...blog, authorName: "MahaExam Editorial", published: true },
            update: {},
          });
        }
        const subjectIds = new Map();
        for (const subject of subjects) {
          const existing = await tx.subject.findFirst({
            where: { OR: [{ slug: subject.slug }, { name: subject.name }] },
          });
          const record = existing ?? (await tx.subject.create({ data: subject }));
          subjectIds.set(subject.slug, record.id);
        }
        const records = [];
        for (const [index, entry] of allQuestions.entries()) {
          const [
            subject,
            questionText,
            questionTextMr,
            correct,
            wrong,
            explanation,
            explanationMr,
            source,
          ] = entry;
          const subjectId = subjectIds.get(subject);
          const url = source === "constitution" ? constitutionSource : sources[source];
          let record = await tx.question.findFirst({
            where: { subjectId, questionText, organizationId: null },
            include: { options: { orderBy: { optionOrder: "asc" } } },
          });
          if (record) {
            const matches = record.options.filter((o) => o.isCorrect);
            if (
              matches.length !== 1 ||
              matches[0].optionText !== correct[0] ||
              record.status !== "PUBLISHED"
            ) {
              throw new Error(
                "An existing question differs from this package. Review it before applying.",
              );
            }
          } else {
            const options = [correct, ...wrong];
            const offset = index % options.length;
            const rotated = [...options.slice(offset), ...options.slice(0, offset)];
            record = await tx.question.create({
              data: {
                subjectId,
                questionText,
                questionTextMr,
                explanation: explanation + "\nSource: " + url,
                explanationMr: explanationMr + "\nस्रोत: " + url,
                status: "PUBLISHED",
                visibilityMode: "FREE_GLOBAL",
                createdBy: creator,
                options: {
                  create: rotated.map(([optionText, optionTextMr], i) => ({
                    optionText,
                    optionTextMr,
                    optionOrder: i + 1,
                    isCorrect: optionText === correct[0],
                  })),
                },
              },
              include: { options: { orderBy: { optionOrder: "asc" } } },
            });
          }
          records.push(record);
        }
        const slug = "sourced-polity-maharashtra-science-practice-01";
        const existingExam = await tx.exam.findUnique({ where: { slug }, select: { id: true } });
        if (!existingExam) {
          const exam = await tx.exam.create({
            data: {
              slug,
              title: "Polity, Maharashtra and Science Practice 01",
              description:
                "25 original bilingual practice questions based on the sources cited in each explanation. This is not an official past paper.",
              examType: "PRACTICE",
              language: "both",
              durationMinutes: 25,
              totalQuestions: records.length,
              totalMarks: records.length,
              negativeMarks: 0,
              randomizeOptions: true,
              fullscreenRequired: false,
              attemptLimit: 99,
              status: "LIVE",
              visibilityMode: "FREE_GLOBAL",
              isFree: true,
              createdBy: creator,
            },
          });
          await tx.examQuestion.createMany({
            data: records.map((q, i) => ({
              examId: exam.id,
              questionId: q.id,
              questionOrder: i + 1,
              marks: 1,
              negativeMarks: 0,
            })),
          });
          await tx.examQuestionSnapshot.createMany({
            data: records.map((q, i) => ({
              examId: exam.id,
              sourceQuestionId: q.id,
              position: i + 1,
              marks: 1,
              negativeMarks: 0,
              snapshot: {
                id: q.id,
                questionText: q.questionText,
                questionTextMr: q.questionTextMr,
                explanation: q.explanation,
                explanationMr: q.explanationMr,
                marks: 1,
                negativeMarks: 0,
                correctOptionId: q.options.find((o) => o.isCorrect).id,
                options: q.options.map((o) => ({
                  id: o.id,
                  text: o.optionText,
                  textMr: o.optionTextMr,
                  order: o.optionOrder,
                  isCorrect: o.isCorrect,
                })),
              },
            })),
          });
        }
      },
      { timeout: 60000 },
    );
    console.log("Content applied. Existing user records and exam attempts were retained.");
  } finally {
    await prisma.$disconnect();
  }
}
