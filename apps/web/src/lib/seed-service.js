import bcrypt from "bcryptjs";
import crypto from "crypto";
import { getAllCuratedRealQuestions, REAL_EXAM_BLUEPRINTS } from "./real-questions/index.js";

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function runCompleteDatabaseSeed(prismaClient) {
  console.warn(
    "🌱 Non-destructive seed: preserving all existing users, passkeys, attempts, academies, and results...",
  );

  let superAdmin = await prismaClient.user.findUnique({
    where: { email: "bhavishm009@gmail.com" },
  });
  if (!superAdmin) {
    const rawPass =
      process.env.SUPER_ADMIN_PASSWORD || crypto.randomBytes(14).toString("base64url");
    const fallbackHash = await bcrypt.hash(rawPass, 12);
    superAdmin = await prismaClient.user.create({
      data: {
        name: "Bhavish Muneshwar",
        email: "bhavishm009@gmail.com",
        passwordHash: fallbackHash,
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        mfaEnabled: false,
      },
    });
  }

  // 3. Upsert Canonical Subjects
  const subjectsData = [
    {
      name: "History of Maharashtra & India",
      nameMr: "इतिहास (महाराष्ट्राचा व भारताचा इतिहास)",
      slug: "history",
    },
    {
      name: "Geography of Maharashtra & India",
      nameMr: "भूगोल (महाराष्ट्राचा व भारताचा भूगोल)",
      slug: "geography",
    },
    {
      name: "Indian Polity & Constitution",
      nameMr: "भारतीय राज्यघटना व पंचायत राज",
      slug: "constitution",
    },
    { name: "Marathi Grammar", nameMr: "मराठी व्याकरण व शब्दसंग्रह", slug: "marathi" },
    {
      name: "English Language & Grammar",
      nameMr: "इंग्रजी व्याकरण (English Grammar)",
      slug: "english",
    },
    {
      name: "Mathematics & Quantitative Aptitude",
      nameMr: "अंकगणित व संख्यात्मक अभियोग्यता",
      slug: "mathematics",
    },
    {
      name: "Logical Reasoning & Mental Ability",
      nameMr: "बुद्धिमत्ता चाचणी व तर्कक्षमता",
      slug: "reasoning",
    },
    {
      name: "General Science & Health",
      nameMr: "सामान्य विज्ञान व सार्वजनिक आरोग्य",
      slug: "science",
    },
    {
      name: "Economics, Land Revenue & Schemes",
      nameMr: "अर्थव्यवस्था, महसूल व शासकीय योजना",
      slug: "economics",
    },
    {
      name: "Current Affairs, Computer & Static GK",
      nameMr: "चालू घडामोडी, संगणक व सामान्य ज्ञान",
      slug: "general-knowledge",
    },
    {
      name: "Official Previous Year Questions (PYQ)",
      nameMr: "मागील वर्षांचे मूळ प्रश्न (PYQ)",
      slug: "pyq-official",
    },
  ];

  const subjectMap = {};
  for (const s of subjectsData) {
    const rec = await prismaClient.subject.upsert({
      where: { slug: s.slug },
      update: { name: s.name, nameMr: s.nameMr },
      create: { name: s.name, nameMr: s.nameMr, slug: s.slug },
    });
    subjectMap[s.slug] = rec.id;
  }

  // Remove obsolete mpsc-group-c / mpsc-group-d unused subjects if unreferenced
  await prismaClient.subject
    .deleteMany({
      where: { slug: { in: ["mpsc-group-c", "mpsc-group-d"] } },
    })
    .catch(() => {});

  // 4. Insert missing Curated Real Questions in batched chunks (skip already existing)
  const existingQuestions = await prismaClient.question.findMany({
    include: { options: true, subject: { select: { slug: true } } },
  });
  const existingQuestionTexts = new Set(existingQuestions.map((q) => q.questionText));
  const realQuestions = getAllCuratedRealQuestions().filter(
    (q) => !existingQuestionTexts.has(q.qText),
  );
  console.warn(`📚 Missing curated questions to insert: ${realQuestions.length}`);

  const insertedBySubject = {};
  const allInserted = existingQuestions.map((q) => ({
    ...q,
    subjectSlug: q.subject?.slug || "general-knowledge",
  }));
  for (const enriched of allInserted) {
    if (!insertedBySubject[enriched.subjectSlug]) insertedBySubject[enriched.subjectSlug] = [];
    insertedBySubject[enriched.subjectSlug].push(enriched);
  }
  const CHUNK_SIZE = 20;

  for (let i = 0; i < realQuestions.length; i += CHUNK_SIZE) {
    const chunk = realQuestions.slice(i, i + CHUNK_SIZE);
    const createdChunk = await Promise.all(
      chunk.map((q) => {
        const subjectId = subjectMap[q.subject] || subjectMap["general-knowledge"];
        const shuffledOpts = shuffleArray([
          { text: q.correctText, isCorrect: true },
          ...q.wrongTexts.map((wt) => ({ text: wt, isCorrect: false })),
        ]);
        return prismaClient.question
          .create({
            data: {
              subjectId,
              questionText: q.qText,
              questionTextMr: q.qTextMr,
              explanation: q.exp,
              explanationMr: q.expMr,
              difficulty: "MEDIUM",
              marks: 1,
              negativeMarks: 0,
              status: "PUBLISHED",
              visibilityMode: "FREE_GLOBAL",
              createdBy: superAdmin.id,
              options: {
                create: shuffledOpts.map((opt, idx) => ({
                  optionText: opt.text,
                  optionTextMr: opt.text,
                  isCorrect: opt.isCorrect,
                  optionOrder: idx + 1,
                })),
              },
            },
            include: { options: true },
          })
          .then((rec) => ({ ...rec, subjectSlug: q.subject }));
      }),
    );

    for (const enriched of createdChunk) {
      if (!insertedBySubject[enriched.subjectSlug]) insertedBySubject[enriched.subjectSlug] = [];
      insertedBySubject[enriched.subjectSlug].push(enriched);
      allInserted.push(enriched);
    }
  }

  // 5. Assign 50 or 100 unique non-duplicate real questions per LIVE exam
  const globalAssignedIds = new Set();

  function pickQuestionsForExam(preferredSubjects, targetCount, examIndex) {
    const chosen = [];
    const examSeenIds = new Set();
    const offset = examIndex * 7;

    // Pass 1: Round-robin across preferred subjects (with deterministic offset so exams stay varied)
    const buckets = preferredSubjects.map((sub) => insertedBySubject[sub] || []);
    let cursor = 0;
    let progress = true;
    while (chosen.length < targetCount && progress) {
      progress = false;
      for (const pool of buckets) {
        if (chosen.length >= targetCount) break;
        if (pool.length === 0) continue;
        for (let step = 0; step < pool.length; step++) {
          const candidate = pool[(offset + cursor + step) % pool.length];
          if (!examSeenIds.has(candidate.id)) {
            examSeenIds.add(candidate.id);
            globalAssignedIds.add(candidate.id);
            chosen.push(candidate);
            progress = true;
            break;
          }
        }
      }
      cursor++;
    }

    // Pass 2: Top up from broader real bank (never duplicate inside same exam)
    if (chosen.length < targetCount && allInserted.length > 0) {
      for (let step = 0; step < allInserted.length; step++) {
        if (chosen.length >= targetCount) break;
        const candidate = allInserted[(offset * 3 + step) % allInserted.length];
        if (!examSeenIds.has(candidate.id)) {
          examSeenIds.add(candidate.id);
          globalAssignedIds.add(candidate.id);
          chosen.push(candidate);
        }
      }
    }
    return chosen;
  }

  const existingExamSlugs = new Set(
    (await prismaClient.exam.findMany({ select: { slug: true } })).map((e) => e.slug),
  );

  for (let i = 0; i < REAL_EXAM_BLUEPRINTS.length; i++) {
    const bp = REAL_EXAM_BLUEPRINTS[i];
    if (existingExamSlugs.has(bp.slug)) continue;
    const targetCount = bp.questionCount || 50;
    const assignedQuestions = pickQuestionsForExam(bp.preferredSubjects, targetCount, i);

    const exam = await prismaClient.exam.create({
      data: {
        title: bp.title,
        slug: bp.slug,
        examType: bp.examType,
        language: "both",
        durationMinutes: bp.durationMinutes,
        totalQuestions: assignedQuestions.length,
        totalMarks: assignedQuestions.length,
        negativeMarks: bp.negativeMarks || 0,
        passingScore: bp.passingScore || 40,
        randomizeQuestions: false,
        randomizeOptions: true,
        fullscreenRequired: false,
        violationThreshold: 5,
        attemptLimit: 99,
        status: "LIVE",
        visibilityMode: bp.isFree === false ? "GLOBAL" : "FREE_GLOBAL",
        isFree: bp.isFree ?? true,
        price: bp.price ?? 0,
        description: bp.description,
        createdBy: superAdmin.id,
      },
    });

    await prismaClient.examQuestion.createMany({
      data: assignedQuestions.map((q, idx) => ({
        examId: exam.id,
        questionId: q.id,
        questionOrder: idx + 1,
        marks: 1,
        negativeMarks: bp.negativeMarks || 0,
      })),
    });

    await prismaClient.examQuestionSnapshot.createMany({
      data: assignedQuestions.map((q, idx) => {
        const correctOpt = q.options.find((o) => o.isCorrect);
        const negMarks = bp.negativeMarks || 0;
        return {
          examId: exam.id,
          sourceQuestionId: q.id,
          position: idx + 1,
          marks: 1,
          negativeMarks: negMarks,
          snapshot: {
            id: q.id,
            questionText: q.questionText,
            questionTextMr: q.questionTextMr,
            explanation: q.explanation,
            explanationMr: q.explanationMr,
            marks: 1,
            negativeMarks: negMarks,
            subject: q.subjectSlug,
            correctOptionId: correctOpt?.id || null,
            options: q.options.map((o) => ({
              id: o.id,
              text: o.optionText,
              textMr: o.optionTextMr,
              order: o.optionOrder,
              isCorrect: o.isCorrect,
            })),
          },
        };
      }),
    });
    console.warn(
      `  ✅ [${i + 1}/${REAL_EXAM_BLUEPRINTS.length}] ${bp.slug} (${assignedQuestions.length} unique real Qs)`,
    );
  }

  console.warn(
    `🎉 Non-destructive seed complete: existing users & exams preserved, ${allInserted.length} total real questions ready.`,
  );
  return {
    examsCount: REAL_EXAM_BLUEPRINTS.length,
    questionsCount: allInserted.length,
    uniqueAssignedCount: globalAssignedIds.size,
  };
}
