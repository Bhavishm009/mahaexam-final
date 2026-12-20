import { HISTORY_QUESTIONS } from "./history.js";
import { GEOGRAPHY_QUESTIONS } from "./geography.js";
import { POLITY_QUESTIONS } from "./polity.js";
import { ECONOMY_GK_QUESTIONS } from "./economy-gk.js";
import { SCIENCE_HEALTH_QUESTIONS } from "./science-health.js";
import { MARATHI_QUESTIONS } from "./marathi.js";
import { ENGLISH_QUESTIONS } from "./english.js";
import { APTITUDE_REASONING_QUESTIONS } from "./aptitude-reasoning.js";
import { MAHA_SPECIAL_QUESTIONS } from "./maha-exams-special.js";
import { TCS_COMPUTER_GK_QUESTIONS } from "./tcs-computer-gk.js";
import { EXTRA_MARATHI_ENGLISH_QUESTIONS } from "./extra-marathi-english.js";
import { EXTRA_APTITUDE_PYQ_QUESTIONS } from "./extra-aptitude-pyq.js";
import { MORE_REAL_QUESTIONS } from "./more-real-questions.js";

function normalizeQuestionItem(item, defaultSubject) {
  return {
    subject: item.subject || defaultSubject,
    qText: item.q.trim(),
    qTextMr: (item.qMr || item.q).trim(),
    correctText: item.a.trim(),
    wrongTexts: item.w.map((x) => String(x).trim()),
    exp: (item.exp || item.expMr || "").trim(),
    expMr: (item.expMr || item.exp || "").trim(),
  };
}

export function getAllCuratedRealQuestions() {
  const raw = [
    ...HISTORY_QUESTIONS.map((q) => normalizeQuestionItem(q, "history")),
    ...GEOGRAPHY_QUESTIONS.map((q) => normalizeQuestionItem(q, "geography")),
    ...POLITY_QUESTIONS.map((q) => normalizeQuestionItem(q, "constitution")),
    ...ECONOMY_GK_QUESTIONS.map((q) => normalizeQuestionItem(q, "economics")),
    ...SCIENCE_HEALTH_QUESTIONS.map((q) => normalizeQuestionItem(q, "science")),
    ...MARATHI_QUESTIONS.map((q) => normalizeQuestionItem(q, "marathi")),
    ...ENGLISH_QUESTIONS.map((q) => normalizeQuestionItem(q, "english")),
    ...APTITUDE_REASONING_QUESTIONS.map((q, idx) =>
      normalizeQuestionItem(q, idx < 20 ? "mathematics" : "reasoning"),
    ),
    ...MAHA_SPECIAL_QUESTIONS.map((q) => normalizeQuestionItem(q, "general-knowledge")),
    ...TCS_COMPUTER_GK_QUESTIONS.map((q) => normalizeQuestionItem(q, "general-knowledge")),
    ...EXTRA_MARATHI_ENGLISH_QUESTIONS.map((q) => normalizeQuestionItem(q, "marathi")),
    ...EXTRA_APTITUDE_PYQ_QUESTIONS.map((q) => normalizeQuestionItem(q, "general-knowledge")),
    ...MORE_REAL_QUESTIONS.map((q) => normalizeQuestionItem(q, "general-knowledge")),
  ];

  // Guarantee 100% uniqueness (no duplicate questions anywhere)
  const seen = new Set();
  const unique = [];
  for (const item of raw) {
    const key = item.qText.toLowerCase();
    const keyMr = item.qTextMr.toLowerCase();
    if (seen.has(key) || seen.has(keyMr)) continue;
    seen.add(key);
    seen.add(keyMr);
    unique.push(item);
  }
  return unique;
}

