export type SlideStageId =
  | "greeting"
  | "teacher_intro"
  | "lesson_intro"
  | "outcomes"
  | "warmup"
  | "declaration"
  | "presentation_listen"
  | "presentation_speak"
  | "word_building"
  | "letter_writing"
  | "textbook_open"
  | "loud_reading"
  | "group_work"
  | "evaluation"
  | "homework";

export type SlideVisualItem = {
  emoji: string;
  label: string;
  caption?: string | undefined;
  imageUrl?: string | undefined;
};

export type SlideWordBuildItem = {
  word: string;
  parts: string[];
  emoji: string;
  sentence?: string | undefined;
};

export type SlideGroupTask = {
  name: string;
  emoji?: string | undefined;
  instruction: string;
  color?: string | undefined;
};

export type SlideItem = {
  slideNumber: number;
  stepNumber: number;
  stage: SlideStageId;
  stageLabel: string;
  title: string;
  subtitle?: string | undefined;
  body?: string | undefined;
  speechText?: string | undefined;
  emoji?: string | undefined;
  imageUrl?: string | undefined;
  // Stage-specific structured fields
  teacherName?: string | undefined;
  teacherTitle?: string | undefined;
  schoolName?: string | undefined;
  className?: string | undefined;
  subjectName?: string | undefined;
  chapterName?: string | undefined;
  periodLabel?: string | undefined;
  outcomes?: string[] | undefined;
  visuals?: SlideVisualItem[] | undefined;
  questions?: string[] | undefined;
  focusSymbol?: string | undefined;
  words?: SlideWordBuildItem[] | undefined;
  strokeSteps?: string[] | undefined;
  traceTarget?: string | undefined;
  textbookPage?: string | undefined;
  readingLines?: string[] | undefined;
  groups?: SlideGroupTask[] | undefined;
  targetChar?: string | undefined;
  gridChars?: string[] | undefined;
  evaluationPrompt?: string | undefined;
  evaluationOptions?: { label: string; correct?: boolean | undefined }[] | undefined;
  homework?: string | undefined;
};

export type LessonSlideDeck = {
  version: 1;
  title: string;
  className?: string | undefined;
  subjectName?: string | undefined;
  chapterName?: string | undefined;
  periodLabel?: string | undefined;
  periodTitle?: string | undefined;
  slides: SlideItem[];
};

