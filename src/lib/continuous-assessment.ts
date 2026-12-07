import type { Period } from "./periods";
import {
  EXPLORE,
  FILL,
  ITEMS,
  MATCH_A,
  MATCH_B,
  MCQ,
  SORT_ITEMS,
  TF,
  WORD_BANK,
} from "./assessment-data";
import {
  BINS_FIRE,
  BINS_WATER,
  C2_FILL,
  C2_ITEMS,
  C2_MATCH,
  C2_MCQ,
  C2_TF,
  C2_WORDS,
  FLOW,
  ROLEPLAY,
  type Q,
} from "./c2ch22-data";
import { validateTool, type Tool } from "./tool-schema";

export type CaRubricSchemeId = "class_1_2_all_50" | "class_3_5_general_30" | "class_3_5_special_50";

export type CaComponentId = "textbook_work" | "classwork" | "language" | "class_test";

export type CaItemKey =
  "task_1" | "task_2" | "item_3" | "item_4" | "mcq" | "fill_blanks" | "true_false" | "matching";

export type CaIconKey =
  | "textbook_guide_work"
  | "classwork_activity"
  | "language_comprehension"
  | "class_test"
  | "task_01"
  | "task_02"
  | "item_03_classwork"
  | "item_04_language"
  | "multiple_choice"
  | "fill_in_the_blanks"
  | "true_false"
  | "matching";

export const CA_ICON_PATHS: Record<CaIconKey, { fileName: string; path: string; alt: string }> = {
  textbook_guide_work: {
    fileName: "01_textbook_guide_work.png",
    path: "/allicon/continuous_assessment_icons/01_textbook_guide_work.png",
    alt: "পাঠ্যপুস্তক/সহায়িকার কাজ",
  },
  classwork_activity: {
    fileName: "02_classwork_activity.png",
    path: "/allicon/continuous_assessment_icons/02_classwork_activity.png",
    alt: "শ্রেণিকাজে সক্রিয়তা",
  },
  language_comprehension: {
    fileName: "03_language_comprehension.png",
    path: "/allicon/continuous_assessment_icons/03_language_comprehension.png",
    alt: "ভাষাদক্ষতা/বোধগম্যতা",
  },
  class_test: {
    fileName: "04_class_test.png",
    path: "/allicon/continuous_assessment_icons/04_class_test.png",
    alt: "ক্লাস টেস্ট",
  },
  task_01: {
    fileName: "05_task_01.png",
    path: "/allicon/continuous_assessment_icons/05_task_01.png",
    alt: "কাজ–০১",
  },
  task_02: {
    fileName: "06_task_02.png",
    path: "/allicon/continuous_assessment_icons/06_task_02.png",
    alt: "কাজ–০২",
  },
  item_03_classwork: {
    fileName: "07_item_03_classwork.png",
    path: "/allicon/continuous_assessment_icons/07_item_03_classwork.png",
    alt: "আইটেম–০৩",
  },
  item_04_language: {
    fileName: "08_item_04_language.png",
    path: "/allicon/continuous_assessment_icons/08_item_04_language.png",
    alt: "আইটেম–০৪",
  },
  multiple_choice: {
    fileName: "09_multiple_choice.png",
    path: "/allicon/continuous_assessment_icons/09_multiple_choice.png",
    alt: "বহুনির্বাচনী প্রশ্ন",
  },
  fill_in_the_blanks: {
    fileName: "10_fill_in_the_blanks.png",
    path: "/allicon/continuous_assessment_icons/10_fill_in_the_blanks.png",
    alt: "শূন্যস্থান পূরণ",
  },
  true_false: {
    fileName: "11_true_false.png",
    path: "/allicon/continuous_assessment_icons/11_true_false.png",
    alt: "শুদ্ধ/অশুদ্ধ",
  },
  matching: {
    fileName: "12_matching.png",
    path: "/allicon/continuous_assessment_icons/12_matching.png",
    alt: "মিলকরণ",
  },
};

export type CaRubricItemSpec = {
  order: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  key: CaItemKey;
  componentId: CaComponentId;
  componentTitle: string;
  title: string;
  icon: CaIconKey;
  maxMarks: number;
  autoGraded: boolean;
  questionCount?: number | undefined;
};

export type CaRubricComponentSpec = {
  id: CaComponentId;
  title: string;
  icon: CaIconKey;
  maxMarks: number;
  itemCount: number;
  accentClass: string;
};

export type CaRubricScheme = {
  id: CaRubricSchemeId;
  label: string;
  description: string;
  totalMarks: 30 | 50;
  components: CaRubricComponentSpec[];
  items: CaRubricItemSpec[];
};

const SPECIAL_SUBJECT_KEYWORDS = ["শারীরিক ও মানসিক স্বাস্থ্য", "শিল্পকলা"];
const CLASS_1_2_NAMES = new Set(["প্রথম", "দ্বিতীয়", "দ্বিতীয়"]);

export function isSpecialAssessmentSubject(subjectName: string): boolean {
  const s = subjectName.trim();
  return SPECIAL_SUBJECT_KEYWORDS.some((kw) => s.includes(kw));
}

export function resolveCaRubricScheme(className: string, subjectName: string): CaRubricScheme {
  const cls = className.trim();
  const subj = subjectName.trim();
  const isClass12 = CLASS_1_2_NAMES.has(cls);
  const isSpecial = isSpecialAssessmentSubject(subj);
  const isFifty = isClass12 || isSpecial;

  const schemeId: CaRubricSchemeId = isClass12
    ? "class_1_2_all_50"
    : isSpecial
      ? "class_3_5_special_50"
      : "class_3_5_general_30";

  const label =
    schemeId === "class_1_2_all_50"
      ? "কাঠামো A — প্রথম ও দ্বিতীয় শ্রেণি (সকল বিষয়)"
      : schemeId === "class_3_5_special_50"
        ? "কাঠামো C — তৃতীয়–পঞ্চম শ্রেণির বিশেষ বিষয়"
        : "কাঠামো B — তৃতীয়–পঞ্চম শ্রেণির সাধারণ বিষয়";

  const description = isFifty
    ? "পূর্ণমান ৫০ (পাঠ্যপুস্তক ২০ + শ্রেণিকাজ ৫ + ভাষাদক্ষতা ৫ + ক্লাস টেস্ট ২০)"
    : "পূর্ণমান ৩০ (পাঠ্যপুস্তক ১০ + শ্রেণিকাজ ৫ + ভাষাদক্ষতা ৫ + ক্লাস টেস্ট ১০)";

  const taskMarks = isFifty ? 10 : 5;
  const testItemMarks = isFifty ? 5 : 2.5;

  const components: CaRubricComponentSpec[] = [
    {
      id: "textbook_work",
      title: "পাঠ্যপুস্তক/সহায়িকার কাজ",
      icon: "textbook_guide_work",
      maxMarks: isFifty ? 20 : 10,
      itemCount: 2,
      accentClass: "border-emerald-400/70 bg-emerald-50/70",
    },
    {
      id: "classwork",
      title: "শ্রেণিকাজে সক্রিয়তা",
      icon: "classwork_activity",
      maxMarks: 5,
      itemCount: 1,
      accentClass: "border-sky-400/70 bg-sky-50/70",
    },
    {
      id: "language",
      title: "ভাষাদক্ষতা/বোধগম্যতা",
      icon: "language_comprehension",
      maxMarks: 5,
      itemCount: 1,
      accentClass: "border-amber-400/70 bg-amber-50/70",
    },
    {
      id: "class_test",
      title: "ক্লাস টেস্ট",
      icon: "class_test",
      maxMarks: isFifty ? 20 : 10,
      itemCount: 4,
      accentClass: "border-rose-400/70 bg-rose-50/70",
    },
  ];

  const items: CaRubricItemSpec[] = [
    {
      order: 1,
      key: "task_1",
      componentId: "textbook_work",
      componentTitle: "পাঠ্যপুস্তক/সহায়িকার কাজ",
      title: "কাজ–০১",
      icon: "task_01",
      maxMarks: taskMarks,
      autoGraded: false,
    },
    {
      order: 2,
      key: "task_2",
      componentId: "textbook_work",
      componentTitle: "পাঠ্যপুস্তক/সহায়িকার কাজ",
      title: "কাজ–০২",
      icon: "task_02",
      maxMarks: taskMarks,
      autoGraded: false,
    },
    {
      order: 3,
      key: "item_3",
      componentId: "classwork",
      componentTitle: "শ্রেণিকাজে সক্রিয়তা",
      title: "আইটেম–০৩",
      icon: "item_03_classwork",
      maxMarks: 5,
      autoGraded: false,
    },
    {
      order: 4,
      key: "item_4",
      componentId: "language",
      componentTitle: "ভাষাদক্ষতা/বোধগম্যতা",
      title: "আইটেম–০৪",
      icon: "item_04_language",
      maxMarks: 5,
      autoGraded: false,
    },
    {
      order: 5,
      key: "mcq",
      componentId: "class_test",
      componentTitle: "ক্লাস টেস্ট",
      title: "বহুনির্বাচনী প্রশ্ন",
      icon: "multiple_choice",
      maxMarks: testItemMarks,
      autoGraded: true,
      questionCount: 5,
    },
    {
      order: 6,
      key: "fill_blanks",
      componentId: "class_test",
      componentTitle: "ক্লাস টেস্ট",
      title: "শূন্যস্থান পূরণ",
      icon: "fill_in_the_blanks",
      maxMarks: testItemMarks,
      autoGraded: true,
      questionCount: 5,
    },
    {
      order: 7,
      key: "true_false",
      componentId: "class_test",
      componentTitle: "ক্লাস টেস্ট",
      title: "শুদ্ধ/অশুদ্ধ",
      icon: "true_false",
      maxMarks: testItemMarks,
      autoGraded: true,
      questionCount: 5,
    },
    {
      order: 8,
      key: "matching",
      componentId: "class_test",
      componentTitle: "ক্লাস টেস্ট",
      title: "মিলকরণ",
      icon: "matching",
      maxMarks: testItemMarks,
      autoGraded: true,
      questionCount: 5,
    },
  ];

  return {
    id: schemeId,
    label,
    description,
    totalMarks: isFifty ? 50 : 30,
    components,
    items,
  };
}

