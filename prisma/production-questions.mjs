import { questions, sources } from "./production-content.mjs";

// The official Legislative Department edition is used for constitutional questions.
export const constitutionSource =
  "https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf";

const articles = [
  ["14", "equality before law", "कायद्यापुढे समानता", "15", "17", "18"],
  [
    "15",
    "prohibition of discrimination on specified grounds",
    "निर्दिष्ट कारणांवरून भेदभावास मनाई",
    "14",
    "16",
    "18",
  ],
  [
    "16",
    "equality of opportunity in public employment",
    "सार्वजनिक नोकरीत समान संधी",
    "17",
    "19",
    "21",
  ],
  ["17", "abolition of untouchability", "अस्पृश्यता निवारण", "14", "18", "21"],
  ["18", "abolition of titles", "पदव्यांचे उच्चाटन", "15", "17", "19"],
  [
    "19",
    "certain freedoms including speech and expression",
    "अभिव्यक्ती स्वातंत्र्यासह काही स्वातंत्र्ये",
    "20",
    "21",
    "22",
  ],
  [
    "20",
    "protection in respect of conviction for offences",
    "अपराधाबद्दल दोषसिद्धीच्या संदर्भात संरक्षण",
    "19",
    "21",
    "23",
  ],
  [
    "22",
    "protection against arrest and detention in certain cases",
    "काही प्रकरणांत अटक व स्थानबद्धतेपासून संरक्षण",
    "21",
    "23",
    "24",
  ],
  [
    "23",
    "prohibition of trafficking and forced labour",
    "मानवी वाहतूक व सक्तीच्या श्रमास मनाई",
    "22",
    "24",
    "25",
  ],
  [
    "24",
    "prohibition of employment of children in factories and similar work",
    "कारखान्यांतील बालकामास मनाई",
    "21A",
    "23",
    "25",
  ],
  [
    "25",
    "freedom of conscience and religion",
    "सदसद्विवेकबुद्धी व धर्मस्वातंत्र्य",
    "26",
    "28",
    "32",
  ],
  ["26", "management of religious affairs", "धार्मिक व्यवहारांचे व्यवस्थापन", "25", "27", "28"],
  [
    "27",
    "freedom from taxes specifically for promotion of a particular religion",
    "विशिष्ट धर्माच्या प्रसारासाठीच्या करासंबंधी स्वातंत्र्य",
    "25",
    "26",
    "28",
  ],
  [
    "28",
    "attendance at religious instruction or worship in certain educational institutions",
    "काही शिक्षणसंस्थांतील धार्मिक शिक्षण किंवा उपासनेला उपस्थिती",
    "25",
    "26",
    "27",
  ],
  [
    "29",
    "protection of the interests of minorities",
    "अल्पसंख्याकांच्या हितसंबंधांचे संरक्षण",
    "28",
    "30",
    "32",
  ],
  [
    "30",
    "the right of minorities to establish and administer educational institutions",
    "अल्पसंख्याकांना शिक्षणसंस्था स्थापन व चालवण्याचा अधिकार",
    "29",
    "32",
    "45",
  ],
];

export const allQuestions = [
  ...questions,
  ...articles.map(([number, topic, topicMr, ...others]) => [
    "sourced-indian-polity",
    "Which constitutional article concerns " + topic + "?",
    topicMr + " यासंबंधी घटनात्मक तरतूद कोणत्या अनुच्छेदात आहे?",
    ["Article " + number, "अनुच्छेद " + number],
    others.map((n) => ["Article " + n, "अनुच्छेद " + n]),
    "Article " +
      number +
      " concerns " +
      topic +
      ". Read the full article for its scope and qualifications.",
    "अनुच्छेद " + number + " मध्ये " + topicMr + " याबाबत तरतूद आहे. पूर्ण मजकूर वाचा.",
    "constitution",
  ]),
];