export const SLIDE_STAGE_PRESETS: {
  slideNumber: number;
  stepNumber: number;
  stage: SlideStageId;
  stageLabel: string;
  emoji: string;
  defaultTitle: string;
}[] = [
  {
    slideNumber: 1,
    stepNumber: 1,
    stage: "greeting",
    stageLabel: "১. শুভেচ্ছা ও স্বাগতম",
    emoji: "👋",
    defaultTitle: "সবাইকে স্বাগতম",
  },
  {
    slideNumber: 2,
    stepNumber: 2,
    stage: "teacher_intro",
    stageLabel: "২. শিক্ষক পরিচিতি",
    emoji: "👩‍🏫",
    defaultTitle: "শিক্ষক পরিচিতি",
  },
  {
    slideNumber: 3,
    stepNumber: 2,
    stage: "lesson_intro",
    stageLabel: "২. পাঠ পরিচিতি",
    emoji: "📚",
    defaultTitle: "পাঠ পরিচিতি",
  },
  {
    slideNumber: 4,
    stepNumber: 3,
    stage: "outcomes",
    stageLabel: "৩. শিখনফল",
    emoji: "🎯",
    defaultTitle: "শিখনফল (শোনা, বলা, পড়া, লেখা)",
  },
  {
    slideNumber: 5,
    stepNumber: 4,
    stage: "warmup",
    stageLabel: "৪. আবেগ সৃষ্টি / পূর্বজ্ঞান যাচাই",
    emoji: "🖼️",
    defaultTitle: "ছবি দেখি ও বলি",
  },
  {
    slideNumber: 6,
    stepNumber: 5,
    stage: "declaration",
    stageLabel: "৫. পাঠ ঘোষণা",
    emoji: "📢",
    defaultTitle: "আজকের পাঠ ঘোষণা",
  },
  {
    slideNumber: 7,
    stepNumber: 6,
    stage: "presentation_listen",
    stageLabel: "৬. পাঠ উপস্থাপন (শোনা)",
    emoji: "👂",
    defaultTitle: "ছবি দেখি ও শুনি",
  },
  {
    slideNumber: 8,
    stepNumber: 6,
    stage: "presentation_speak",
    stageLabel: "৬. পাঠ উপস্থাপন (বলা)",
    emoji: "🗣️",
    defaultTitle: "ছবির সাথে মিলিয়ে বলি",
  },
  {
    slideNumber: 9,
    stepNumber: 6,
    stage: "word_building",
    stageLabel: "৬. নতুন শব্দ গঠন",
    emoji: "🧩",
    defaultTitle: "নতুন শব্দ গঠন করি",
  },
  {
    slideNumber: 10,
    stepNumber: 6,
    stage: "letter_writing",
    stageLabel: "৬. বর্ণ লেখার নিয়ম",
    emoji: "✍️",
    defaultTitle: "সঠিক প্রবাহে বর্ণ লেখা",
  },
  {
    slideNumber: 11,
    stepNumber: 7,
    stage: "textbook_open",
    stageLabel: "৭. পাঠ্যবই সংযোগ",
    emoji: "📖",
    defaultTitle: "পাঠ্যবইয়ের পৃষ্ঠা খুলি",
  },
  {
    slideNumber: 12,
    stepNumber: 7,
    stage: "loud_reading",
    stageLabel: "৭. সরব পাঠ",
    emoji: "🔊",
    defaultTitle: "প্রমিত উচ্চারণে সরব পাঠ",
  },
  {
    slideNumber: 13,
    stepNumber: 8,
    stage: "group_work",
    stageLabel: "৮. দলীয় কাজ",
    emoji: "👥",
    defaultTitle: "দলীয় কাজ",
  },
  {
    slideNumber: 14,
    stepNumber: 9,
    stage: "evaluation",
    stageLabel: "৯. মূল্যায়ন",
    emoji: "📝",
    defaultTitle: "একক মূল্যায়ন",
  },
  {
    slideNumber: 15,
    stepNumber: 10,
    stage: "homework",
    stageLabel: "১০. বাড়ির কাজ ও সমাপ্তি",
    emoji: "🏠",
    defaultTitle: "বাড়ির কাজ ও ধন্যবাদ",
  },
];

const VALID_STAGES = new Set<SlideStageId>(SLIDE_STAGE_PRESETS.map((p) => p.stage));

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const strArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => str(x)).filter(Boolean) : [];