/** Deterministic non-colliding integer item_id for public.results (<= ~110M, safe for int4). */
export function caItemId(
  c: number,
  s: number,
  k: number,
  p: number,
  itemOrder: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
): number {
  const safeC = Math.max(0, Math.min(9, c));
  const safeS = Math.max(0, Math.min(19, s));
  const safeK = Math.max(0, Math.min(99, k));
  const safeP = Math.max(0, Math.min(99, p));
  return 100_000_000 + (((safeC * 20 + safeS) * 100 + safeK) * 100 + safeP) * 10 + itemOrder;
}

export function roundCaMark(val: number): number {
  return Math.round(val * 100) / 100;
}

export function clampCaMark(
  raw: number,
  maxMarks: number,
): { ok: true; value: number } | { ok: false; error: string } {
  if (!Number.isFinite(raw)) {
    return { ok: false, error: "বৈধ সংখ্যা লিখুন।" };
  }
  if (raw < 0) {
    return { ok: false, error: "নম্বর ০-এর কম হতে পারবে না।" };
  }
  if (raw > maxMarks) {
    return { ok: false, error: `প্রাপ্ত নম্বর সর্বোচ্চ পূর্ণমান (${maxMarks}) অতিক্রম করতে পারবে না।` };
  }
  return { ok: true, value: roundCaMark(raw) };
}

export function formatCaMarkBn(val: number): string {
  const rounded = roundCaMark(val);
  const str = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0$/, "");
  return str.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]!);
}

export type CaMcqQuestion = {
  id: string;
  question: string;
  options: [string, string];
  correctIndex: 0 | 1;
};

export type CaFillBlankRow = {
  id: string;
  before: string;
  after: string;
  answer: string;
};

export type CaTrueFalseRow = {
  id: string;
  statement: string;
  answer: "শুদ্ধ" | "অশুদ্ধ";
};

export type CaMatchPair = {
  id: string;
  leftText: string;
  rightText: string;
};

export type CaInteractiveGameType =
  "dialogue_match" | "sentence_builder" | "tap_choice" | "counting_match" | "creative_sorting";

export type CaInteractiveItem = {
  id?: string | undefined;
  prompt?: string | undefined;
  question?: string | undefined;
  speechText?: string | undefined;
  image?: string | undefined;
  objectImage?: string | undefined;
  icon?: string | undefined;
  label?: string | undefined;
  count?: number | undefined;
  options?: string[] | undefined;
  correctIndex?: number | undefined;
  correctSentence?: string | undefined;
  isCorrect?: boolean | undefined;
  audioText?: string | undefined;
};

export type CaInteractiveConfig = {
  title?: string | undefined;
  gameType: CaInteractiveGameType;
  marks?: number | undefined;
  image?: string | undefined;
  lang?: "bn-BD" | "en-US" | undefined;
  items?: CaInteractiveItem[] | undefined;
};

export type CaWrittenItemConfig = {
  workTitle: string;
  bookName: string;
  pageNumber: string;
  instruction: string;
  prompts: string[];
  interactive?: CaInteractiveConfig | undefined;
};

export type CaLessonConfig = {
  version: 1;
  className: string;
  subjectName: string;
  chapterName: string;
  lessonTitle: string;
  slideBackground?: string | undefined;
  task_1: CaWrittenItemConfig;
  task_2: CaWrittenItemConfig;
  item_3: CaWrittenItemConfig;
  item_4: CaWrittenItemConfig;
  mcq: CaMcqQuestion[];
  fill: {
    wordBank: string[];
    items: CaFillBlankRow[];
  };
  true_false: CaTrueFalseRow[];
  matching: CaMatchPair[];
};

export type CaItemSubmission = {
  itemKey: CaItemKey;
  score: number | null;
  autoScore: number | null;
  maxMarks: number;
  pending: boolean;
  completionStatus: "completed" | "pending_review" | "not_started";
  studentAnswer: unknown;
  manualOverride?: boolean | undefined;
  teacherNote?: string | undefined;
  assessedAt: string;
  academicYear: string;
};

export type CaScoreSummary = {
  totalObtained: number;
  totalMax: 30 | 50;
  percentage: number;
  completedCount: number;
  pendingCount: number;
  incompleteCount: number;
  isFullyAssessed: boolean;
  byComponent: Record<
    CaComponentId,
    {
      obtained: number;
      maxMarks: number;
      completedItems: number;
      totalItems: number;
      status: "completed" | "partial" | "pending" | "not_started";
    }
  >;
  byItem: Record<
    CaItemKey,
    {
      obtained: number | null;
      maxMarks: number;
      status: "completed" | "pending_review" | "not_started";
    }
  >;
};

export function computeCaSummary(
  rubric: CaRubricScheme,
  submissions: Partial<Record<CaItemKey, CaItemSubmission>>,
): CaScoreSummary {
  const byItem = {} as CaScoreSummary["byItem"];
  const byComponent = {} as CaScoreSummary["byComponent"];

  for (const comp of rubric.components) {
    byComponent[comp.id] = {
      obtained: 0,
      maxMarks: comp.maxMarks,
      completedItems: 0,
      totalItems: comp.itemCount,
      status: "not_started",
    };
  }

  let totalObtained = 0;
  let completedCount = 0;
  let pendingCount = 0;

  for (const item of rubric.items) {
    const sub = submissions[item.key];
    const bounded =
      sub && sub.score !== null
        ? Math.max(0, Math.min(item.maxMarks, roundCaMark(sub.score)))
        : null;
    const status: "completed" | "pending_review" | "not_started" = !sub
      ? "not_started"
      : sub.pending || bounded === null
        ? "pending_review"
        : "completed";

    byItem[item.key] = {
      obtained: bounded,
      maxMarks: item.maxMarks,
      status,
    };

    if (status === "completed" && bounded !== null) {
      completedCount += 1;
      totalObtained = roundCaMark(totalObtained + bounded);
      byComponent[item.componentId].obtained = roundCaMark(
        byComponent[item.componentId].obtained + bounded,
      );
      byComponent[item.componentId].completedItems += 1;
    } else if (status === "pending_review") {
      pendingCount += 1;
    }
  }

  for (const comp of rubric.components) {
    const cItems = rubric.items.filter((i) => i.componentId === comp.id);
    const hasPending = cItems.some((i) => byItem[i.key].status === "pending_review");
    const done = byComponent[comp.id].completedItems;
    byComponent[comp.id].status =
      done === comp.itemCount
        ? "completed"
        : hasPending
          ? "pending"
          : done > 0
            ? "partial"
            : "not_started";
  }

  const incompleteCount = rubric.items.length - completedCount;
  return {
    totalObtained: Math.min(rubric.totalMarks, roundCaMark(totalObtained)),
    totalMax: rubric.totalMarks,
    percentage: Math.round((totalObtained / rubric.totalMarks) * 100),
    completedCount,
    pendingCount,
    incompleteCount,
    isFullyAssessed: completedCount === rubric.items.length,
    byComponent,
    byItem,
  };
}