export const REAL_EXAM_BLUEPRINTS = [
  // Police Bharti (4 LIVE Exams)
  {
    slug: "police-constable-2026-mock-01",
    title: "Maharashtra Police Constable Full Practice Test 01 (पोलीस शिपाई भरती २०२६ - संच ०१)",
    examType: "POLICE_BHARTI",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0,
    passingScore: 40,
    description:
      "महाराष्ट्र पोलीस शिपाई भरतीसाठी मराठी व्याकरण, सामान्य ज्ञान, अंकगणित व बुद्धिमत्तेचे अस्सल १०० प्रश्न.",
    preferredSubjects: ["marathi", "general-knowledge", "mathematics", "reasoning", "history"],
  },
  {
    slug: "police-constable-2026-mock-02",
    title: "Maharashtra Police Bharti Grand Paid Mock Test 02 (₹1 Live Test)",
    examType: "POLICE_BHARTI",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0,
    passingScore: 40,
    isFree: false,
    price: 1,
    description:
      "महाराष्ट्राचा इतिहास, भूगोल, राज्यघटना व अंकगणित आधारित पोलीस भरती सराव चाचणी (₹1 Razorpay Live Test).",
    preferredSubjects: ["history", "geography", "constitution", "mathematics", "marathi"],
  },
  {
    slug: "police-driver-srpf-special-03",
    title: "Maharashtra Police Driver & SRPF Special Test 03 (पोलीस चालक व SRPF विशेष चाचणी)",
    examType: "POLICE_BHARTI",
    questionCount: 50,
    durationMinutes: 50,
    negativeMarks: 0,
    passingScore: 40,
    description:
      "वाहतूक नियम, मोटार वाहन कायदा, पोलीस प्रशासन व सामान्य ज्ञानावर आधारित विशेष परीक्षा.",
    preferredSubjects: ["general-knowledge", "constitution", "reasoning", "marathi"],
  },
  {
    slug: "police-bharti-maharashtra-gk-04",
    title:
      "Police Bharti Maharashtra Law, GK & Reasoning Set 04 (कायदा, प्रशासन व बुद्धिमत्ता चाचणी)",
    examType: "POLICE_BHARTI",
    questionCount: 50,
    durationMinutes: 50,
    negativeMarks: 0,
    passingScore: 40,
    description:
      "पोलीस भरती २०२६ साठी कायदा, महाराष्ट्र प्रशासन, बुद्धिमत्ता आणि मराठी व्याकरण पेपर.",
    preferredSubjects: ["constitution", "general-knowledge", "reasoning", "science"],
  },

  // MPSC Rajyaseva & Combine (4 LIVE Exams)
  {
    slug: "mpsc-rajyaseva-prelims-gs-01",
    title:
      "MPSC Rajyaseva Prelims GS Paper 1 - History & Geography (राज्यसेवा पूर्व सामान्य अध्ययन ०१)",
    examType: "MPSC_RAJYASEVA",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0.25,
    passingScore: 45,
    description:
      "एमपीएससी राज्यसेवा पूर्व परीक्षा पॅटर्ननुसार महाराष्ट्राचा इतिहास, समाजसुधारक व भूगोल सराव पेपर.",
    preferredSubjects: ["history", "geography", "constitution"],
  },
  {
    slug: "mpsc-rajyaseva-prelims-gs-02",
    title:
      "MPSC Rajyaseva Prelims GS Paper 2 - Polity, Economy & Science (राज्यशास्त्र, अर्थशास्त्र व विज्ञान)",
    examType: "MPSC_RAJYASEVA",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0.25,
    passingScore: 45,
    description:
      "भारतीय राज्यघटना, अर्थकारण, रिझर्व्ह बँक धोरणे व सामान्य विज्ञान यावरील उच्च दर्जाचे प्रश्न.",
    preferredSubjects: ["constitution", "economics", "science"],
  },
  {
    slug: "mpsc-combine-group-b-psi-sti-aso",
    title: "MPSC Combine Group B (PSI / STI / ASO) Prelims Mock Test (संयुक्त पूर्व गट ब चाचणी)",
    examType: "MPSC_COMBINE",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0.25,
    passingScore: 45,
    description:
      "PSI, STI, ASO पदांसाठी एमपीएससी संयुक्त पूर्व परीक्षेच्या अभ्यासक्रमावर आधारित सराव संच.",
    preferredSubjects: ["constitution", "economics", "history", "geography", "reasoning"],
  },
  {
    slug: "mpsc-combine-group-c-clerk-tax",
    title:
      "MPSC Combine Group C (Clerk-Typist / Tax Assistant) Prelims Test (संयुक्त पूर्व गट क परीक्षा)",
    examType: "MPSC_COMBINE",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0.25,
    passingScore: 45,
    description: "लिपिक-टंकलेखक, कर सहाय्यक व दुय्यम निरीक्षक गट क पूर्व सराव परीक्षा.",
    preferredSubjects: ["marathi", "english", "mathematics", "general-knowledge", "science"],
  },

  // Talathi Bharti TCS Pattern (3 LIVE Exams)
  {
    slug: "talathi-tcs-pattern-mock-01",
    title: "Maharashtra Talathi Bharti TCS Pattern CBT Test 01 (तलाठी भरती TCS पॅटर्न संच ०१)",
    examType: "TALATHI",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0,
    passingScore: 45,
    description:
      "TCS पॅटर्ननुसार मराठी, इंग्रजी, अंकगणित व सामान्य ज्ञान या ४ घटकांवर आधारित तलाठी भरती सराव चाचणी.",
    preferredSubjects: ["marathi", "english", "mathematics", "general-knowledge"],
  },
  {
    slug: "talathi-marathi-english-master-02",
    title:
      "Talathi Bharti Marathi Vyakaran & English Grammar Master Test (मराठी व इंग्रजी विशेष संच ०२)",
    examType: "TALATHI",
    questionCount: 50,
    durationMinutes: 45,
    negativeMarks: 0,
    passingScore: 45,
    description: "तलाठी परीक्षेत ५० गुण मिळवून देणारे मराठी व इंग्रजी व्याकरणाचे अस्सल प्रश्न.",
    preferredSubjects: ["marathi", "english"],
  },
  {
    slug: "talathi-revenue-gk-aptitude-03",
    title: "Talathi Revenue Records, Computer & Aptitude Test 03 (महसूल दप्तर ७/१२ व संगणक विशेष)",
    examType: "TALATHI",
    questionCount: 50,
    durationMinutes: 50,
    negativeMarks: 0,
    passingScore: 45,
    description: "७/१२ उतारा, फेरफार, ई-पीक पाहणी, संगणक ज्ञान आणि अंकगणित यावरील परिपूर्ण चाचणी.",
    preferredSubjects: ["economics", "general-knowledge", "mathematics", "reasoning"],
  },

  // Zilla Parishad Bharti (3 LIVE Exams)
  {
    slug: "zp-gramsevak-panchayat-raj-01",
    title: "Zilla Parishad Gramsevak Bharti - Panchayat Raj & Rural Test 01 (ग्रामसेवक भरती विशेष)",
    examType: "ZILLA_PARISHAD",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0,
    passingScore: 40,
    description:
      "ग्रामपंचायत अधिनियम, पंचायत राज, ग्रामसभा व ग्रामीण विकास योजनांवर आधारित ग्रामसेवक चाचणी.",
    preferredSubjects: ["constitution", "economics", "marathi", "general-knowledge"],
  },
  {
    slug: "zp-arogya-sevak-health-02",
    title:
      "ZP Arogya Sevak (Health Worker) Science & Public Health Test 02 (आरोग्य सेवक विशेष चाचणी)",
    examType: "ZILLA_PARISHAD",
    durationMinutes: 45,
    negativeMarks: 0,
    passingScore: 40,
    description:
      "मानवी शरीरशास्त्र, जीवनसत्त्वे, लसीकरण, साथरोग व राष्ट्रीय आरोग्य अभियानावर आधारित चाचणी.",
    preferredSubjects: ["science", "general-knowledge", "marathi"],
  },
  {
    slug: "zp-senior-assistant-clerk-03",
    title:
      "Zilla Parishad Senior Assistant & Extension Officer IBPS Mock 03 (जिल्हा परिषद लिपिक/सहाय्यक)",
    examType: "ZILLA_PARISHAD",
    durationMinutes: 45,
    negativeMarks: 0,
    passingScore: 40,
    description: "IBPS पॅटर्ननुसार जिल्हा परिषद कनिष्ठ व वरिष्ठ सहाय्यक भरती परीक्षा सराव संच.",
    preferredSubjects: ["english", "marathi", "reasoning", "mathematics"],
  },

  // Vanrakshak (Forest Guard) (3 LIVE Exams)
  {
    slug: "vanrakshak-forest-environment-01",
    title:
      "Maharashtra Vanrakshak - Forest, Wildlife & Environment Test 01 (वनरक्षक व पर्यावरण विशेष)",
    examType: "VANRAKSHAK",
    durationMinutes: 45,
    negativeMarks: 0,
    passingScore: 40,
    description:
      "वन्यजीव संरक्षण कायदा १९७२, महाराष्ट्रातील व्याघ्र प्रकल्प, राष्ट्रीय उद्याने व पर्यावरण चाचणी.",
    preferredSubjects: ["science", "geography"],
  },
  {
    slug: "vanrakshak-geography-science-02",
    title:
      "Forest Guard Maharashtra Geography, Biodiversity & GK Paper 02 (महाराष्ट्र भूगोल व वनसंपदा)",
    examType: "VANRAKSHAK",
    durationMinutes: 45,
    negativeMarks: 0,
    passingScore: 40,
    description:
      "सह्याद्री, सातपुडा, महाराष्ट्रातील नद्या, अभयारण्ये व वनस्पतीशास्त्रावर आधारित चाचणी.",
    preferredSubjects: ["geography", "science", "general-knowledge"],
  },
  {
    slug: "vanrakshak-tcs-aptitude-language-03",
    title:
      "Vanrakshak TCS CBT Marathi, English & Reasoning Set 03 (वनरक्षक भाषा व तर्कक्षमता चाचणी)",
    examType: "VANRAKSHAK",
    durationMinutes: 40,
    negativeMarks: 0,
    passingScore: 40,
    description:
      "वनरक्षक TCS संगणकीय परीक्षेच्या मराठी, इंग्रजी व बुद्धिमत्ता चाचणी घटकांचा सराव संच.",
    preferredSubjects: ["marathi", "english", "reasoning", "mathematics"],
  },

  // Saralseva Group C & D (3 LIVE Exams)
  {
    slug: "saralseva-group-c-d-mock-01",
    title:
      "Maharashtra Saralseva Group C & D Complete Mock Test 01 (सरळसेवा गट क व ड संपूर्ण चाचणी)",
    examType: "SARALSEVA",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0,
    passingScore: 40,
    description: "महाराष्ट्र शासन सर्व विभाग सरळसेवा व गट ड भरतीसाठी सर्वसमावेशक सराव परीक्षा.",
    preferredSubjects: ["marathi", "english", "general-knowledge", "science"],
  },
  {
    slug: "saralseva-krishi-pwd-gk-02",
    title: "Saralseva Krishi Sevak, PWD & WRD General Awareness Test 02 (कृषी सेवक व जलसंपदा भरती)",
    examType: "SARALSEVA",
    durationMinutes: 45,
    negativeMarks: 0,
    passingScore: 40,
    description:
      "कृषी विद्यापीठे, प्रकल्प धरणे, महाराष्ट्र खनिजे व शासकीय योजनांवर आधारित सराव परीक्षा.",
    preferredSubjects: ["geography", "economics", "general-knowledge", "science"],
  },
  {
    slug: "saralseva-tcs-ibps-reasoning-03",
    title:
      "TCS / IBPS Saralseva Quantitative Aptitude & Reasoning Special 03 (अंकगणित व बुद्धिमत्ता)",
    examType: "SARALSEVA",
    durationMinutes: 40,
    negativeMarks: 0,
    passingScore: 40,
    description: "वेळ-वेग-अंतर, नफा-तोटा, सरळव्याज, संख्यामालिका व तर्कशक्ती आधारित सराव संच.",
    preferredSubjects: ["mathematics", "reasoning"],
  },

  // Official Previous Year Solved Papers - PYQ (4 LIVE Exams)
  {
    slug: "pyq-mpsc-combine-2023-official",
    title:
      "MPSC Combine Group B & C Prelims Solved PYQ Paper (संयुक्त पूर्व परीक्षा मूळ प्रश्न संच)",
    examType: "PREVIOUS_YEAR",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0.25,
    passingScore: 45,
    description:
      "एमपीएससी संयुक्त गट ब व क पूर्व परीक्षेत विचारलेल्या अस्सल ऐतिहासिक व संवैधानिक प्रश्नांचा संच.",
    preferredSubjects: ["pyq-official", "history", "constitution", "economics"],
  },
  {
    slug: "pyq-mpsc-rajyaseva-2023-official",
    title: "MPSC Rajyaseva GS Prelims Solved PYQ Paper (राज्यसेवा पूर्व मूळ प्रश्न संच)",
    examType: "PREVIOUS_YEAR",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0.25,
    passingScore: 45,
    description:
      "एमपीएससी राज्यसेवा परीक्षेत विचारलेल्या विज्ञान, भूगोल आणि अर्थव्यवस्थेच्या प्रश्नांचा संच.",
    preferredSubjects: ["pyq-official", "geography", "science", "history"],
  },
  {
    slug: "pyq-police-constable-2023-official",
    title: "Maharashtra Police Bharti Solved PYQ Paper (महाराष्ट्र पोलीस भरती मूळ प्रश्न संच)",
    examType: "PREVIOUS_YEAR",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0,
    passingScore: 40,
    description:
      "पुणे, मुंबई व विविध जिल्हा पोलीस भरती प्रश्नपत्रिकांतील अस्सल विचारलेले प्रश्न व स्पष्टीकरण.",
    preferredSubjects: ["pyq-official", "marathi", "mathematics", "general-knowledge"],
  },
  {
    slug: "pyq-talathi-tcs-2023-official",
    title: "Maharashtra Talathi Bharti TCS Official Solved PYQ (तलाठी भरती TCS मूळ प्रश्न संच)",
    examType: "PREVIOUS_YEAR",
    questionCount: 100,
    durationMinutes: 90,
    negativeMarks: 0,
    passingScore: 45,
    description:
      "तलाठी भरती २०२३ मधील TCS शिफ्टमध्ये विचारलेल्या सामान्य ज्ञान, मराठी व इंग्रजी प्रश्नांचा संच.",
    preferredSubjects: ["pyq-official", "english", "marathi", "general-knowledge"],
  },
];