export function validateSlideDeck(
  input: unknown,
): { ok: true; deck: LessonSlideDeck } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  let raw: unknown = input;

  if (typeof input === "string") {
    const cleaned = input
      .trim()
      .replace(/^\s*```(?:json)?/i, "")
      .replace(/```\s*$/, "")
      .trim();
    if (!cleaned) {
      return { ok: false, errors: ["কোড ফাঁকা — অনুগ্রহ করে স্লাইড JSON কোড দিন।"] };
    }
    try {
      raw = JSON.parse(cleaned);
    } catch {
      return {
        ok: false,
        errors: ['JSON সঠিক নয় — কমা (,), কোটেশন (") বা ব্র্যাকেট পরীক্ষা করুন।'],
      };
    }
  }

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: ["একটি বৈধ JSON অবজেক্ট প্রয়োজন (যার ভেতরে slides তালিকা থাকবে)।"] };
  }

  const obj = raw as Record<string, unknown>;
  const title = str(obj["title"]);
  if (!title) errors.push("পাঠ উপস্থাপনের title নেই।");

  const rawSlides = Array.isArray(obj["slides"]) ? obj["slides"] : [];
  if (!rawSlides.length) {
    errors.push("slides তালিকা খালি — কমপক্ষে ১টি (প্রস্তাবিত ১৫টি) স্লাইড থাকতে হবে।");
  }
  if (rawSlides.length > 30) {
    errors.push("সর্বোচ্চ ৩০টি স্লাইড দেওয়া যাবে।");
  }

  const slides: SlideItem[] = rawSlides.map((item, idx) => {
    const s = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const num = Number(s["slideNumber"]) || idx + 1;
    const preset =
      SLIDE_STAGE_PRESETS.find((p) => p.slideNumber === num) ??
      SLIDE_STAGE_PRESETS[idx] ??
      SLIDE_STAGE_PRESETS[0]!;

    const rawStage = str(s["stage"]) as SlideStageId;
    const stage: SlideStageId = VALID_STAGES.has(rawStage) ? rawStage : preset.stage;
    const matchedPreset = SLIDE_STAGE_PRESETS.find((p) => p.stage === stage) ?? preset;

    const slideTitle = str(s["title"]);
    if (!slideTitle) {
      errors.push(`স্লাইড ${num}: title নেই।`);
    }

    const visuals: SlideVisualItem[] | undefined = Array.isArray(s["visuals"])
      ? s["visuals"]
          .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
          .map((v) => ({
            emoji: str(v["emoji"]) || "🖼️",
            label: str(v["label"]),
            caption: str(v["caption"]) || undefined,
            imageUrl: str(v["imageUrl"]) || undefined,
          }))
          .filter((v) => v.label || v.imageUrl)
      : undefined;

    const words: SlideWordBuildItem[] | undefined = Array.isArray(s["words"])
      ? s["words"]
          .filter((w): w is Record<string, unknown> => !!w && typeof w === "object")
          .map((w) => ({
            word: str(w["word"]),
            parts: strArr(w["parts"]),
            emoji: str(w["emoji"]) || "✨",
            sentence: str(w["sentence"]) || undefined,
          }))
          .filter((w) => w.word)
      : undefined;

    const groups: SlideGroupTask[] | undefined = Array.isArray(s["groups"])
      ? s["groups"]
          .filter((g): g is Record<string, unknown> => !!g && typeof g === "object")
          .map((g) => ({
            name: str(g["name"]),
            emoji: str(g["emoji"]) || "👥",
            instruction: str(g["instruction"]),
            color: str(g["color"]) || undefined,
          }))
          .filter((g) => g.name)
      : undefined;

    const evaluationOptions = Array.isArray(s["evaluationOptions"])
      ? s["evaluationOptions"]
          .filter((o): o is Record<string, unknown> => !!o && typeof o === "object")
          .map((o) => ({
            label: str(o["label"]),
            correct: typeof o["correct"] === "boolean" ? o["correct"] : undefined,
          }))
          .filter((o) => o.label)
      : undefined;

    return {
      slideNumber: num,
      stepNumber: Number(s["stepNumber"]) || matchedPreset.stepNumber,
      stage,
      stageLabel: str(s["stageLabel"]) || matchedPreset.stageLabel,
      title: slideTitle || matchedPreset.defaultTitle,
      subtitle: str(s["subtitle"]) || undefined,
      body: str(s["body"]) || undefined,
      speechText: str(s["speechText"]) || undefined,
      emoji: str(s["emoji"]) || matchedPreset.emoji,
      imageUrl: str(s["imageUrl"]) || undefined,
      teacherName: str(s["teacherName"]) || undefined,
      teacherTitle: str(s["teacherTitle"]) || undefined,
      schoolName: str(s["schoolName"]) || undefined,
      className: str(s["className"]) || undefined,
      subjectName: str(s["subjectName"]) || undefined,
      chapterName: str(s["chapterName"]) || undefined,
      periodLabel: str(s["periodLabel"]) || undefined,
      outcomes: Array.isArray(s["outcomes"]) ? strArr(s["outcomes"]) : undefined,
      visuals: visuals && visuals.length ? visuals : undefined,
      questions: Array.isArray(s["questions"]) ? strArr(s["questions"]) : undefined,
      focusSymbol: str(s["focusSymbol"]) || undefined,
      words: words && words.length ? words : undefined,
      strokeSteps: Array.isArray(s["strokeSteps"]) ? strArr(s["strokeSteps"]) : undefined,
      traceTarget: str(s["traceTarget"]) || undefined,
      textbookPage: str(s["textbookPage"]) || undefined,
      readingLines: Array.isArray(s["readingLines"]) ? strArr(s["readingLines"]) : undefined,
      groups: groups && groups.length ? groups : undefined,
      targetChar: str(s["targetChar"]) || undefined,
      gridChars: Array.isArray(s["gridChars"]) ? strArr(s["gridChars"]) : undefined,
      evaluationPrompt: str(s["evaluationPrompt"]) || undefined,
      evaluationOptions:
        evaluationOptions && evaluationOptions.length ? evaluationOptions : undefined,
      homework: str(s["homework"]) || undefined,
    };
  });

  if (errors.length) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    deck: {
      version: 1,
      title,
      className: str(obj["className"]) || undefined,
      subjectName: str(obj["subjectName"]) || undefined,
      chapterName: str(obj["chapterName"]) || undefined,
      periodLabel: str(obj["periodLabel"]) || undefined,
      periodTitle: str(obj["periodTitle"]) || undefined,
      slides,
    },
  };
}