export function scoreCaMcq(
  answers: (0 | 1 | null)[],
  qs: CaMcqQuestion[],
  maxMarks: number,
): number {
  if (!qs.length) return 0;
  const correct = qs.filter((q, idx) => answers[idx] === q.correctIndex).length;
  return roundCaMark((correct / qs.length) * maxMarks);
}

export function scoreCaFill(
  answers: (string | null)[],
  rows: CaFillBlankRow[],
  maxMarks: number,
): number {
  if (!rows.length) return 0;
  const correct = rows.filter((r, idx) => (answers[idx] || "").trim() === r.answer.trim()).length;
  return roundCaMark((correct / rows.length) * maxMarks);
}

export function scoreCaTrueFalse(
  answers: ("শুদ্ধ" | "অশুদ্ধ" | null)[],
  rows: CaTrueFalseRow[],
  maxMarks: number,
): number {
  if (!rows.length) return 0;
  const correct = rows.filter((r, idx) => answers[idx] === r.answer).length;
  return roundCaMark((correct / rows.length) * maxMarks);
}

export function scoreCaMatching(
  placedRightIds: Record<string, string>,
  pairs: CaMatchPair[],
  maxMarks: number,
): number {
  if (!pairs.length) return 0;
  const correct = pairs.filter((pair) => placedRightIds[pair.id] === pair.id).length;
  return roundCaMark((correct / pairs.length) * maxMarks);
}

const VALID_INTERACTIVE_GAME_TYPES: ReadonlySet<CaInteractiveGameType> = new Set([
  "dialogue_match",
  "sentence_builder",
  "tap_choice",
  "counting_match",
  "creative_sorting",
]);

export function resolveCaWebpAsset(
  rawPath?: string,
  fallback = "/allicon/slidetitle_icons/icon_excersize.webp",
): string {
  const s = (rawPath || "").trim();
  if (!s) return fallback;
  if (
    s.startsWith("/allicon/") ||
    s.startsWith("http://") ||
    s.startsWith("https://") ||
    s.startsWith("/")
  ) {
    return s;
  }
  const clean = s.replace(/^\.?\//, "");
  return clean.startsWith("allicon/") ? `/${clean}` : `/allicon/${clean}`;
}

export function scoreCaInteractiveChoice(
  selectedIndices: (number | null)[],
  items: CaInteractiveItem[],
  maxMarks: number,
): number {
  if (!items.length) return roundCaMark(maxMarks);
  let gradable = 0;
  let correct = 0;
  items.forEach((item, idx) => {
    if (
      typeof item.correctIndex === "number" &&
      Array.isArray(item.options) &&
      item.options.length > 0
    ) {
      gradable++;
      if (selectedIndices[idx] === item.correctIndex) correct++;
    }
  });
  if (gradable === 0) return roundCaMark(maxMarks);
  return roundCaMark((correct / gradable) * maxMarks);
}

export function scoreCaInteractiveSorting(
  selectedKeys: Set<string> | string[],
  items: CaInteractiveItem[],
  maxMarks: number,
): {
  score: number;
  allValidSelected: boolean;
  wrongSelectedCount: number;
  validTotal: number;
  validSelected: number;
} {
  const chosen = selectedKeys instanceof Set ? selectedKeys : new Set(selectedKeys);
  const validIndices: string[] = [];
  let validSelected = 0;
  let wrongSelectedCount = 0;

  items.forEach((item, idx) => {
    const key = item.id || String(idx);
    const isValid = item.isCorrect !== false;
    if (isValid) {
      validIndices.push(key);
      if (chosen.has(key)) validSelected++;
    } else if (chosen.has(key)) {
      wrongSelectedCount++;
    }
  });

  if (validIndices.length === 0) {
    return {
      score: roundCaMark(maxMarks),
      allValidSelected: true,
      wrongSelectedCount: 0,
      validTotal: 0,
      validSelected: 0,
    };
  }

  const allValidSelected = validSelected === validIndices.length && wrongSelectedCount === 0;
  if (allValidSelected) {
    return {
      score: roundCaMark(maxMarks),
      allValidSelected: true,
      wrongSelectedCount: 0,
      validTotal: validIndices.length,
      validSelected,
    };
  }

  const net = Math.max(0, validSelected - wrongSelectedCount * 0.5);
  return {
    score: roundCaMark((net / validIndices.length) * maxMarks),
    allValidSelected: false,
    wrongSelectedCount,
    validTotal: validIndices.length,
    validSelected,
  };
}

function cleanPageLabel(rawPage?: string): string {
  const s = (rawPage || "").trim();
  if (!s) return "";
  return s;
}

function cleanTopicLabel(chapterName: string, lessonTitle?: string): string {
  const raw = (lessonTitle || chapterName || "নির্ধারিত পাঠ").trim();
  return raw.replace(/^পাঠ\s*শিরোনাম\s*(?::|ঃ|-)*\s*/i, "").trim();
}

function toTwoOptionMcq(qs: Q[]): CaMcqQuestion[] {
  return qs.slice(0, 5).map((q, idx) => {
    const correctOpt = q.answer;
    const wrongOpt = q.options.map((o) => o[0]).find((opt) => opt !== correctOpt) || "অন্য বিকল্প";
    const placeFirst = idx % 2 === 0;
    return {
      id: `mcq_${idx + 1}`,
      question: q.q,
      options: placeFirst ? [correctOpt, wrongOpt] : [wrongOpt, correctOpt],
      correctIndex: placeFirst ? 0 : 1,
    };
  });
}

function convertMatchObject(m: {
  left: { id: string; label: string }[];
  right: { id: string; label: string }[];
  answer: Record<string, string>;
}): CaMatchPair[] {
  const rightById = new Map(m.right.map((r) => [r.id, r.label]));
  return m.left.slice(0, 5).map((l, idx) => ({
    id: `m_${idx + 1}`,
    leftText: l.label,
    rightText: rightById.get(m.answer[l.id] || "") || m.right[idx]?.label || l.label,
  }));
}

export function convertLegacyToolToCaConfig(
  rawTool: unknown,
  base: CaLessonConfig,
): CaLessonConfig {
  const parsed = validateTool(rawTool);
  if (!parsed.ok) return base;
  const tool: Tool = parsed.tool;
  const next: CaLessonConfig = structuredClone(base);

  const guideItems = tool.items.filter((i) => i.section === "guide");
  const classItems = tool.items.filter((i) => i.section === "classroom");
  const pracItems = tool.items.filter((i) => i.section === "practical");

  if (guideItems[0]) {
    next.task_1 = {
      ...next.task_1,
      workTitle: guideItems[0].title,
      instruction: guideItems[0].instruction,
    };
  }
  if (guideItems[1]) {
    next.task_2 = {
      ...next.task_2,
      workTitle: guideItems[1].title,
      instruction: guideItems[1].instruction,
    };
  }
  if (classItems[0]) {
    next.item_3 = {
      ...next.item_3,
      workTitle: classItems[0].title,
      instruction: classItems[0].instruction,
    };
  }
  if (pracItems[0]) {
    next.item_4 = {
      ...next.item_4,
      workTitle: pracItems[0].title,
      instruction: pracItems[0].instruction,
    };
  }

  const mcqItem = tool.items.find((i) => i.kind === "mcq");
  if (mcqItem && Array.isArray(mcqItem.data?.qs) && mcqItem.data.qs.length > 0) {
    const converted = toTwoOptionMcq(mcqItem.data.qs as Q[]);
    while (converted.length < 5 && next.mcq[converted.length]) {
      converted.push(next.mcq[converted.length]!);
    }
    next.mcq = converted;
  }

  const fillItem = tool.items.find((i) => i.kind === "fill");
  if (fillItem && Array.isArray(fillItem.data?.items) && fillItem.data.items.length > 0) {
    const fi = fillItem.data.items as { before: string; after: string; accept: string[] }[];
    const rows: CaFillBlankRow[] = fi.slice(0, 5).map((r, idx) => ({
      id: `fb_${idx + 1}`,
      before: r.before,
      after: r.after,
      answer: r.accept[0] || "",
    }));
    while (rows.length < 5 && next.fill.items[rows.length]) {
      rows.push(next.fill.items[rows.length]!);
    }
    const wb =
      Array.isArray(fillItem.data.words) && fillItem.data.words.length > 0
        ? (fillItem.data.words as string[]).slice(0, 6)
        : rows.map((r) => r.answer).filter(Boolean);
    next.fill = { wordBank: wb, items: rows };
  }

  const tfItem = tool.items.find((i) => i.kind === "tf");
  if (tfItem && Array.isArray(tfItem.data?.qs) && tfItem.data.qs.length > 0) {
    const rows: CaTrueFalseRow[] = (tfItem.data.qs as Q[]).slice(0, 5).map((q, idx) => ({
      id: `tf_${idx + 1}`,
      statement: q.q,
      answer: q.answer === "অশুদ্ধ" ? "অশুদ্ধ" : "শুদ্ধ",
    }));
    while (rows.length < 5 && next.true_false[rows.length]) {
      rows.push(next.true_false[rows.length]!);
    }
    next.true_false = rows;
  }

  const matchItem = tool.items.find((i) => i.kind === "match");
  if (
    matchItem &&
    Array.isArray(matchItem.data?.left) &&
    Array.isArray(matchItem.data?.right) &&
    matchItem.data?.answer
  ) {
    const pairs = convertMatchObject(matchItem.data);
    while (pairs.length < 5 && next.matching[pairs.length]) {
      pairs.push(next.matching[pairs.length]!);
    }
    next.matching = pairs;
  }

  return next;
}

export function buildDefaultCaConfig(ctx: {
  className: string;
  subjectName: string;
  chapterName: string;
  period?: Period | undefined;
  tbPage?: string | undefined;
  tgPage?: string | undefined;
  chapterKey?: string | undefined;
}): CaLessonConfig {
  const topic = cleanTopicLabel(ctx.chapterName, ctx.period?.title);
  const tbPage = cleanPageLabel(ctx.tbPage || ctx.period?.tb);
  const tgPage = cleanPageLabel(ctx.tgPage || ctx.period?.tg);
  const isEnglish = ctx.subjectName.toLowerCase().includes("english");
  const isMath = ctx.subjectName.includes("গণিত");

  if (ctx.chapterKey === "0/3/0") {
    return {
      version: 1,
      className: ctx.className,
      subjectName: ctx.subjectName,
      chapterName: ctx.chapterName,
      lessonTitle: topic,
      task_1: {
        workTitle: `কাজ–০১: ${ITEMS[0]!.title}`,
        bookName: `${ctx.subjectName} (${ctx.className} শ্রেণি)`,
        pageNumber: tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
        instruction: ITEMS[0]!.instruction,
        prompts: SORT_ITEMS.slice(0, 5).map(
          (s) => `${s.label} — ${s.group === "n" ? "প্রাকৃতিক" : "সামাজিক"} উপাদান`,
        ),
      },
      task_2: {
        workTitle: `কাজ–০২: ${ITEMS[1]!.title}`,
        bookName: `শিক্ষক সহায়িকা ও পাঠ্যবই — ${ctx.subjectName}`,
        pageNumber: tgPage || tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
        instruction: ITEMS[1]!.instruction,
        prompts: MATCH_A.left.map((l, i) => `${l.label} → ${MATCH_A.right[i]?.label ?? ""}`),
      },
      item_3: {
        workTitle: `আইটেম–০৩: ${ITEMS[2]!.title}`,
        bookName: ctx.subjectName,
        pageNumber: tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
        instruction: ITEMS[2]!.instruction,
        prompts: EXPLORE.slice(0, 5).map((e) => `বিদ্যালয়ের পরিবেশে '${e.label}' চিহ্নিত করেছে`),
      },
      item_4: {
        workTitle: `আইটেম–০৪: ${ITEMS[3]!.title}`,
        bookName: ctx.subjectName,
        pageNumber: tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
        instruction: ITEMS[3]!.instruction,
        prompts: [
          "কমপক্ষে দুটি প্রাকৃতিক পরিবেশের উপাদান যুক্ত ও বর্ণনা করেছে।",
          "কমপক্ষে দুটি সামাজিক পরিবেশের উপাদান যুক্ত ও বর্ণনা করেছে।",
        ],
      },
      mcq: toTwoOptionMcq(MCQ),
      fill: {
        wordBank: WORD_BANK.slice(0, 5),
        items: FILL.map((f, idx) => ({
          id: `fb_${idx + 1}`,
          before: f.before || `${idx + 1}.`,
          after: f.after,
          answer: f.accept[0]!,
        })),
      },
      true_false: TF.map((t, idx) => ({
        id: `tf_${idx + 1}`,
        statement: `${idx + 1}. ${t.s}`,
        answer: t.a === "অশুদ্ধ" ? "অশুদ্ধ" : "শুদ্ধ",
      })),
      matching: convertMatchObject(MATCH_B),
    };
  }

  if (ctx.chapterKey === "1/3/20") {
    return {
      version: 1,
      className: ctx.className,
      subjectName: ctx.subjectName,
      chapterName: ctx.chapterName,
      lessonTitle: topic,
      task_1: {
        workTitle: `কাজ–০১: ${C2_ITEMS[0]!.title}`,
        bookName: `${ctx.subjectName} (${ctx.className} শ্রেণি)`,
        pageNumber: tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
        instruction: C2_ITEMS[0]!.instruction,
        prompts: BINS_FIRE.cards.slice(0, 4).map((c) => c.label),
      },
      task_2: {
        workTitle: `কাজ–০২: ${C2_ITEMS[1]!.title}`,
        bookName: `শিক্ষক সহায়িকা ও পাঠ্যবই — ${ctx.subjectName}`,
        pageNumber: tgPage || tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
        instruction: C2_ITEMS[1]!.instruction,
        prompts: BINS_WATER.cards.slice(0, 4).map((c) => c.label),
      },
      item_3: {
        workTitle: `আইটেম–০৩: ${C2_ITEMS[2]!.title}`,
        bookName: ctx.subjectName,
        pageNumber: tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
        instruction: C2_ITEMS[2]!.instruction,
        prompts: ROLEPLAY.cards.slice(0, 4).map((c) => c.label),
      },
      item_4: {
        workTitle: `আইটেম–০৪: ${C2_ITEMS[3]!.title}`,
        bookName: ctx.subjectName,
        pageNumber: tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
        instruction: C2_ITEMS[3]!.instruction,
        prompts: FLOW.cards.slice(0, 4).map((c) => c.label),
      },
      mcq: toTwoOptionMcq(C2_MCQ),
      fill: {
        wordBank: C2_WORDS,
        items: C2_FILL.map((f, idx) => ({
          id: `fb_${idx + 1}`,
          before: f.before || `${idx + 1}.`,
          after: f.after,
          answer: f.accept[0]!,
        })),
      },
      true_false: C2_TF.map((t, idx) => ({
        id: `tf_${idx + 1}`,
        statement: `${idx + 1}. ${t.q}`,
        answer: t.answer === "অশুদ্ধ" ? "অশুদ্ধ" : "শুদ্ধ",
      })),
      matching: convertMatchObject(C2_MATCH),
    };
  }

  const task1: CaWrittenItemConfig = {
    workTitle: `পাঠ্যপুস্তক কাজ–০১: ${topic}`,
    bookName: `${ctx.subjectName} (${ctx.className} শ্রেণি)`,
    pageNumber: tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
    instruction:
      "নির্ধারিত পাঠ্যবইয়ের পৃষ্ঠা দেখে মূল কাজটি খাতায়/কার্ডে সম্পন্ন করো এবং প্রয়োজনীয় তথ্য লেখো।",
    prompts: [
      `পাঠ "${topic}" থেকে প্রধান বিষয়টি নিজের ভাষায় লেখো।`,
      "পাঠ্যপুস্তকের নির্ধারিত অংশের অনুশীলনী কাজ সম্পন্ন করো।",
    ],
  };

  const task2: CaWrittenItemConfig = {
    workTitle: `সহায়িকা / অনুশীলন কাজ–০২: ${topic}`,
    bookName: `শিক্ষক সহায়িকা ও পাঠ্যবই — ${ctx.subjectName}`,
    pageNumber: tgPage || tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
    instruction: "শিক্ষকের নির্দেশনা ও সহায়িকার ধাপ অনুসরণ করে দ্বিতীয় কাজটি সম্পন্ন করো।",
    prompts: [
      `পাঠ "${topic}" অনুযায়ী প্রদত্ত উদাহরণ বা সমস্যাটি সমাধান করো।`,
      "শিক্ষকের নিকট কাজটি উপস্থাপন করো।",
    ],
  };

  const item3: CaWrittenItemConfig = {
    workTitle: `শ্রেণিকাজে সক্রিয়তা: ${topic}`,
    bookName: ctx.subjectName,
    pageNumber: tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
    instruction: "শ্রেণিকক্ষে প্রশ্নোত্তর, একক ও দলীয় কাজে অংশগ্রহণের ভিত্তিতে শিক্ষক নম্বর প্রদান করবেন।",
    prompts: [
      "শ্রেণির আলোচনায় মনোযোগ দিয়ে অংশগ্রহণ করেছে।",
      "সহপাঠীদের সাথে সহযোগিতামূলক কাজ সম্পন্ন করেছে।",
      "শিক্ষকের প্রশ্নের উত্তর সক্রিয়ভাবে দিয়েছে।",
    ],
  };

  const item4: CaWrittenItemConfig = {
    workTitle: `ভাষাদক্ষতা ও বোধগম্যতা: ${topic}`,
    bookName: ctx.subjectName,
    pageNumber: tbPage || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
    instruction: "পাঠ্যবইয়ের অংশটুকু শুদ্ধভাবে পড়া, বোঝা এবং নিজের ভাষায় প্রকাশ করার দক্ষতা যাচাই।",
    prompts: [
      "শুদ্ধ উচ্চারণ ও স্পষ্ট ভাষায় পাঠের মূলভাব বলতে পারা।",
      `"${topic}" সম্পর্কিত একটি অর্থপূর্ণ বাক্য/ব্যাখ্যা নিজ ভাষায় লেখা।`,
    ],
  };

  const mcq: CaMcqQuestion[] = isEnglish
    ? [
        {
          id: "mcq_1",
          question: `1. What is the main lesson topic for "${topic}"?`,
          options: [topic, "Unrelated topic"],
          correctIndex: 0,
        },
        {
          id: "mcq_2",
          question: `2. Which subject does "${ctx.chapterName}" belong to?`,
          options: [ctx.subjectName, "Mathematics"],
          correctIndex: 0,
        },
        {
          id: "mcq_3",
          question: "3. How should we speak and practice in the English classroom?",
          options: ["Listen carefully and speak clearly", "Ignore classroom instructions"],
          correctIndex: 0,
        },
        {
          id: "mcq_4",
          question: "4. When reading a textbook unit, what helps us understand best?",
          options: ["Connecting words with pictures and meaning", "Skipping words without reading"],
          correctIndex: 0,
        },
        {
          id: "mcq_5",
          question: "5. Which habit makes classwork successful?",
          options: ["Active participation with classmates", "Not doing assigned tasks"],
          correctIndex: 0,
        },
      ]
    : isMath
      ? [
          {
            id: "mcq_1",
            question: `১. আজকের পাঠ "${topic}" কোন বিষয়ের অন্তর্ভুক্ত?`,
            options: [ctx.subjectName, "ইংরেজি"],
            correctIndex: 0,
          },
          {
            id: "mcq_2",
            question: `২. "${ctx.chapterName}" অধ্যায়ে সমস্যা সমাধানের সঠিক নিয়ম কোনটি?`,
            options: ["ধাপে ধাপে হিসাব ও যাচাই করা", "না বুঝেই অনুমান করা"],
            correctIndex: 0,
          },
          {
            id: "mcq_3",
            question: "৩. গাণিতিক হিসাব করার পর আমাদের কী করা উচিত?",
            options: ["উত্তর পুনরায় মিলিয়ে যাচাই করা", "খাতা পরীক্ষা না করে জমা দেওয়া"],
            correctIndex: 0,
          },
          {
            id: "mcq_4",
            question: "৪. বাস্তব উপকরণ ও ছবি ব্যবহার করে গণিত শিখলে কী হয়?",
            options: ["ধারণা স্পষ্ট ও সহজ হয়", "কোনো উপকার হয় না"],
            correctIndex: 0,
          },
          {
            id: "mcq_5",
            question: "৫. শ্রেণিকক্ষে দলীয় গাণিতিক কাজে কী করা প্রয়োজন?",
            options: ["সবাই মিলে আলোচনা করে সমাধান করা", "একে অন্যকে সাহায্য না করা"],
            correctIndex: 0,
          },
        ]
      : [
          {
            id: "mcq_1",
            question: `১. "${ctx.chapterName}" অধ্যায়ে আলোচ্য মূল পাঠ কোনটি?`,
            options: [topic, "অন্য অধ্যায়ের পাঠ"],
            correctIndex: 0,
          },
          {
            id: "mcq_2",
            question: `২. "${topic}" পাঠটি কোন বিষয়ের অন্তর্ভুক্ত?`,
            options: [ctx.subjectName, "অন্যান্য বিষয়"],
            correctIndex: 0,
          },
          {
            id: "mcq_3",
            question: "৩. পাঠ্যবইয়ের পাঠ ভালোভাবে বোঝার জন্য কী করা উচিত?",
            options: ["মনোযোগ দিয়ে পড়া ও শিক্ষকের প্রশ্ন শোনা", "বই না খুলে বসে থাকা"],
            correctIndex: 0,
          },
          {
            id: "mcq_4",
            question: "৪. শ্রেণিকাজে সক্রিয় অংশগ্রহণ বলতে কী বোঝায়?",
            options: ["আলোচনা ও দলীয় কাজে অংশ নেওয়া", "নীরব থেকে কাজ না করা"],
            correctIndex: 0,
          },
          {
            id: "mcq_5",
            question: "৫. পাঠ শেষে অর্জিত জ্ঞান কোথায় ব্যবহার করা উচিত?",
            options: ["দৈনন্দিন জীবনে ও শুদ্ধ আচরণে", "কখনোই ব্যবহার না করা"],
            correctIndex: 0,
          },
        ];

  const fill = isEnglish
    ? {
        wordBank: ["textbook", "clearly", "topic", "classmates", "teacher"],
        items: [
          {
            id: "fb_1",
            before: "1. Today we are learning the",
            after: `"${topic}".`,
            answer: "topic",
          },
          { id: "fb_2", before: "2. Open the", after: "to complete Task 01.", answer: "textbook" },
          {
            id: "fb_3",
            before: "3. Always listen to the",
            after: "during class.",
            answer: "teacher",
          },
          {
            id: "fb_4",
            before: "4. Work together happily with your",
            after: ".",
            answer: "classmates",
          },
          { id: "fb_5", before: "5. Read and speak every word", after: ".", answer: "clearly" },
        ],
      }
    : {
        wordBank: ["পাঠ্যবই", "মনোযোগ", "সহপাঠী", "শুদ্ধ", "অনুশীলন"],
        items: [
          {
            id: "fb_1",
            before: `১. আজকের "${topic}" শিখতে`,
            after: "খুলে অনুশীলন করি।",
            answer: "পাঠ্যবই",
          },
          {
            id: "fb_2",
            before: "২. শ্রেণিকক্ষে শিক্ষকের কথা",
            after: "দিয়ে শুনতে হয়।",
            answer: "মনোযোগ",
          },
          { id: "fb_3", before: "৩. দলীয় কাজে সকল", after: "মিলেমিশে অংশ নিই।", answer: "সহপাঠী" },
          { id: "fb_4", before: "৪. আমাদের প্রতিটি কথা ও লেখা", after: "হওয়া উচিত।", answer: "শুদ্ধ" },
          { id: "fb_5", before: "৫. নিয়মিত", after: "করলে পাঠ সহজে মনে থাকে।", answer: "অনুশীলন" },
        ],
      };

  const true_false: CaTrueFalseRow[] = isEnglish
    ? [
        { id: "tf_1", statement: `1. The current unit topic is "${topic}".`, answer: "শুদ্ধ" },
        {
          id: "tf_2",
          statement: "2. Active participation helps us learn better in class.",
          answer: "শুদ্ধ",
        },
        {
          id: "tf_3",
          statement: "3. We should ignore instructions from the teacher.",
          answer: "অশুদ্ধ",
        },
        {
          id: "tf_4",
          statement: "4. Practicing textbook tasks strengthens understanding.",
          answer: "শুদ্ধ",
        },
        {
          id: "tf_5",
          statement: "5. Team work means working alone without sharing ideas.",
          answer: "অশুদ্ধ",
        },
      ]
    : [
        { id: "tf_1", statement: `১. আমাদের আজকের আলোচ্য পাঠ "${topic}"।`, answer: "শুদ্ধ" },
        {
          id: "tf_2",
          statement: "২. পাঠ্যবই ও সহায়িকার কাজ করলে বিষয়টি ভালোভাবে বোঝা যায়।",
          answer: "শুদ্ধ",
        },
        {
          id: "tf_3",
          statement: "৩. শ্রেণিকক্ষে প্রশ্ন করলে ও অংশগ্রহণ করলে কোনো লাভ হয় না।",
          answer: "অশুদ্ধ",
        },
        {
          id: "tf_4",
          statement: "৪. স্পষ্ট ও শুদ্ধ ভাষায় মনের ভাব প্রকাশ করা গুরুত্বপূর্ণ দক্ষতা।",
          answer: "শুদ্ধ",
        },
        { id: "tf_5", statement: "৫. দলীয় কাজে সহপাঠীদের মতামত শোনা প্রয়োজন নেই।", answer: "অশুদ্ধ" },
      ];

  const matching: CaMatchPair[] = isEnglish
    ? [
        { id: "m_1", leftText: "1. Lesson Topic", rightText: topic },
        { id: "m_2", leftText: "2. Subject", rightText: ctx.subjectName },
        {
          id: "m_3",
          leftText: "3. Classwork Activity",
          rightText: "Active participation in class",
        },
        {
          id: "m_4",
          leftText: "4. Language Comprehension",
          rightText: "Reading and understanding meaning",
        },
        { id: "m_5", leftText: "5. Textbook Work", rightText: "Completing assigned book tasks" },
      ]
    : [
        {
          id: "m_1",
          leftText: "১. পাঠ্যপুস্তক/সহায়িকার কাজ",
          rightText: "নির্ধারিত পৃষ্ঠার কাজ সম্পন্ন করা",
        },
        { id: "m_2", leftText: "২. শ্রেণিকাজে সক্রিয়তা", rightText: "পাঠে মনোযোগ ও অংশগ্রহণ" },
        { id: "m_3", leftText: "৩. ভাষাদক্ষতা/বোধগম্যতা", rightText: "পাঠ বুঝে শুদ্ধভাবে বলা ও লেখা" },
        { id: "m_4", leftText: "৪. আজকের বিষয়", rightText: ctx.subjectName },
        { id: "m_5", leftText: "৫. মূল পাঠ", rightText: topic },
      ];

  return {
    version: 1,
    className: ctx.className,
    subjectName: ctx.subjectName,
    chapterName: ctx.chapterName,
    lessonTitle: topic,
    task_1: task1,
    task_2: task2,
    item_3: item3,
    item_4: item4,
    mcq,
    fill,
    true_false,
    matching,
  };
}

export type CaSlideDescriptor =
  | { slideIndex: number; itemKey: "task_1"; itemSpec: CaRubricItemSpec; kind: "written" }
  | { slideIndex: number; itemKey: "task_2"; itemSpec: CaRubricItemSpec; kind: "written" }
  | { slideIndex: number; itemKey: "item_3"; itemSpec: CaRubricItemSpec; kind: "written" }
  | { slideIndex: number; itemKey: "item_4"; itemSpec: CaRubricItemSpec; kind: "written" }
  | {
      slideIndex: number;
      itemKey: "mcq";
      itemSpec: CaRubricItemSpec;
      kind: "mcq_question";
      questionIndex: number;
    }
  | { slideIndex: number; itemKey: "fill_blanks"; itemSpec: CaRubricItemSpec; kind: "fill_blanks" }
  | {
      slideIndex: number;
      itemKey: "true_false";
      itemSpec: CaRubricItemSpec;
      kind: "true_false_question";
      questionIndex: number;
    }
  | { slideIndex: number; itemKey: "matching"; itemSpec: CaRubricItemSpec; kind: "matching" };

export function buildCaSlideSequence(
  rubric: CaRubricScheme,
  config: CaLessonConfig,
): CaSlideDescriptor[] {
  const slides: CaSlideDescriptor[] = [];
  const byKey = new Map(rubric.items.map((i) => [i.key, i]));

  slides.push({
    slideIndex: slides.length,
    itemKey: "task_1",
    itemSpec: byKey.get("task_1")!,
    kind: "written",
  });
  slides.push({
    slideIndex: slides.length,
    itemKey: "task_2",
    itemSpec: byKey.get("task_2")!,
    kind: "written",
  });
  slides.push({
    slideIndex: slides.length,
    itemKey: "item_3",
    itemSpec: byKey.get("item_3")!,
    kind: "written",
  });
  slides.push({
    slideIndex: slides.length,
    itemKey: "item_4",
    itemSpec: byKey.get("item_4")!,
    kind: "written",
  });

  config.mcq.forEach((_, qIdx) => {
    slides.push({
      slideIndex: slides.length,
      itemKey: "mcq",
      itemSpec: byKey.get("mcq")!,
      kind: "mcq_question",
      questionIndex: qIdx,
    });
  });

  slides.push({
    slideIndex: slides.length,
    itemKey: "fill_blanks",
    itemSpec: byKey.get("fill_blanks")!,
    kind: "fill_blanks",
  });

  config.true_false.forEach((_, qIdx) => {
    slides.push({
      slideIndex: slides.length,
      itemKey: "true_false",
      itemSpec: byKey.get("true_false")!,
      kind: "true_false_question",
      questionIndex: qIdx,
    });
  });

  slides.push({
    slideIndex: slides.length,
    itemKey: "matching",
    itemSpec: byKey.get("matching")!,
    kind: "matching",
  });

  return slides;
}

export function validateCaLessonConfig(raw: unknown): CaLessonConfig | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (r["version"] !== 1) return null;
  if (!r["task_1"] || !r["task_2"] || !r["item_3"] || !r["item_4"]) return null;
  if (
    !Array.isArray(r["mcq"]) ||
    !Array.isArray(r["true_false"]) ||
    !Array.isArray(r["matching"])
  ) {
    return null;
  }
  const fill = r["fill"] as { wordBank?: unknown; items?: unknown } | undefined;
  if (!fill || !Array.isArray(fill.wordBank) || !Array.isArray(fill.items)) return null;
  return raw as CaLessonConfig;
}