export function tryParseDeckFromSlideUrl(slideUrl: string): LessonSlideDeck | null {
  const trimmed = slideUrl.trim();
  if (!trimmed.startsWith("{")) return null;
  const v = validateSlideDeck(trimmed);
  return v.ok ? v.deck : null;
}

export function createSampleDeck(ctx?: {
  className?: string;
  subjectName?: string;
  chapterName?: string;
  periodLabel?: string;
  periodTitle?: string;
  tb?: string;
}): LessonSlideDeck {
  const cls = ctx?.className || "প্রথম";
  const subj = ctx?.subjectName || "আমার বাংলা বই";
  const ch = ctx?.chapterName || "পাঠ ১৯: বর্ণ শিখি: ক খ গ ঘ ঙ";
  const pLabel = ctx?.periodLabel || "পিরিয়ড ১";
  const pTitle = ctx?.periodTitle || "বর্ণ 'ক' চেনা, উচ্চারণ, পড়া ও লেখা";
  const tbPage = ctx?.tb || "২৬ পৃষ্ঠা";

  return {
    version: 1,
    title: `${ch} — ${pLabel}`,
    className: cls,
    subjectName: subj,
    chapterName: ch,
    periodLabel: pLabel,
    periodTitle: pTitle,
    slides: [
      {
        slideNumber: 1,
        stepNumber: 1,
        stage: "greeting",
        stageLabel: "১. শুভেচ্ছা ও স্বাগতম",
        emoji: "🌺",
        title: "সবাইকে শুভেচ্ছা ও স্বাগতম!",
        subtitle: "শুভ সকাল প্রিয় শিক্ষার্থীরা",
        body: "আজকের আনন্দময় পাঠে তোমাদের সবাইকে স্বাগতম। চলো আমরা হাসিমুখে নতুন কিছু শিখি!",
        speechText: "শুভ সকাল প্রিয় শিক্ষার্থীরা! আজকের আনন্দময় পাঠে তোমাদের সবাইকে স্বাগতম।",
      },
      {
        slideNumber: 2,
        stepNumber: 2,
        stage: "teacher_intro",
        stageLabel: "২. শিক্ষক পরিচিতি",
        emoji: "👩‍🏫",
        title: "শিক্ষক পরিচিতি",
        subtitle: "চলুন শিক্ষকের সাথে পরিচিত হই",
        teacherName: "শ্রেণি শিক্ষক",
        teacherTitle: "সহকারী শিক্ষক",
        schoolName: "সরকারি প্রাথমিক বিদ্যালয়",
        body: "আমি তোমাদের সাথে আজকের ক্লাসটি পরিচালনা করব। সবাই মনোযোগ দিয়ে শুনবে ও বলবে।",
        speechText: "আমি তোমাদের শ্রেণি শিক্ষক। আজ আমি তোমাদের সাথে এই মজার পাঠটি করব।",
      },
      {
        slideNumber: 3,
        stepNumber: 2,
        stage: "lesson_intro",
        stageLabel: "২. পাঠ পরিচিতি",
        emoji: "📚",
        title: "পাঠ পরিচিতি",
        subtitle: pTitle,
        className: cls,
        subjectName: subj,
        chapterName: ch,
        periodLabel: pLabel,
        body: "আজ আমরা সুন্দর একটি বর্ণ ও তার ব্যবহার শিখব।",
        speechText: `শ্রেণি ${cls}, বিষয় ${subj}, অধ্যায় ${ch}, ${pLabel}।`,
      },
      {
        slideNumber: 4,
        stepNumber: 3,
        stage: "outcomes",
        stageLabel: "৩. শিখনফল",
        emoji: "🎯",
        title: "এই পাঠ শেষে শিক্ষার্থীরা যা শিখবে",
        subtitle: "শোনা, বলা, পড়া ও লেখা দক্ষতা অর্জন",
        outcomes: [
          "শোনা: বাক্য ও শব্দে ব্যবহৃত ধ্বনি মনোযোগ দিয়ে শুনে শনাক্ত করতে পারবে।",
          "বলা: ছবি দেখে প্রমিত উচ্চারণে বর্ণ ও শব্দ বলতে পারবে।",
          "পড়া: পাঠ্যবইয়ের বর্ণ ও শব্দ চিনে শুদ্ধভাবে পড়তে পারবে।",
          "লেখা: সঠিক প্রবাহে বর্ণটি সুন্দর ও স্পষ্টভাবে লিখতে পারবে।",
        ],
        speechText: "এই পাঠ শেষে শিক্ষার্থীরা শোনা, বলা, পড়া ও লেখার চারটি দক্ষতা অর্জন করবে।",
      },
      {
        slideNumber: 5,
        stepNumber: 4,
        stage: "warmup",
        stageLabel: "৪. আবেগ সৃষ্টি / পূর্বজ্ঞান যাচাই",
        emoji: "🖼️",
        title: "ছবি দেখি ও চিন্তা করি",
        subtitle: "বলো তো ছবিগুলোতে কী কী দেখা যাচ্ছে?",
        visuals: [
          { emoji: "🚰", label: "কল", caption: "কল থেকে পানি পড়ে" },
          { emoji: "🍿", label: "খই", caption: "বাটিতে মুড়মুড়ে খই" },
        ],
        questions: [
          "প্রথম ছবিতে আমরা কী দেখতে পাচ্ছি?",
          "দ্বিতীয় ছবিতে বাটিতে কী আছে?",
          "‘কল’ বলতে গেলে প্রথমে কোন ধ্বনি শোনা যায়?",
        ],
        speechText: "ছবিগুলো দেখো—কল এবং খই। বলো তো ‘কল’ বলতে গেলে প্রথমে কোন ধ্বনি শোনা যায়?",
      },
      {
        slideNumber: 6,
        stepNumber: 5,
        stage: "declaration",
        stageLabel: "৫. পাঠ ঘোষণা",
        emoji: "📢",
        title: "আজকের পাঠ ঘোষণা",
        subtitle: "আজ আমরা শিখব নতুন একটি বর্ণ",
        focusSymbol: "ক",
        body: "আজকের মূল আলোচ্য বর্ণ হলো ‘ক’। চলো আমরা ‘ক’ বর্ণটি চিনি, বলি ও লিখি!",
        speechText: "আজকের পাঠ হলো ‘ক’ বর্ণ। সবাই একসাথে বলো—ক!",
      },
      {
        slideNumber: 7,
        stepNumber: 6,
        stage: "presentation_listen",
        stageLabel: "৬. পাঠ উপস্থাপন (শোনা)",
        emoji: "👂",
        title: "ছবির সাথে মিলিয়ে বাক্য ও শব্দ শুনি",
        subtitle: "প্রতিটি কার্ডে চাপ দিয়ে মনোযোগ দিয়ে শোনো",
        visuals: [
          { emoji: "🚰", label: "কল", caption: "ক-তে কল। কল থেকে পানি পড়ে।" },
          { emoji: "🍌", label: "কলা", caption: "ক-তে কলা। পাকা কলা খেতে মজা।" },
          { emoji: "🐦", label: "কাক", caption: "ক-তে কাক। কালো কাক ডাকে কা-কা।" },
        ],
        speechText: "মনোযোগ দিয়ে শোনো: ক-তে কল, ক-তে কলা, ক-তে কাক।",
      },
      {
        slideNumber: 8,
        stepNumber: 6,
        stage: "presentation_speak",
        stageLabel: "৬. পাঠ উপস্থাপন (বলা)",
        emoji: "🗣️",
        title: "আমার সাথে মিলিয়ে বলো",
        subtitle: "ছবি দেখে প্রমিত উচ্চারণে শব্দ ও বাক্য বলো",
        visuals: [
          { emoji: "🚰", label: "ক — কল", caption: "বলো: ক-ল কল" },
          { emoji: "🍌", label: "ক — কলা", caption: "বলো: ক-লা কলা" },
          { emoji: "🖊️", label: "ক — কলম", caption: "বলো: ক-ল-ম কলম" },
        ],
        body: "শিক্ষকের পরপর শিক্ষার্থীরা স্পষ্ট ও প্রমিত উচ্চারণে বলবে।",
        speechText: "আমার সাথে বলো: ক-তে কল, ক-তে কলা, ক-তে কলম।",
      },
      {
        slideNumber: 9,
        stepNumber: 6,
        stage: "word_building",
        stageLabel: "৬. নতুন শব্দ গঠন",
        emoji: "🧩",
        title: "‘ক’ দিয়ে নতুন শব্দ গঠন করি",
        subtitle: "বর্ণের সাথে বর্ণ মিলিয়ে নতুন শব্দ তৈরি শেখা",
        words: [
          { word: "কলম", parts: ["ক", "ল", "ম"], emoji: "🖊️", sentence: "কলম দিয়ে লিখি।" },
          { word: "কমলা", parts: ["ক", "ম", "লা"], emoji: "🍊", sentence: "কমলা একটি মিষ্টি ফল।" },
          { word: "কলস", parts: ["ক", "ল", "স"], emoji: "🏺", sentence: "কলসে পানি রাখি।" },
        ],
        speechText:
          "চলো নতুন শব্দ গঠন শিখি: ক, ল, ম মিলে হয় কলম; ক, ম, লা মিলে হয় কমলা; ক, ল, স মিলে হয় কলস।",
      },
      {
        slideNumber: 10,
        stepNumber: 6,
        stage: "letter_writing",
        stageLabel: "৬. বর্ণ লেখার নিয়ম",
        emoji: "✍️",
        title: "সঠিক প্রবাহে ‘ক’ বর্ণ লেখা অনুশীলন",
        subtitle: "নির্দেশনা দেখে নিচের বোর্ডে আঙুল বা মাউস দিয়ে লিখে অনুশীলন করো",
        traceTarget: "ক",
        strokeSteps: [
          "১. প্রথমে বাম থেকে ডানে সোজা মাত্রা টানি।",
          "২. মাত্রার মাঝখান থেকে নিচে ও বামে কোণা করে ঘুরিয়ে আনি।",
          "৩. ডান পাশে ছোট বাঁকা গোল অংশটি যুক্ত করি।",
        ],
        speechText: "সঠিক প্রবাহে মাত্রা দিয়ে ক বর্ণটি লিখি। নিচের বোর্ডে লিখে অনুশীলন করো।",
      },
      {
        slideNumber: 11,
        stepNumber: 7,
        stage: "textbook_open",
        stageLabel: "৭. পাঠ্যবই সংযোগ",
        emoji: "📖",
        title: "পাঠ্যবই সংযোগ",
        subtitle: "সবাই নিজ নিজ বাংলা বই খোলো",
        textbookPage: tbPage,
        body: `তোমাদের পাঠ্যবইয়ের ${tbPage} খোলো এবং আঙুল দিয়ে আজকের বর্ণ ও ছবিগুলো মিলিয়ে দেখো।`,
        speechText: `এখন তোমাদের পাঠ্যবইয়ের ${tbPage} খোলো এবং ছবির সাথে বর্ণটি মিলিয়ে দেখো।`,
      },
      {
        slideNumber: 12,
        stepNumber: 7,
        stage: "loud_reading",
        stageLabel: "৭. সরব পাঠ",
        emoji: "🔊",
        title: "প্রমিত উচ্চারণে সরব পাঠ",
        subtitle: "প্রতিটি লাইনে চাপ দিয়ে শোনো ও জোরে জোরে পড়ো",
        readingLines: [
          "ক — কল, কলম, কমলা, কলস।",
          "কল থেকে পানি পড়ে।",
          "কলম দিয়ে সুন্দর করে লিখি।",
          "কমলা খাওয়া স্বাস্থ্যের জন্য ভালো।",
        ],
        speechText: "কল থেকে পানি পড়ে। কলম দিয়ে সুন্দর করে লিখি। কমলা খাওয়া স্বাস্থ্যের জন্য ভালো।",
      },
      {
        slideNumber: 13,
        stepNumber: 8,
        stage: "group_work",
        stageLabel: "৮. দলীয় কাজ",
        emoji: "👥",
        title: "দলীয় কাজ: ‘ক’ বর্ণ খুঁজে বের করি",
        subtitle: "নিচের এলোমেলো বর্ণের ঝুড়ি থেকে সব ‘ক’ বর্ণ খুঁজে বের করে চাপ দাও",
        groups: [
          { name: "কমলা দল", emoji: "🍊", instruction: "বোর্ড থেকে ‘ক’ বর্ণ খুঁজে গোল দাগ দাও।" },
          { name: "কলস দল", emoji: "🏺", instruction: "‘ক’ দিয়ে গঠিত দুটি নতুন শব্দ বলো।" },
        ],
        targetChar: "ক",
        gridChars: ["অ", "ক", "খ", "ম", "ক", "ল", "আ", "ক", "গ", "স", "ক", "ই"],
        speechText: "কমলা দল ও কলস দল মিলে এলোমেলো বর্ণ থেকে ‘ক’ বর্ণ খুঁজে বের করো।",
      },
      {
        slideNumber: 14,
        stepNumber: 9,
        stage: "evaluation",
        stageLabel: "৯. মূল্যায়ন",
        emoji: "📝",
        title: "একক মূল্যায়ন",
        subtitle: "সঠিক উত্তরটি বেছে নাও এবং নিচের বোর্ডে ‘ক’ বর্ণটি লেখো",
        evaluationPrompt: "নিচের কোন শব্দটি ‘ক’ বর্ণ দিয়ে শুরু হয়েছে?",
        evaluationOptions: [
          { label: "কলম 🖊️", correct: true },
          { label: "খই 🍿", correct: false },
          { label: "আম 🥭", correct: false },
        ],
        traceTarget: "ক",
        speechText: "নিজের খাতায় বা স্ক্রিনে ‘ক’ বর্ণটি লেখো এবং সঠিক উত্তরটি বেছে নাও।",
      },
      {
        slideNumber: 15,
        stepNumber: 10,
        stage: "homework",
        stageLabel: "১০. বাড়ির কাজ ও সমাপ্তি",
        emoji: "🏠",
        title: "বাড়ির কাজ ও সমাপ্তি",
        subtitle: "পরবর্তী ক্লাসের জন্য অনুশীলন",
        homework:
          "তোমাদের খাতায় সুন্দর করে মাত্রাসহ ‘ক’ বর্ণ ৫ বার লিখে আনবে এবং ‘ক’ দিয়ে ৩টি শব্দ বলে শোনাবে।",
        body: "আজকের ক্লাসে সক্রিয়ভাবে অংশগ্রহণ করার জন্য সবাইকে অনেক ধন্যবাদ! ভালো থেকো, সুস্থ থেকো।",
        speechText: "বাড়ির কাজ হলো খাতায় ‘ক’ বর্ণ ৫ বার লিখে আনা। সবাইকে ধন্যবাদ, ভালো থেকো!",
      },
    ],
  };
}

export const SLIDE_AI_PROMPT = `তুমি প্রাথমিক বিদ্যালয়ের শ্রেণিকক্ষের জন্য ১০ ধাপে ১৫ স্লাইডের একটি পাঠ উপস্থাপন JSON তৈরি করবে। শুধু বৈধ JSON দাও, অন্য কোনো লেখা নয়।

১০ ধাপ ও ১৫ স্লাইডের কাঠামো:
1. slideNumber 1, stage: "greeting" — শুভেচ্ছা ও স্বাগতম
2. slideNumber 2, stage: "teacher_intro" — শিক্ষক পরিচিতি (teacherName, teacherTitle, schoolName)
3. slideNumber 3, stage: "lesson_intro" — পাঠ পরিচিতি (className, subjectName, chapterName, periodLabel)
4. slideNumber 4, stage: "outcomes" — শিখনফল (outcomes: ["শোনা: ...", "বলা: ...", "পড়া: ...", "লেখা: ..."])
5. slideNumber 5, stage: "warmup" — আবেগ সৃষ্টি / পূর্বজ্ঞান যাচাই (visuals: [{emoji, label, caption}], questions: ["..."])
6. slideNumber 6, stage: "declaration" — পাঠ ঘোষণা (focusSymbol, body)
7. slideNumber 7, stage: "presentation_listen" — পাঠ উপস্থাপন ও আলোচনা: ছবি দেখে শোনা (visuals)
8. slideNumber 8, stage: "presentation_speak" — পাঠ উপস্থাপন ও আলোচনা: ছবি দেখে বলা (visuals)
9. slideNumber 9, stage: "word_building" — নতুন শব্দ গঠন (words: [{word, parts, emoji, sentence}])
10. slideNumber 10, stage: "letter_writing" — সঠিক প্রবাহে বর্ণ লেখার নিয়ম (traceTarget, strokeSteps: ["..."])
11. slideNumber 11, stage: "textbook_open" — পাঠ্যবই সংযোগ (textbookPage, body)
12. slideNumber 12, stage: "loud_reading" — প্রমিত উচ্চারণে সরব পাঠ (readingLines: ["..."])
13. slideNumber 13, stage: "group_work" — দলীয় কাজ (groups: [{name, emoji, instruction}], targetChar, gridChars: ["..."])
14. slideNumber 14, stage: "evaluation" — মূল্যায়ন (evaluationPrompt, evaluationOptions: [{label, correct}], traceTarget)
15. slideNumber 15, stage: "homework" — বাড়ির কাজ ও সমাপ্তি (homework, body)

প্রতিটি স্লাইডে অবশ্যই slideNumber, stage, title এবং speechText থাকবে।`;