export function validateCaLessonConfigDetailed(
  input: unknown,
  fallbackMeta?: {
    className: string;
    subjectName: string;
    chapterName: string;
    lessonTitle?: string;
  },
): { ok: true; config: CaLessonConfig } | { ok: false; errors: string[] } {
  let raw: unknown = input;
  if (typeof input === "string") {
    const cleaned = input
      .trim()
      .replace(/^\s*```(?:json)?/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    if (!cleaned) {
      return { ok: false, errors: ["JSON কোড খালি রয়েছে। অনুগ্রহ করে কোড পেস্ট করুন।"] };
    }
    try {
      raw = JSON.parse(cleaned);
    } catch {
      return {
        ok: false,
        errors: ['JSON ফরম্যাট সঠিক নয় — কমা, কোটেশন (") বা ব্র্যাকেট {} পরীক্ষা করুন।'],
      };
    }
  }

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: ["একটি বৈধ JSON অবজেক্ট ({ ... }) প্রয়োজন।"] };
  }

  const r = raw as Record<string, unknown>;
  const errors: string[] = [];

  if (r["version"] !== undefined && r["version"] !== 1) {
    errors.push(`version অবশ্যই 1 হতে হবে (পাওয়া গেছে: ${String(r["version"])})।`);
  }

  const strVal = (v: unknown) => (typeof v === "string" ? v.trim() : "");

  const parseInteractive = (rawInt: unknown): CaInteractiveConfig | undefined => {
    if (!rawInt || typeof rawInt !== "object" || Array.isArray(rawInt)) return undefined;
    const obj = rawInt as Record<string, unknown>;
    const rawType = strVal(obj["gameType"]) as CaInteractiveGameType;
    const gameType: CaInteractiveGameType = VALID_INTERACTIVE_GAME_TYPES.has(rawType)
      ? rawType
      : "tap_choice";
    const title = strVal(obj["title"]);
    const image = strVal(obj["image"]);
    const marksRaw =
      typeof obj["marks"] === "number" && Number.isFinite(obj["marks"]) ? obj["marks"] : undefined;
    const langRaw = obj["lang"] === "en-US" || obj["lang"] === "bn-BD" ? obj["lang"] : undefined;
    const rawItems = Array.isArray(obj["items"]) ? obj["items"] : [];
    const items: CaInteractiveItem[] = rawItems
      .filter((it): it is Record<string, unknown> =>
        Boolean(it && typeof it === "object" && !Array.isArray(it)),
      )
      .map((it, idx) => {
        const opts = Array.isArray(it["options"])
          ? it["options"]
              .map((o) => (typeof o === "string" || typeof o === "number" ? String(o).trim() : ""))
              .filter(Boolean)
          : undefined;
        const countNum =
          typeof it["count"] === "number" && Number.isFinite(it["count"])
            ? Math.max(1, Math.min(20, Math.round(it["count"])))
            : undefined;
        const correctIdx =
          typeof it["correctIndex"] === "number" && Number.isFinite(it["correctIndex"])
            ? Math.max(0, Math.round(it["correctIndex"]))
            : undefined;
        const itemId = strVal(it["id"]) || `it_${idx + 1}`;
        const prompt = strVal(it["prompt"]);
        const question = strVal(it["question"]);
        const speechText = strVal(it["speechText"]);
        const itemImage = strVal(it["image"]);
        const objectImage = strVal(it["objectImage"]);
        const icon = strVal(it["icon"]);
        const label = strVal(it["label"]);
        const correctSentence = strVal(it["correctSentence"]);
        const audioText = strVal(it["audioText"]);
        return {
          id: itemId,
          ...(prompt ? { prompt } : {}),
          ...(question ? { question } : {}),
          ...(speechText ? { speechText } : {}),
          ...(itemImage ? { image: itemImage } : {}),
          ...(objectImage ? { objectImage } : {}),
          ...(icon ? { icon } : {}),
          ...(label ? { label } : {}),
          ...(countNum !== undefined ? { count: countNum } : {}),
          ...(opts ? { options: opts } : {}),
          ...(correctIdx !== undefined ? { correctIndex: correctIdx } : {}),
          ...(correctSentence ? { correctSentence } : {}),
          ...(typeof it["isCorrect"] === "boolean" ? { isCorrect: it["isCorrect"] } : {}),
          ...(audioText ? { audioText } : {}),
        };
      });

    return {
      gameType,
      ...(title ? { title } : {}),
      ...(marksRaw !== undefined ? { marks: marksRaw } : {}),
      ...(image ? { image } : {}),
      ...(langRaw ? { lang: langRaw } : {}),
      items,
    };
  };

  const parseWritten = (
    key: "task_1" | "task_2" | "item_3" | "item_4",
    label: string,
  ): CaWrittenItemConfig | null => {
    const w = r[key] as Record<string, unknown> | undefined;
    if (!w || typeof w !== "object" || Array.isArray(w)) {
      errors.push(`${label} (${key}) অংশটি পাওয়া যায়নি।`);
      return null;
    }
    const interactive = parseInteractive(w["interactive"]);
    const workTitle = strVal(w["workTitle"]);
    const instruction = strVal(w["instruction"]);
    // Never fail validation when optional interactive config is supplied (even with empty title/items)
    if (!interactive) {
      if (!workTitle) errors.push(`${label} (${key}): workTitle খালি রাখা যাবে না।`);
      if (!instruction) errors.push(`${label} (${key}): instruction খালি রাখা যাবে না।`);
    }
    const promptsRaw = Array.isArray(w["prompts"]) ? w["prompts"] : [];
    return {
      workTitle: workTitle || interactive?.title || label,
      bookName: strVal(w["bookName"]) || fallbackMeta?.subjectName || "পাঠ্যপুস্তক",
      pageNumber: strVal(w["pageNumber"]) || "শিক্ষক কর্তৃক নির্ধারিত পৃষ্ঠা",
      instruction:
        instruction || interactive?.title || "খেলার মাধ্যমে নির্দেশনা অনুযায়ী কাজটি সম্পন্ন করো।",
      prompts: promptsRaw.map(strVal).filter(Boolean),
      ...(interactive ? { interactive } : {}),
    };
  };

  const task_1 = parseWritten("task_1", "কাজ–০১");
  const task_2 = parseWritten("task_2", "কাজ–০২");
  const item_3 = parseWritten("item_3", "আইটেম–০৩");
  const item_4 = parseWritten("item_4", "আইটেম–০৪");

  const mcqRaw = Array.isArray(r["mcq"]) ? (r["mcq"] as Record<string, unknown>[]) : null;
  const mcq: CaMcqQuestion[] = [];
  if (!mcqRaw || mcqRaw.length === 0) {
    errors.push("mcq অ্যারেতে কমপক্ষে ৫টি বহুনির্বাচনী প্রশ্ন থাকতে হবে।");
  } else {
    if (mcqRaw.length !== 5) {
      errors.push(`mcq-এ ৫টি প্রশ্ন থাকা আবশ্যক (পাওয়া গেছে ${mcqRaw.length}টি)।`);
    }
    mcqRaw.forEach((q, idx) => {
      const question = strVal(q?.["question"]);
      const opts = Array.isArray(q?.["options"]) ? q["options"].map(strVal) : [];
      const correctIndex = q?.["correctIndex"];
      if (!question) errors.push(`mcq প্রশ্ন ${idx + 1}: question খালি।`);
      if (opts.length !== 2 || !opts[0] || !opts[1]) {
        errors.push(`mcq প্রশ্ন ${idx + 1}: options-এ অবশ্যই ২টি বিকল্প থাকতে হবে।`);
      }
      if (correctIndex !== 0 && correctIndex !== 1) {
        errors.push(`mcq প্রশ্ন ${idx + 1}: correctIndex অবশ্যই 0 অথবা 1 হতে হবে।`);
      }
      mcq.push({
        id: strVal(q?.["id"]) || `mcq_${idx + 1}`,
        question,
        options: [opts[0] || "", opts[1] || ""],
        correctIndex: correctIndex === 1 ? 1 : 0,
      });
    });
  }

  const fillRaw = r["fill"] as { wordBank?: unknown; items?: unknown } | undefined;
  const fillItems: CaFillBlankRow[] = [];
  let wordBank: string[] = [];
  if (!fillRaw || typeof fillRaw !== "object") {
    errors.push("fill অবজেক্টটি (wordBank এবং items) পাওয়া যায়নি।");
  } else {
    wordBank = Array.isArray(fillRaw.wordBank) ? fillRaw.wordBank.map(strVal).filter(Boolean) : [];
    const itemsRaw = Array.isArray(fillRaw.items)
      ? (fillRaw.items as Record<string, unknown>[])
      : [];
    if (wordBank.length === 0) errors.push("fill.wordBank-এ শব্দভাণ্ডার থাকতে হবে।");
    if (itemsRaw.length !== 5) {
      errors.push(`fill.items-এ ৫টি শূন্যস্থান থাকা আবশ্যক (পাওয়া গেছে ${itemsRaw.length}টি)।`);
    }
    itemsRaw.forEach((row, idx) => {
      const before = strVal(row?.["before"]);
      const after = strVal(row?.["after"]);
      const answer = strVal(row?.["answer"]);
      if (!answer) errors.push(`শূন্যস্থান ${idx + 1}: answer খালি।`);
      else if (wordBank.length > 0 && !wordBank.includes(answer)) {
        errors.push(`শূন্যস্থান ${idx + 1}-এর উত্তর "${answer}" fill.wordBank-এ নেই।`);
      }
      fillItems.push({
        id: strVal(row?.["id"]) || `fb_${idx + 1}`,
        before,
        after,
        answer,
      });
    });
  }

  const tfRaw = Array.isArray(r["true_false"])
    ? (r["true_false"] as Record<string, unknown>[])
    : null;
  const true_false: CaTrueFalseRow[] = [];
  if (!tfRaw || tfRaw.length !== 5) {
    errors.push(`true_false অ্যারেতে ৫টি বাক্য থাকা আবশ্যক (পাওয়া গেছে ${tfRaw?.length ?? 0}টি)।`);
  } else {
    tfRaw.forEach((row, idx) => {
      const statement = strVal(row?.["statement"]);
      const ans = strVal(row?.["answer"]);
      if (!statement) errors.push(`শুদ্ধ/অশুদ্ধ ${idx + 1}: statement খালি।`);
      if (ans !== "শুদ্ধ" && ans !== "অশুদ্ধ") {
        errors.push(`শুদ্ধ/অশুদ্ধ ${idx + 1}: answer অবশ্যই "শুদ্ধ" বা "অশুদ্ধ" হতে হবে।`);
      }
      true_false.push({
        id: strVal(row?.["id"]) || `tf_${idx + 1}`,
        statement,
        answer: ans === "অশুদ্ধ" ? "অশুদ্ধ" : "শুদ্ধ",
      });
    });
  }

  const matchRaw = Array.isArray(r["matching"])
    ? (r["matching"] as Record<string, unknown>[])
    : null;
  const matching: CaMatchPair[] = [];
  if (!matchRaw || matchRaw.length !== 5) {
    errors.push(`matching অ্যারেতে ৫টি জোড়া থাকা আবশ্যক (পাওয়া গেছে ${matchRaw?.length ?? 0}টি)।`);
  } else {
    matchRaw.forEach((pair, idx) => {
      const leftText = strVal(pair?.["leftText"]);
      const rightText = strVal(pair?.["rightText"]);
      if (!leftText || !rightText) {
        errors.push(`মিলকরণ ${idx + 1}: leftText ও rightText উভয়ই থাকতে হবে।`);
      }
      matching.push({
        id: strVal(pair?.["id"]) || `m_${idx + 1}`,
        leftText,
        rightText,
      });
    });
  }

  if (errors.length > 0 || !task_1 || !task_2 || !item_3 || !item_4) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    config: {
      version: 1,
      className: strVal(r["className"]) || fallbackMeta?.className || "",
      subjectName: strVal(r["subjectName"]) || fallbackMeta?.subjectName || "",
      chapterName: strVal(r["chapterName"]) || fallbackMeta?.chapterName || "",
      lessonTitle:
        strVal(r["lessonTitle"]) ||
        fallbackMeta?.lessonTitle ||
        strVal(r["chapterName"]) ||
        fallbackMeta?.chapterName ||
        "নির্ধারিত পাঠ",
      slideBackground: strVal(r["slideBackground"]) || "/allicon/slide_background.png",
      task_1,
      task_2,
      item_3,
      item_4,
      mcq,
      fill: { wordBank, items: fillItems },
      true_false,
      matching,
    },
  };
}

export const CA_AI_PROMPT = `তুমি প্রাথমিক বিদ্যালয়ের ধারাবাহিক মূল্যায়নের জন্য নিচের JSON কাঠামো অনুযায়ী শুধুমাত্র বৈধ JSON কোড তৈরি করবে। অন্য কোনো ব্যাখ্যা বা লেখা দিবে না।

নিয়মাবলি:
- version: অবশ্যই 1 হবে।
- task_1 (কাজ-০১), task_2 (কাজ-০২), item_3 (আইটেম-০৩), item_4 (আইটেম-০৪): প্রতিটি অবজেক্টে workTitle, bookName, pageNumber, instruction, prompts (২-৩টি ধাপ) এবং ঐচ্ছিক interactive ({ title, gameType, marks, image, items }) থাকতে পারে।
- interactive.gameType হতে পারে: dialogue_match, sentence_builder, tap_choice, counting_match, creative_sorting।
- mcq: ঠিক ৫টি প্রশ্ন, প্রতিটি প্রশ্নে ২টি করে বিকল্প (options: [ক, খ]) এবং সঠিক উত্তর সূচক (correctIndex: 0 অথবা 1)।
- fill: wordBank-এ ৫টি শব্দ এবং items-এ ৫টি শূন্যস্থান ({ id, before, after, answer }) যেখানে প্রতিটি answer অবশ্যই wordBank-এ থাকবে।
- true_false: ঠিক ৫টি বাক্য ({ id, statement, answer }), যেখানে answer হবে "শুদ্ধ" অথবা "অশুদ্ধ"।
- matching: ঠিক ৫টি জোড়া ({ id, leftText, rightText })।

কাঠামো নমুনা:
{
  "version": 1,
  "className": "প্রথম",
  "subjectName": "আমার বাংলা বই",
  "chapterName": "পাঠ ১: আমার পরিচয়",
  "lessonTitle": "আমার পরিচয়",
  "task_1": {
    "workTitle": "পাঠ্যপুস্তক কাজ–০১: আমার পরিচয়",
    "bookName": "আমার বাংলা বই (প্রথম শ্রেণি)",
    "pageNumber": "TB-১",
    "instruction": "নির্ধারিত পাঠ্যবইয়ের পৃষ্ঠা দেখে মূল কাজটি খাতায়/কার্ডে সম্পন্ন করো।",
    "prompts": ["নিজের নাম ও শ্রেণি বলো ও লেখো।", "অনুশীলনীর কাজ সম্পন্ন করো।"]
  },
  "task_2": {
    "workTitle": "সহায়িকা কাজ–০২: আমার পরিচয়",
    "bookName": "শিক্ষক সহায়িকা — আমার বাংলা বই",
    "pageNumber": "TG-২",
    "instruction": "শিক্ষকের নির্দেশনা অনুযায়ী কাজটি সম্পন্ন করো।",
    "prompts": ["সহপাঠীর সাথে পরিচিত হও।"]
  },
  "item_3": {
    "workTitle": "শ্রেণিকাজে সক্রিয়তা: আমার পরিচয়",
    "bookName": "আমার বাংলা বই",
    "pageNumber": "TB-১",
    "instruction": "শ্রেণিকক্ষে প্রশ্নোত্তর ও দলীয় কাজে অংশগ্রহণ।",
    "prompts": ["আলোচনায় মনোযোগ দিয়ে অংশ নিয়েছে।", "প্রশ্নের উত্তর দিয়েছে।"]
  },
  "item_4": {
    "workTitle": "ভাষাদক্ষতা/বোধগম্যতা: আমার পরিচয়",
    "bookName": "আমার বাংলা বই",
    "pageNumber": "TB-১",
    "instruction": "শুদ্ধ উচ্চারণে পড়া ও নিজের ভাষায় বলা।",
    "prompts": ["স্পষ্টভাবে নিজের পরিচয় বলতে পেরেছে।"]
  },
  "mcq": [
    { "id": "mcq_1", "question": "১. ...", "options": ["বিকল্প ক", "বিকল্প খ"], "correctIndex": 0 },
    { "id": "mcq_2", "question": "২. ...", "options": ["বিকল্প ক", "বিকল্প খ"], "correctIndex": 1 },
    { "id": "mcq_3", "question": "৩. ...", "options": ["বিকল্প ক", "বিকল্প খ"], "correctIndex": 0 },
    { "id": "mcq_4", "question": "৪. ...", "options": ["বিকল্প ক", "বিকল্প খ"], "correctIndex": 1 },
    { "id": "mcq_5", "question": "৫. ...", "options": ["বিকল্প ক", "বিকল্প খ"], "correctIndex": 0 }
  ],
  "fill": {
    "wordBank": ["শব্দ১", "শব্দ২", "শব্দ৩", "শব্দ৪", "শব্দ৫"],
    "items": [
      { "id": "fb_1", "before": "১. ...", "after": "...", "answer": "শব্দ১" },
      { "id": "fb_2", "before": "২. ...", "after": "...", "answer": "শব্দ২" },
      { "id": "fb_3", "before": "৩. ...", "after": "...", "answer": "শব্দ৩" },
      { "id": "fb_4", "before": "৪. ...", "after": "...", "answer": "শব্দ৪" },
      { "id": "fb_5", "before": "৫. ...", "after": "...", "answer": "শব্দ৫" }
    ]
  },
  "true_false": [
    { "id": "tf_1", "statement": "১. ...", "answer": "শুদ্ধ" },
    { "id": "tf_2", "statement": "২. ...", "answer": "অশুদ্ধ" },
    { "id": "tf_3", "statement": "৩. ...", "answer": "শুদ্ধ" },
    { "id": "tf_4", "statement": "৪. ...", "answer": "অশুদ্ধ" },
    { "id": "tf_5", "statement": "৫. ...", "answer": "শুদ্ধ" }
  ],
  "matching": [
    { "id": "m_1", "leftText": "১. ...", "rightText": "..." },
    { "id": "m_2", "leftText": "২. ...", "rightText": "..." },
    { "id": "m_3", "leftText": "৩. ...", "rightText": "..." },
    { "id": "m_4", "leftText": "৪. ...", "rightText": "..." },
    { "id": "m_5", "leftText": "৫. ...", "rightText": "..." }
  ]
}`;
