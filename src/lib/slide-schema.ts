import { toBn } from "./assessment-data";
import { buildSafeYouTubeEmbedUrl, extractYouTubeVideoId } from "./youtube";

export const DEFAULT_TEACHER_PHOTO = "/allicon/my-picture.png";
export const DEFAULT_TEACHER_NAME = "মোঃ মোস্তফা কামাল";
export const DEFAULT_TEACHER_TITLE = "সহকারী শিক্ষক";
export const DEFAULT_TEACHER_SCHOOL_SHORT = "সরকারি প্রাথমিক বিদ্যালয়";
export const DEFAULT_TEACHER_BADGE = "আই সি টি অ্যাম্বাসেডর";
export const DEFAULT_TEACHER_DISTRICT = "সাতক্ষীরা সদর, সাতক্ষীরা ।";
export const DEFAULT_TEACHER_WHATSAPP = "01719850874";
export const DEFAULT_TEACHER_BIO =
  "মোঃ মোস্তফা কামাল (সহকারী শিক্ষক, শিকড়ী সরকারি প্রাথমিক বিদ্যালয়, সাতক্ষীরা | আইসিটি অ্যাম্বাসেডর, সাতক্ষীরা সদর)";
export const DEFAULT_SLIDE2_SUBTITLE = "আমার পরিচয় - নিজের নাম, শ্রেণি, রোল ও বিদ্যালয় বলা";
export const DEFAULT_SLIDE2_CHAPTER = "পাঠ ১: আমার পরিচয়";

export function normalizeTeacherBio(
  rawBio?: string,
  teacherName?: string,
  teacherTitle?: string,
  schoolName?: string,
): string {
  const bio = (rawBio || "").trim();
  const isLegacyEnglishOrOld =
    !bio ||
    /md\.?\s*mostafa\s*kamal/i.test(bio) ||
    bio.includes("শ্রেণি শিক্ষক") ||
    bio.includes("শিকড়ী সরকারি প্রাথমিক বিদ্যালয়, | আইসিটি অ্যাম্বাসেডর") ||
    bio.includes("শিকড়ী সরকারি প্রাথমিক বিদ্যালয়, সাতক্ষীরা সদর, সাতক্ষীরা");
  if (!isLegacyEnglishOrOld) return bio;
  const name = (teacherName || "").trim();
  if (
    name &&
    !/md\.?\s*mostafa\s*kamal/i.test(name) &&
    name !== DEFAULT_TEACHER_NAME &&
    name !== "শ্রেণি শিক্ষক"
  ) {
    return `${name} (${teacherTitle || "সহকারী শিক্ষক"}, ${schoolName || "শিকড়ী সরকারি প্রাথমিক বিদ্যালয়, সাতক্ষীরা"})`;
  }
  return DEFAULT_TEACHER_BIO;
}

export type SlideAnimationType = "none" | "fade" | "flyIn" | "zoom" | "bounce";
export type SlideFlyDirection = "left" | "right" | "top" | "bottom";
export type SlideTransitionType = "fade" | "slide" | "zoom";
export type SlideElementType = "text" | "shape" | "card" | "image" | "button";
export type SlideShapeVariant = "rounded_box" | "pill" | "callout" | "arrow" | "circle" | "star";

export type SlideElementAnimation = {
  type: SlideAnimationType;
  direction?: SlideFlyDirection | undefined;
  delay?: number | undefined;
  duration?: number | undefined;
  order?: number | undefined;
};

export type SlideShapeTrigger = {
  triggerId?: string | undefined;
  targetElementIds: string[];
  action: "reveal" | "hide" | "toggle" | "bounce";
  hint?: string | undefined;
};

export type SlideCanvasElement = {
  id: string;
  type: SlideElementType;
  shapeVariant?: SlideShapeVariant | undefined;
  content?: string | undefined;
  imageUrl?: string | undefined;
  emoji?: string | undefined;
  x: number;
  y: number;
  w: number;
  h: number;
  bgColor?: string | undefined;
  textColor?: string | undefined;
  borderColor?: string | undefined;
  fontSize?: number | undefined;
  textAlign?: "left" | "center" | "right" | undefined;
  animation?: SlideElementAnimation | undefined;
  initiallyHidden?: boolean | undefined;
  trigger?: SlideShapeTrigger | undefined;
  audioUrl?: string | undefined;
  speechText?: string | undefined;
};

export type SlideStage16Id =
  | "greeting"
  | "teacher_intro"
  | "outcomes"
  | "warmup"
  | "declaration"
  | "practice_question"
  | "practice_task"
  | "practice"
  | "individual_work"
  | "pair_work"
  | "group_work"
  | "group_presentation"
  | "evaluation"
  | "homework"
  | "thank_you";

export type CombinedIntroStageId = "intro";

export type LegacySlideStageId =
  | "lesson_intro"
  | "presentation_listen"
  | "presentation_speak"
  | "word_building"
  | "letter_writing"
  | "textbook_open"
  | "loud_reading";

export type SlideStageId = SlideStage16Id | CombinedIntroStageId | LegacySlideStageId;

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

export type SlideMediaImage = {
  id: string;
  src: string;
  alt: string;
  caption?: string | undefined;
  position?: "center" | "left" | "right" | "top" | "grid" | undefined;
  fit?: "contain" | "cover" | undefined;
  size?: "sm" | "md" | "lg" | "full" | undefined;
  sha?: string | undefined;
};

export type SlideMediaVideo = {
  provider: "youtube" | "direct";
  videoId: string;
  title?: string | undefined;
  embedUrl: string;
  aspectRatio?: "16:9" | "4:3" | undefined;
  position?: "center" | "right" | "below" | undefined;
};

export type SlideMedia = {
  images?: SlideMediaImage[] | undefined;
  video?: SlideMediaVideo | null | undefined;
};

export type SlideBackgroundMode = "auto" | "image" | "none";

export type SlideBackground = {
  mode?: SlideBackgroundMode | undefined;
  src?: string | undefined;
  fit?: "cover" | "contain" | undefined;
  overlayOpacity?: number | undefined;
};

export type SlideTextBoxStyle = {
  backgroundColor?: string | undefined;
  textColor?: string | undefined;
  borderColor?: string | undefined;
  fontSize?: number | undefined;
  textAlign?: "left" | "center" | "right" | undefined;
  widthPercent?: number | undefined;
  paddingPx?: number | undefined;
  fontWeight?: "normal" | "bold" | "extrabold" | undefined;
};

export type SlideItem = {
  slideNumber: number;
  stepNumber: number;
  stage: SlideStageId;
  stageLabel: string;
  legacyStage?: LegacySlideStageId | undefined;
  title: string;
  subtitle?: string | undefined;
  body?: string | undefined;
  textBoxStyle?: SlideTextBoxStyle | undefined;
  speechText?: string | undefined;
  audioUrl?: string | undefined;
  autoPlayAudio?: boolean | undefined;
  teacherPhotoUrl?: string | undefined;
  transition?: SlideTransitionType | undefined;
  elements?: SlideCanvasElement[] | undefined;
  emoji?: string | undefined;
  stageIcon?: string | undefined;
  imageUrl?: string | undefined;
  background?: SlideBackground | undefined;
  media?: SlideMedia | undefined;
  // Stage-specific structured fields
  teacherName?: string | undefined;
  teacherTitle?: string | undefined;
  schoolName?: string | undefined;
  teacherBio?: string | undefined;
  teacherBadge?: string | undefined;
  teacherDistrict?: string | undefined;
  teacherPhone?: string | undefined;
  videoSearchHint?: string | undefined;
  className?: string | undefined;
  subjectName?: string | undefined;
  chapterName?: string | undefined;
  periodLabel?: string | undefined;
  lessonSummary?: string | undefined;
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

export type LessonMetadata = {
  className?: string | undefined;
  subjectName?: string | undefined;
  chapterName?: string | undefined;
  periodLabel?: string | undefined;
  periodTitle?: string | undefined;
  teacherName?: string | undefined;
  teacherTitle?: string | undefined;
  schoolName?: string | undefined;
};

export type PresentationSettings = {
  aspectRatio: "16:9";
  width: number;
  height: number;
  fullscreenEnabled: boolean;
};

export type LessonSlideDeck = {
  version: 1 | 2 | 3;
  title: string;
  className?: string | undefined;
  subjectName?: string | undefined;
  chapterName?: string | undefined;
  periodLabel?: string | undefined;
  periodTitle?: string | undefined;
  lessonMetadata?: LessonMetadata | undefined;
  presentationSettings?: PresentationSettings | undefined;
  defaultBackground?: SlideBackground | undefined;
  slides: SlideItem[];
};

export const SLIDE_STAGES_16: {
  stepNumber: number;
  stage: SlideStage16Id;
  stageLabel: string;
  emoji: string;
  defaultTitle: string;
  required?: boolean;
}[] = [
  {
    stepNumber: 1,
    stage: "greeting",
    stageLabel: "শুভেচ্ছা ও স্বাগতম",
    emoji: "🌺",
    defaultTitle: "সবাইকে শুভেচ্ছা ও স্বাগতম",
  },
  {
    stepNumber: 2,
    stage: "teacher_intro",
    stageLabel: "শিক্ষক ও পাঠ পরিচিতি",
    emoji: "👩‍🏫",
    defaultTitle: "শিক্ষক ও পাঠ পরিচিতি",
  },
  {
    stepNumber: 3,
    stage: "outcomes",
    stageLabel: "শিখনফল",
    emoji: "🎯",
    defaultTitle: "এই পাঠ শেষে শিক্ষার্থীরা যা শিখবে",
  },
  {
    stepNumber: 4,
    stage: "warmup",
    stageLabel: "আবেগ সৃষ্টি / শিখন পরিবেশ সৃষ্টি / বাস্তব পর্যায়",
    emoji: "🖼️",
    defaultTitle: "আবেগ সৃষ্টি ও বাস্তব অভিজ্ঞতা",
  },
  {
    stepNumber: 5,
    stage: "declaration",
    stageLabel: "পাঠ ঘোষণা",
    emoji: "📢",
    defaultTitle: "আজকের পাঠ ঘোষণা",
  },
  {
    stepNumber: 6,
    stage: "practice_question",
    stageLabel: "অনুশীলন — মূল প্রশ্ন",
    emoji: "❓",
    defaultTitle: "অনুশীলন — মূল প্রশ্ন",
    required: true,
  },
  {
    stepNumber: 7,
    stage: "practice_task",
    stageLabel: "অনুশীলন — কাজ",
    emoji: "🛠️",
    defaultTitle: "অনুশীলন — হাতে-কলমে কাজ",
    required: true,
  },
  {
    stepNumber: 8,
    stage: "practice",
    stageLabel: "অনুশীলন",
    emoji: "📖",
    defaultTitle: "পাঠ উপস্থাপন ও অনুশীলন",
    required: true,
  },
  {
    stepNumber: 9,
    stage: "individual_work",
    stageLabel: "একক কাজ",
    emoji: "🙋",
    defaultTitle: "একক কাজ",
  },
  {
    stepNumber: 10,
    stage: "pair_work",
    stageLabel: "জোড়ায় কাজ",
    emoji: "🤝",
    defaultTitle: "জোড়ায় কাজ",
  },
  {
    stepNumber: 11,
    stage: "group_work",
    stageLabel: "দলীয় কাজ",
    emoji: "👥",
    defaultTitle: "দলীয় কাজ",
  },
  {
    stepNumber: 12,
    stage: "group_presentation",
    stageLabel: "দলীয় উপস্থাপনা",
    emoji: "🎤",
    defaultTitle: "দলীয় উপস্থাপনা",
  },
  {
    stepNumber: 13,
    stage: "evaluation",
    stageLabel: "মূল্যায়ন",
    emoji: "📝",
    defaultTitle: "মূল্যায়ন",
  },
  {
    stepNumber: 14,
    stage: "homework",
    stageLabel: "বাড়ির কাজ",
    emoji: "🏠",
    defaultTitle: "বাড়ির কাজ",
  },
  {
    stepNumber: 15,
    stage: "thank_you",
    stageLabel: "ধন্যবাদ ও সমাপ্তি",
    emoji: "🙏",
    defaultTitle: "সবাইকে ধন্যবাদ ও সমাপ্তি",
  },
];

// Preserved legacy presets for backward compatibility with v1 15-slide decks
export const SLIDE_STAGE_PRESETS: {
  slideNumber: number;
  stepNumber: number;
  stage: SlideStageId;
  stageLabel: string;
  emoji: string;
  defaultTitle: string;
}[] = [
  ...SLIDE_STAGES_16.map((s, idx) => ({
    slideNumber: idx + 1,
    ...s,
  })),
];

const LEGACY_PRESET_MAP: Record<
  LegacySlideStageId,
  { stepNumber: number; stageLabel: string; emoji: string; defaultTitle: string }
> = {
  lesson_intro: {
    stepNumber: 2,
    stageLabel: "শিক্ষক ও পাঠ পরিচিতি",
    emoji: "👩‍🏫",
    defaultTitle: "শিক্ষক ও পাঠ পরিচিতি",
  },
  presentation_listen: {
    stepNumber: 8,
    stageLabel: "পাঠ উপস্থাপন (শোনা)",
    emoji: "👂",
    defaultTitle: "ছবি দেখি ও শুনি",
  },
  presentation_speak: {
    stepNumber: 8,
    stageLabel: "পাঠ উপস্থাপন (বলা)",
    emoji: "🗣️",
    defaultTitle: "ছবির সাথে মিলিয়ে বলি",
  },
  word_building: {
    stepNumber: 8,
    stageLabel: "নতুন শব্দ গঠন",
    emoji: "🧩",
    defaultTitle: "নতুন শব্দ গঠন করি",
  },
  letter_writing: {
    stepNumber: 8,
    stageLabel: "বর্ণ লেখার নিয়ম",
    emoji: "✍️",
    defaultTitle: "সঠিক প্রবাহে বর্ণ লেখা",
  },
  textbook_open: {
    stepNumber: 7,
    stageLabel: "পাঠ্যবই সংযোগ",
    emoji: "📖",
    defaultTitle: "পাঠ্যবইয়ের পৃষ্ঠা খুলি",
  },
  loud_reading: {
    stepNumber: 8,
    stageLabel: "সরব পাঠ",
    emoji: "🔊",
    defaultTitle: "প্রমিত উচ্চারণে সরব পাঠ",
  },
};

export const COMBINED_INTRO_PRESET = {
  stepNumber: 2,
  stage: "intro" as const,
  stageLabel: "শিক্ষক ও পাঠ পরিচিতি",
  emoji: "👩‍🏫",
  defaultTitle: "শিক্ষক ও পাঠ পরিচিতি",
};

export const SLIDE_STAGE_OPTIONS: {
  stepNumber: number;
  stage: SlideStage16Id | CombinedIntroStageId;
  stageLabel: string;
  emoji: string;
  defaultTitle: string;
  required?: boolean;
}[] = [...SLIDE_STAGES_16];

export const MANDATORY_STAGES: SlideStage16Id[] = [
  "practice_question",
  "practice_task",
  "practice",
];

const STAGE_16_BY_ID = new Map(SLIDE_STAGES_16.map((s) => [s.stage, s]));
const VALID_STAGES = new Set<SlideStageId>([
  COMBINED_INTRO_PRESET.stage,
  ...SLIDE_STAGES_16.map((p) => p.stage),
  "lesson_intro",
  "presentation_listen",
  "presentation_speak",
  "word_building",
  "letter_writing",
  "textbook_open",
  "loud_reading",
]);

export const SLIDE_BACKGROUND_PRESETS: {
  id: string;
  label: string;
  src: string;
  appliesTo: string;
  overlayOpacity: number;
}[] = [
  {
    id: "welcome",
    label: "স্বাগতম ব্যাকগ্রাউন্ড",
    src: "/allicon/welcome-math.jpg",
    appliesTo: "শুভেচ্ছা ও স্বাগতম স্লাইড",
    overlayOpacity: 0.72,
  },
  {
    id: "intro",
    label: "পরিচিতি ব্যাকগ্রাউন্ড",
    src: "/allicon/profile and Lesson Introduction.png",
    appliesTo: "শিক্ষক ও পাঠ পরিচিতি স্লাইড",
    overlayOpacity: 0.78,
  },
  {
    id: "bangla_banner",
    label: "বাংলা পাঠ ও শিক্ষক ব্যানার",
    src: "/allicon/Bengali Teacher Profile and Lesson Banner.png",
    appliesTo: "বাংলা বিষয়ের পরিচিতি স্লাইড",
    overlayOpacity: 0.8,
  },
  {
    id: "lesson_main",
    label: "স্লাইড ব্যাকগ্রাউন্ড (মূল ফ্রেম)",
    src: "/allicon/slide_background.png",
    appliesTo: "সকল স্লাইডের ডিফল্ট ব্যাকগ্রাউন্ড",
    overlayOpacity: 0,
  },
  {
    id: "thanks",
    label: "ধন্যবাদ ও সমাপ্তি ব্যাকগ্রাউন্ড",
    src: "/allicon/thanks_math.png",
    appliesTo: "ধন্যবাদ ও সমাপ্তি স্লাইড",
    overlayOpacity: 0.72,
  },
];

export const DEFAULT_DECLARATION_TEXTBOX_STYLE: SlideTextBoxStyle = {
  backgroundColor: "#fef3c7",
  textColor: "#0f172a",
  borderColor: "#f59e0b",
  fontSize: 30,
  textAlign: "center",
  widthPercent: 100,
  paddingPx: 26,
  fontWeight: "extrabold",
};

export const SLIDE_TEXTBOX_COLOR_PRESETS: {
  id: string;
  label: string;
  backgroundColor: string;
  textColor: string;
  borderColor: string;
}[] = [
  {
    id: "amber",
    label: "সোনালি হলুদ",
    backgroundColor: "#fef3c7",
    textColor: "#0f172a",
    borderColor: "#f59e0b",
  },
  {
    id: "sky",
    label: "আকাশী নীল",
    backgroundColor: "#dbeafe",
    textColor: "#0f172a",
    borderColor: "#3b82f6",
  },
  {
    id: "emerald",
    label: "সবুজ পাতা",
    backgroundColor: "#dcfce7",
    textColor: "#0f172a",
    borderColor: "#22c55e",
  },
  {
    id: "rose",
    label: "গোলাপি",
    backgroundColor: "#fce7f3",
    textColor: "#0f172a",
    borderColor: "#ec4899",
  },
  {
    id: "violet",
    label: "হালকা বেগুনি",
    backgroundColor: "#ede9fe",
    textColor: "#0f172a",
    borderColor: "#8b5cf6",
  },
  {
    id: "teal_dark",
    label: "হালকা মিন্ট সবুজ",
    backgroundColor: "#ccfbf1",
    textColor: "#0f172a",
    borderColor: "#14b8a6",
  },
  {
    id: "indigo_dark",
    label: "হালকা ইন্ডিগো",
    backgroundColor: "#e0e7ff",
    textColor: "#0f172a",
    borderColor: "#6366f1",
  },
];

export const STAGE_ICON_DEFAULTS: Record<SlideStageId, string> = {
  greeting: "/allicon/people_icons/children_group.webp",
  intro: "/allicon/people_icons/teacher.webp",
  teacher_intro: "/allicon/people_icons/teacher.webp",
  lesson_intro: "/allicon/slidetitle_icons/icon-lesson-introduction.webp",
  outcomes: "/allicon/slidetitle_icons/icon-learning_outcome.webp",
  warmup: "/allicon/people_icons/thinking_child.webp",
  declaration: "/allicon/slidetitle_icons/icon_lesson_decleration.webp",
  practice_question: "/allicon/mathbook_icon/04_question_map.png",
  practice_task: "/allicon/people_icons/task_checklist.webp",
  practice: "/allicon/slidetitle_icons/icon_excersize.webp",
  individual_work: "/allicon/slidetitle_icons/icon_indiv_work.webp",
  pair_work: "/allicon/slidetitle_icons/icon_pair_work.webp",
  group_work: "/allicon/slidetitle_icons/icon_group_work.webp",
  group_presentation: "/allicon/slidetitle_icons/icon_present_groupwork.webp",
  evaluation: "/allicon/slidetitle_icons/icon_assisment.webp",
  homework: "/allicon/slidetitle_icons/icon_homw_work.webp",
  thank_you: "/allicon/people_icons/graduate.webp",
  presentation_listen: "/allicon/people_icons/student.webp",
  presentation_speak: "/allicon/people_icons/communication.webp",
  word_building: "/allicon/infographic_shapes/puzzle_blocks.webp",
  letter_writing: "/allicon/slidetitle_icons/icon_excersize.webp",
  textbook_open: "/allicon/people_icons/librarian.webp",
  loud_reading: "/allicon/people_icons/presentation.webp",
};

export function getDefaultStageIcon(stage: SlideStageId): string {
  return STAGE_ICON_DEFAULTS[stage] ?? "/allicon/slidetitle_icons/icon-lesson-introduction.webp";
}

export function getDefaultStageBackground(
  _stage?: SlideStageId,
  _subjectName?: string,
): SlideBackground {
  return {
    mode: "auto",
    src: "/allicon/slide_background.png",
    fit: "cover",
    overlayOpacity: 0,
  };
}

export function parseDeclarationDisplay(
  slide: Pick<SlideItem, "body" | "subtitle">,
  deck?: Pick<LessonSlideDeck, "periodTitle" | "chapterName"> | undefined,
): {
  labelBox: string;
  lessonTitle: string;
  encouragement: string;
} {
  const defaultEncouragement = "চলো সবাই মিলে আনন্দের সাথে আজকের পাঠটি শিখি!";
  const raw = (slide.body || deck?.periodTitle || deck?.chapterName || "ছোটো - বড় তুলনা।").trim();

  let cleaned = raw
    .replace(/^আজকের\s*পাঠ\s*(?::|ঃ|-)?\s*/i, "")
    .replace(/^পাঠ\s*শিরোনাম\s*(?::|ঃ|-)*\s*/i, "")
    .trim();

  let extractedEncouragement = "";
  const encMatch = cleaned.match(/[\n।]?\s*(চলো\s+সবাই\s+মিলে[^\n]*)$/i);
  if (encMatch && encMatch[1]) {
    extractedEncouragement = encMatch[1].trim();
    cleaned = cleaned.slice(0, encMatch.index).trim();
  }

  if (cleaned && !cleaned.endsWith("।") && !cleaned.endsWith("!") && !cleaned.endsWith("?")) {
    cleaned = `${cleaned}।`;
  }

  return {
    labelBox: "পাঠ শিরোনামঃ-",
    lessonTitle: cleaned || "ছোটো - বড় তুলনা।",
    encouragement: slide.subtitle?.trim() || extractedEncouragement || defaultEncouragement,
  };
}

export function getStagePreset(stage: SlideStageId) {
  if (stage === "intro") return COMBINED_INTRO_PRESET;
  const found16 = STAGE_16_BY_ID.get(stage as SlideStage16Id);
  if (found16) return found16;
  const legacy = LEGACY_PRESET_MAP[stage as LegacySlideStageId];
  if (legacy) return { stage, ...legacy };
  return SLIDE_STAGES_16[0]!;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const strArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => str(x)).filter(Boolean) : [];

function parseBackground(rawBg: unknown): SlideBackground | undefined {
  if (!rawBg || typeof rawBg !== "object" || Array.isArray(rawBg)) return undefined;
  const b = rawBg as Record<string, unknown>;
  const modeRaw = str(b["mode"]);
  const mode: SlideBackgroundMode | undefined =
    modeRaw === "auto" || modeRaw === "image" || modeRaw === "none" ? modeRaw : undefined;
  const rawSrc = str(b["src"]);
  if (rawSrc && /^(javascript|vbscript|data:text\/html):/i.test(rawSrc)) return undefined;
  const isLegacyDefaultBg = Boolean(rawSrc && rawSrc.includes("background_math.png"));
  const src = isLegacyDefaultBg ? "/allicon/slide_background.png" : rawSrc;
  const fitRaw = str(b["fit"]);
  const fit = fitRaw === "contain" || fitRaw === "cover" ? fitRaw : undefined;
  const opNum = Number(b["overlayOpacity"]);
  let overlayOpacity = Number.isFinite(opNum) ? Math.min(1, Math.max(0, opNum)) : undefined;
  if (isLegacyDefaultBg && mode === "auto") {
    overlayOpacity = 0;
  }

  if (!mode && !src && !fit && overlayOpacity === undefined) return undefined;
  return {
    ...(mode ? { mode } : {}),
    ...(src ? { src } : {}),
    ...(fit ? { fit } : {}),
    ...(overlayOpacity !== undefined ? { overlayOpacity } : {}),
  };
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const UNSAFE_URL_RE = /^(?:javascript|vbscript|data:text\/html):/i;

function safeUrlStr(v: unknown): string | undefined {
  const s = str(v);
  if (!s || UNSAFE_URL_RE.test(s)) return undefined;
  return s;
}

const VALID_ANIM_TYPES = new Set<SlideAnimationType>(["none", "fade", "flyIn", "zoom", "bounce"]);
const VALID_FLY_DIRS = new Set<SlideFlyDirection>(["left", "right", "top", "bottom"]);
const VALID_EL_TYPES = new Set<SlideElementType>(["text", "shape", "card", "image", "button"]);
const VALID_SHAPE_VARIANTS = new Set<SlideShapeVariant>([
  "rounded_box",
  "pill",
  "callout",
  "arrow",
  "circle",
  "star",
]);

function parseElements(rawElements: unknown): SlideCanvasElement[] | undefined {
  if (!Array.isArray(rawElements)) return undefined;
  const parsed: SlideCanvasElement[] = [];

  for (let i = 0; i < rawElements.length; i++) {
    const item = rawElements[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const e = item as Record<string, unknown>;
    const rawType = str(e["type"]) as SlideElementType;
    const type: SlideElementType = VALID_EL_TYPES.has(rawType) ? rawType : "card";
    const rawVariant = str(e["shapeVariant"]) as SlideShapeVariant;
    const shapeVariant = VALID_SHAPE_VARIANTS.has(rawVariant) ? rawVariant : undefined;

    const xNum = Number(e["x"]);
    const yNum = Number(e["y"]);
    const wNum = Number(e["w"]);
    const hNum = Number(e["h"]);
    const x = Number.isFinite(xNum) ? Math.min(95, Math.max(0, Math.round(xNum * 10) / 10)) : 8;
    const y = Number.isFinite(yNum) ? Math.min(95, Math.max(0, Math.round(yNum * 10) / 10)) : 12;
    const w = Number.isFinite(wNum) ? Math.min(100, Math.max(5, Math.round(wNum * 10) / 10)) : 40;
    const h = Number.isFinite(hNum) ? Math.min(100, Math.max(5, Math.round(hNum * 10) / 10)) : 22;

    const bgRaw = str(e["bgColor"]);
    const textRaw = str(e["textColor"]);
    const borderRaw = str(e["borderColor"]);
    const fsNum = Number(e["fontSize"]);
    const fontSize = Number.isFinite(fsNum)
      ? Math.min(72, Math.max(12, Math.round(fsNum)))
      : undefined;
    const alignRaw = str(e["textAlign"]);
    const textAlign =
      alignRaw === "left" || alignRaw === "center" || alignRaw === "right" ? alignRaw : undefined;

    let animation: SlideElementAnimation | undefined;
    if (e["animation"] && typeof e["animation"] === "object" && !Array.isArray(e["animation"])) {
      const a = e["animation"] as Record<string, unknown>;
      const aTypeRaw = str(a["type"]) as SlideAnimationType;
      const aType: SlideAnimationType = VALID_ANIM_TYPES.has(aTypeRaw) ? aTypeRaw : "fade";
      const dRaw = str(a["direction"]) as SlideFlyDirection;
      const direction = VALID_FLY_DIRS.has(dRaw) ? dRaw : undefined;
      const delayNum = Number(a["delay"]);
      const durNum = Number(a["duration"]);
      const ordNum = Number(a["order"]);
      animation = {
        type: aType,
        ...(direction ? { direction } : {}),
        ...(Number.isFinite(delayNum)
          ? { delay: Math.min(10, Math.max(0, Math.round(delayNum * 100) / 100)) }
          : {}),
        ...(Number.isFinite(durNum)
          ? { duration: Math.min(5, Math.max(0.1, Math.round(durNum * 100) / 100)) }
          : {}),
        ...(Number.isFinite(ordNum)
          ? { order: Math.min(50, Math.max(0, Math.round(ordNum))) }
          : {}),
      };
    }

    let trigger: SlideShapeTrigger | undefined;
    if (e["trigger"] && typeof e["trigger"] === "object" && !Array.isArray(e["trigger"])) {
      const t = e["trigger"] as Record<string, unknown>;
      const targets = strArr(t["targetElementIds"]);
      const actRaw = str(t["action"]);
      const action: SlideShapeTrigger["action"] =
        actRaw === "hide" || actRaw === "toggle" || actRaw === "bounce" ? actRaw : "reveal";
      if (targets.length > 0) {
        trigger = {
          ...(str(t["triggerId"]) ? { triggerId: str(t["triggerId"]) } : {}),
          targetElementIds: targets,
          action,
          ...(str(t["hint"]) ? { hint: str(t["hint"]) } : {}),
        };
      }
    }

    const imageUrl = safeUrlStr(e["imageUrl"]);
    const audioUrl = safeUrlStr(e["audioUrl"]);

    parsed.push({
      id: str(e["id"]) || `el_${i + 1}`,
      type,
      ...(shapeVariant ? { shapeVariant } : {}),
      ...(str(e["content"]) ? { content: str(e["content"]) } : {}),
      ...(imageUrl ? { imageUrl } : {}),
      ...(str(e["emoji"]) ? { emoji: str(e["emoji"]) } : {}),
      x,
      y,
      w,
      h,
      ...(HEX_COLOR_RE.test(bgRaw) ? { bgColor: bgRaw } : {}),
      ...(HEX_COLOR_RE.test(textRaw) ? { textColor: textRaw } : {}),
      ...(HEX_COLOR_RE.test(borderRaw) ? { borderColor: borderRaw } : {}),
      ...(fontSize !== undefined ? { fontSize } : {}),
      ...(textAlign ? { textAlign } : {}),
      ...(animation ? { animation } : {}),
      ...(typeof e["initiallyHidden"] === "boolean"
        ? { initiallyHidden: e["initiallyHidden"] }
        : {}),
      ...(trigger ? { trigger } : {}),
      ...(audioUrl ? { audioUrl } : {}),
      ...(str(e["speechText"]) ? { speechText: str(e["speechText"]) } : {}),
    });
  }

  return parsed.length > 0 ? parsed : undefined;
}

function parseTextBoxStyle(raw: unknown): SlideTextBoxStyle | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const bgRaw = str(r["backgroundColor"]);
  const textRaw = str(r["textColor"]);
  const borderRaw = str(r["borderColor"]);
  const backgroundColor = HEX_COLOR_RE.test(bgRaw) ? bgRaw : undefined;
  const textColor = HEX_COLOR_RE.test(textRaw) ? textRaw : undefined;
  const borderColor = HEX_COLOR_RE.test(borderRaw) ? borderRaw : undefined;

  const fsNum = Number(r["fontSize"]);
  const fontSize = Number.isFinite(fsNum)
    ? Math.min(72, Math.max(14, Math.round(fsNum)))
    : undefined;
  const wNum = Number(r["widthPercent"]);
  const widthPercent = Number.isFinite(wNum)
    ? Math.min(100, Math.max(40, Math.round(wNum)))
    : undefined;
  const padNum = Number(r["paddingPx"]);
  const paddingPx = Number.isFinite(padNum)
    ? Math.min(56, Math.max(8, Math.round(padNum)))
    : undefined;

  const alignRaw = str(r["textAlign"]);
  const textAlign =
    alignRaw === "left" || alignRaw === "center" || alignRaw === "right" ? alignRaw : undefined;
  const weightRaw = str(r["fontWeight"]);
  const fontWeight =
    weightRaw === "normal" || weightRaw === "bold" || weightRaw === "extrabold"
      ? weightRaw
      : undefined;

  if (
    !backgroundColor &&
    !textColor &&
    !borderColor &&
    fontSize === undefined &&
    widthPercent === undefined &&
    paddingPx === undefined &&
    !textAlign &&
    !fontWeight
  ) {
    return undefined;
  }

  return {
    ...(backgroundColor ? { backgroundColor } : {}),
    ...(textColor ? { textColor } : {}),
    ...(borderColor ? { borderColor } : {}),
    ...(fontSize !== undefined ? { fontSize } : {}),
    ...(widthPercent !== undefined ? { widthPercent } : {}),
    ...(paddingPx !== undefined ? { paddingPx } : {}),
    ...(textAlign ? { textAlign } : {}),
    ...(fontWeight ? { fontWeight } : {}),
  };
}

function parseMedia(rawMedia: unknown): SlideMedia | undefined {
  if (!rawMedia || typeof rawMedia !== "object" || Array.isArray(rawMedia)) return undefined;
  const m = rawMedia as Record<string, unknown>;

  const images: SlideMediaImage[] = Array.isArray(m["images"])
    ? m["images"]
        .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
        .map((img, i): SlideMediaImage | null => {
          const src = str(img["src"]);
          if (!src || /^(javascript|vbscript):/i.test(src)) return null;
          const pos = str(img["position"]);
          const fit = str(img["fit"]);
          const size = str(img["size"]);
          return {
            id: str(img["id"]) || `img_${i + 1}`,
            src,
            alt: str(img["alt"]) || "স্লাইড ছবি",
            caption: str(img["caption"]) || undefined,
            position:
              pos === "center" ||
              pos === "left" ||
              pos === "right" ||
              pos === "top" ||
              pos === "grid"
                ? pos
                : "center",
            fit: fit === "cover" || fit === "contain" ? fit : "contain",
            size: size === "sm" || size === "md" || size === "lg" || size === "full" ? size : "md",
            sha: str(img["sha"]) || undefined,
          };
        })
        .filter((x): x is SlideMediaImage => x !== null)
    : [];

  let video: SlideMediaVideo | null = null;
  if (m["video"] && typeof m["video"] === "object" && !Array.isArray(m["video"])) {
    const v = m["video"] as Record<string, unknown>;
    const rawId = str(v["videoId"]);
    const rawEmbed = str(v["embedUrl"]) || str(v["videoUrl"]);
    const ratio = str(v["aspectRatio"]);
    const vPos = str(v["position"]);
    let videoId = "";
    let embedUrl = "";
    let provider: SlideMediaVideo["provider"] = "youtube";

    const fromId = rawId && rawId !== "direct" ? buildSafeYouTubeEmbedUrl(rawId) : null;
    if (fromId) {
      videoId = rawId;
      embedUrl = fromId;
    } else if (rawEmbed) {
      const parsed = extractYouTubeVideoId(rawEmbed);
      if (parsed.ok) {
        videoId = parsed.videoId;
        embedUrl = parsed.embedUrl;
      } else {
        const safeDirect = safeUrlStr(rawEmbed);
        if (
          safeDirect &&
          (/^https?:\/\//i.test(safeDirect) ||
            safeDirect.startsWith("/uploads/") ||
            safeDirect.startsWith("/audio/"))
        ) {
          provider = "direct";
          videoId = "direct";
          embedUrl = safeDirect;
        }
      }
    }

    if (videoId && embedUrl) {
      video = {
        provider,
        videoId,
        title: str(v["title"]) || "পাঠের সহায়ক ভিডিও",
        embedUrl,
        aspectRatio: ratio === "4:3" || ratio === "16:9" ? ratio : "16:9",
        position: vPos === "center" || vPos === "right" || vPos === "below" ? vPos : "center",
      };
    }
  }

  if (
    images.length === 0 &&
    video === null &&
    m["video"] === undefined &&
    m["images"] === undefined
  ) {
    return undefined;
  }
  return { images, video };
}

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
    errors.push("slides তালিকা খালি — কমপক্ষে ১টি স্লাইড থাকতে হবে।");
  }
  if (rawSlides.length > 60) {
    errors.push("সর্বোচ্চ ৬০টি স্লাইড দেওয়া যাবে।");
  }

  const rawMeta =
    obj["lessonMetadata"] && typeof obj["lessonMetadata"] === "object"
      ? (obj["lessonMetadata"] as Record<string, unknown>)
      : undefined;

  const className =
    str(obj["className"]) || (rawMeta ? str(rawMeta["className"]) : "") || undefined;
  const subjectName =
    str(obj["subjectName"]) || (rawMeta ? str(rawMeta["subjectName"]) : "") || undefined;
  const chapterName =
    str(obj["chapterName"]) || (rawMeta ? str(rawMeta["chapterName"]) : "") || undefined;
  const periodLabel =
    str(obj["periodLabel"]) || (rawMeta ? str(rawMeta["periodLabel"]) : "") || undefined;
  const periodTitle =
    str(obj["periodTitle"]) || (rawMeta ? str(rawMeta["periodTitle"]) : "") || undefined;

  const slides: SlideItem[] = rawSlides.map((item, idx) => {
    const s = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const num = Number(s["slideNumber"]) || idx + 1;
    const rawStage = str(s["stage"]) as SlideStageId;
    const fallbackPreset = SLIDE_STAGES_16[Math.min(idx, SLIDE_STAGES_16.length - 1)]!;
    const stage: SlideStageId = VALID_STAGES.has(rawStage) ? rawStage : fallbackPreset.stage;
    const matchedPreset = getStagePreset(stage);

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

    const rawLegacyStage = str(s["legacyStage"]) as LegacySlideStageId;
    const media = parseMedia(s["media"]);
    const stageIcon = safeUrlStr(s["stageIcon"]);
    const audioUrl = safeUrlStr(s["audioUrl"]);
    const teacherPhotoUrl = safeUrlStr(s["teacherPhotoUrl"]);
    const rawTransition = str(s["transition"]);
    const transition: SlideTransitionType | undefined =
      rawTransition === "fade" || rawTransition === "slide" || rawTransition === "zoom"
        ? rawTransition
        : undefined;
    const elements = parseElements(s["elements"]);
    const background = parseBackground(s["background"]);
    const textBoxStyle = parseTextBoxStyle(s["textBoxStyle"]);

    return {
      slideNumber: num,
      stepNumber: Number(s["stepNumber"]) || matchedPreset.stepNumber,
      stage,
      stageLabel: str(s["stageLabel"]) || matchedPreset.stageLabel,
      ...(VALID_STAGES.has(rawLegacyStage) ? { legacyStage: rawLegacyStage } : {}),
      title: slideTitle || matchedPreset.defaultTitle,
      subtitle: str(s["subtitle"]) || undefined,
      body: str(s["body"]) || undefined,
      ...(textBoxStyle ? { textBoxStyle } : {}),
      speechText: str(s["speechText"]) || undefined,
      ...(audioUrl ? { audioUrl } : {}),
      ...(typeof s["autoPlayAudio"] === "boolean" ? { autoPlayAudio: s["autoPlayAudio"] } : {}),
      ...(teacherPhotoUrl ? { teacherPhotoUrl } : {}),
      ...(transition ? { transition } : {}),
      ...(elements ? { elements } : {}),
      emoji: str(s["emoji"]) || matchedPreset.emoji,
      ...(stageIcon ? { stageIcon } : {}),
      imageUrl: safeUrlStr(s["imageUrl"]),
      ...(background ? { background } : {}),
      ...(media ? { media } : {}),
      teacherName: str(s["teacherName"]) || undefined,
      teacherTitle: str(s["teacherTitle"]) || undefined,
      schoolName: str(s["schoolName"]) || undefined,
      teacherBio: str(s["teacherBio"]) || undefined,
      teacherBadge: str(s["teacherBadge"]) || undefined,
      teacherDistrict: str(s["teacherDistrict"]) || undefined,
      teacherPhone: str(s["teacherPhone"]) || undefined,
      videoSearchHint: str(s["videoSearchHint"]) || undefined,
      className: str(s["className"]) || undefined,
      subjectName: str(s["subjectName"]) || undefined,
      chapterName: str(s["chapterName"]) || undefined,
      periodLabel: str(s["periodLabel"]) || undefined,
      lessonSummary: str(s["lessonSummary"]) || undefined,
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

  // Permanently remove redundant Slide 3 (lesson_intro) while folding its metadata onto Slide 2 and re-indexing
  const lessonIntroSlide = slides.find((sl) => sl.stage === "lesson_intro");
  let normalizedSlides = slides;
  if (lessonIntroSlide) {
    const hasTeacherSlide = slides.some(
      (sl) => sl.stage === "teacher_intro" || sl.stage === "intro",
    );
    if (hasTeacherSlide) {
      normalizedSlides = slides
        .filter((sl) => sl.stage !== "lesson_intro")
        .map((sl) => {
          if (sl.stage !== "teacher_intro" && sl.stage !== "intro") return sl;
          return {
            ...sl,
            className: sl.className || lessonIntroSlide.className,
            subjectName: sl.subjectName || lessonIntroSlide.subjectName,
            chapterName: sl.chapterName || lessonIntroSlide.chapterName,
            periodLabel: sl.periodLabel || lessonIntroSlide.periodLabel,
            textbookPage: sl.textbookPage || lessonIntroSlide.textbookPage,
            lessonSummary:
              sl.lessonSummary ||
              lessonIntroSlide.lessonSummary ||
              lessonIntroSlide.subtitle ||
              lessonIntroSlide.body,
          };
        });
    } else {
      normalizedSlides = slides.map((sl) =>
        sl.stage === "lesson_intro"
          ? {
              ...sl,
              stage: "teacher_intro" as const,
              stageLabel: "শিক্ষক ও পাঠ পরিচিতি",
              title: "শিক্ষক ও পাঠ পরিচিতি",
              emoji: "👩‍🏫",
              teacherPhotoUrl: DEFAULT_TEACHER_PHOTO,
              teacherName: DEFAULT_TEACHER_NAME,
              teacherBio: DEFAULT_TEACHER_BIO,
              lessonSummary: sl.lessonSummary || sl.subtitle || sl.body,
            }
          : sl,
      );
    }
    normalizedSlides = renumberSlides(normalizedSlides);
  }

  const rawVersion = Number(obj["version"]);
  const version: 1 | 2 | 3 = rawVersion === 3 ? 3 : rawVersion === 2 ? 2 : 1;
  const rawPres =
    obj["presentationSettings"] && typeof obj["presentationSettings"] === "object"
      ? (obj["presentationSettings"] as Record<string, unknown>)
      : undefined;
  const defaultBackground = parseBackground(obj["defaultBackground"]);

  return {
    ok: true,
    deck: {
      version,
      title,
      className,
      subjectName,
      chapterName,
      periodLabel,
      periodTitle,
      lessonMetadata: {
        className,
        subjectName,
        chapterName,
        periodLabel,
        periodTitle,
        teacherName: rawMeta ? str(rawMeta["teacherName"]) || undefined : undefined,
        teacherTitle: rawMeta ? str(rawMeta["teacherTitle"]) || undefined : undefined,
        schoolName: rawMeta ? str(rawMeta["schoolName"]) || undefined : undefined,
      },
      presentationSettings: {
        aspectRatio: "16:9",
        width: Number(rawPres?.["width"]) || 1280,
        height: Number(rawPres?.["height"]) || 720,
        fullscreenEnabled: rawPres?.["fullscreenEnabled"] !== false,
      },
      ...(defaultBackground ? { defaultBackground } : {}),
      slides: normalizedSlides,
    },
  };
}

export function tryParseDeckFromSlideUrl(slideUrl: string): LessonSlideDeck | null {
  const trimmed = slideUrl.trim();
  if (!trimmed.startsWith("{")) return null;
  const v = validateSlideDeck(trimmed);
  return v.ok ? v.deck : null;
}

export type StageCoverageReport = {
  presentStages: SlideStage16Id[];
  missingStages: { stage: SlideStage16Id; stageLabel: string; required: boolean }[];
  missingMandatory: { stage: SlideStage16Id; stageLabel: string }[];
  orderWarnings: string[];
  isPublishReady: boolean;
};

export function validateDeckStages(deck: LessonSlideDeck): StageCoverageReport {
  const mapStageTo16 = (s: SlideItem): SlideStage16Id[] => {
    if (s.stage === "intro" || s.stage === "lesson_intro") return ["teacher_intro"];
    if (STAGE_16_BY_ID.has(s.stage as SlideStage16Id)) return [s.stage as SlideStage16Id];
    if (s.stage === "textbook_open") return ["practice_task"];
    return ["practice"];
  };

  const presentSet = new Set<SlideStage16Id>(deck.slides.flatMap(mapStageTo16));
  const missingStages = SLIDE_STAGES_16.filter((p) => !presentSet.has(p.stage)).map((p) => ({
    stage: p.stage,
    stageLabel: p.stageLabel,
    required: Boolean(p.required),
  }));
  const missingMandatory = missingStages
    .filter((m) => MANDATORY_STAGES.includes(m.stage))
    .map(({ stage, stageLabel }) => ({ stage, stageLabel }));

  const orderWarnings: string[] = [];
  let maxStep = 0;
  for (const sl of deck.slides) {
    const mapped = mapStageTo16(sl)[0]!;
    const step =
      sl.stage === "intro" ? 2 : (STAGE_16_BY_ID.get(mapped)?.stepNumber ?? sl.stepNumber);
    if (step < maxStep) {
      orderWarnings.push(`স্লাইড ${sl.slideNumber} (${sl.stageLabel}) নির্ধারিত ক্রমের বাইরে রয়েছে।`);
    }
    if (step > maxStep) maxStep = step;
  }

  return {
    presentStages: Array.from(presentSet),
    missingStages,
    missingMandatory,
    orderWarnings,
    isPublishReady: missingMandatory.length === 0,
  };
}

export function renumberSlides(slides: SlideItem[]): SlideItem[] {
  return slides.map((s, idx) => {
    const preset = getStagePreset(s.stage);
    return {
      ...s,
      slideNumber: idx + 1,
      stepNumber: preset.stepNumber,
    };
  });
}

/**
 * Computes Bengali display labels for slides, supporting dynamic Slide 9 expansion (৯.১, ৯.২, ...).
 */
export function computeSlideDisplayLabels(slides: SlideItem[]): string[] {
  const practiceTaskCount = slides.filter((s) => s.stage === "practice_task").length;
  const practiceCount = slides.filter((s) => s.stage === "practice").length;
  let mainNum = 0;
  let taskBase: number | null = null;
  let taskSubIdx = 0;
  let practiceBase: number | null = null;
  let practiceSubIdx = 0;

  return slides.map((s) => {
    if (practiceTaskCount > 1 && s.stage === "practice_task") {
      if (taskBase === null) {
        mainNum += 1;
        taskBase = mainNum;
      }
      taskSubIdx += 1;
      return `${toBn(taskBase)}.${toBn(taskSubIdx)}`;
    }
    if (practiceCount > 1 && s.stage === "practice") {
      if (practiceBase === null) {
        mainNum += 1;
        practiceBase = mainNum;
      }
      practiceSubIdx += 1;
      return `${toBn(practiceBase)}.${toBn(practiceSubIdx)}`;
    }
    mainNum += 1;
    return toBn(mainNum);
  });
}

/**
 * Inserts an extra Slide 9 practice sub-slide right after existing 'practice' slides.
 */
export function insertPracticeSubSlide(
  deck: LessonSlideDeck,
  template?: Partial<SlideItem>,
): { deck: LessonSlideDeck; insertedIndex: number } {
  const preset = getStagePreset("practice");
  const subjName = deck.subjectName || deck.lessonMetadata?.subjectName;
  const existingPracticeCount = deck.slides.filter((s) => s.stage === "practice").length;
  const lastPracticeIdx = deck.slides.reduce(
    (acc, sl, idx) => (sl.stage === "practice" ? idx : acc),
    -1,
  );
  const afterTaskIdx = deck.slides.findIndex((sl) => sl.stage === "practice_task");
  const insertPos =
    lastPracticeIdx >= 0
      ? lastPracticeIdx + 1
      : afterTaskIdx >= 0
        ? afterTaskIdx + 1
        : Math.min(8, deck.slides.length);

  const subNo = toBn(existingPracticeCount + 1);
  const practiceStepBn = toBn(preset.stepNumber);
  const newSlide: SlideItem = {
    slideNumber: insertPos + 1,
    stepNumber: preset.stepNumber,
    stage: "practice",
    stageLabel: preset.stageLabel,
    emoji: preset.emoji,
    stageIcon: getDefaultStageIcon("practice"),
    transition: "slide",
    title: template?.title || `অনুশীলন (অতিরিক্ত ধাপ ${practiceStepBn}.${subNo})`,
    subtitle: template?.subtitle || "ক্লিক করে ধাপে ধাপে অনুশীলন ও উত্তর দেখো",
    body: template?.body || "",
    speechText: template?.speechText || `অনুশীলন ধাপ ${practiceStepBn}.${subNo}`,
    background: getDefaultStageBackground("practice", subjName),
    media: { images: [], video: null },
    ...template,
  };

  const nextSlides = [
    ...deck.slides.slice(0, insertPos),
    newSlide,
    ...deck.slides.slice(insertPos),
  ];
  return {
    deck: {
      ...deck,
      slides: renumberSlides(nextSlides),
    },
    insertedIndex: insertPos,
  };
}

export function sortSlidesByStageOrder(slides: SlideItem[]): SlideItem[] {
  const thankYouSlides = slides.filter((s) => s.stage === "thank_you");
  const otherSlides = slides.filter((s) => s.stage !== "thank_you");

  const sorted = [...otherSlides].sort((a, b) => {
    const sa = getStagePreset(a.stage).stepNumber;
    const sb = getStagePreset(b.stage).stepNumber;
    if (sa !== sb) return sa - sb;
    return a.slideNumber - b.slideNumber;
  });

  const finalSlides = [
    ...sorted,
    ...(thankYouSlides.length > 0
      ? thankYouSlides
      : [
          {
            slideNumber: sorted.length + 1,
            stepNumber: 15,
            stage: "thank_you" as const,
            stageLabel: "ধন্যবাদ ও সমাপ্তি",
            emoji: "🙏",
            title: "ধন্যবাদ ও আজকের পাঠ সমাপ্তি",
            subtitle: "সবাইকে অনেক ভালোবাসা ও শুভেচ্ছা",
            body: "আজকের ক্লাসে মনোযোগ ও আনন্দের সাথে অংশগ্রহণ করার জন্য তোমাদের সবাইকে অসংখ্য ধন্যবাদ! ভালো থেকো, সুস্থ থেকো।",
            speechText:
              "আজকের পাঠে অংশ নেওয়ার জন্য সবাইকে অনেক ধন্যবাদ! ভালো থেকো, দেখা হবে পরের ক্লাসে।",
            media: { images: [], video: null },
          },
        ]),
  ];
  return renumberSlides(finalSlides);
}

/**
 * Combines separate teacher_intro and lesson_intro slides into a single 2-column 'intro' slide.
 */
export function mergeIntroSlides(deck: LessonSlideDeck): LessonSlideDeck {
  const teacher = deck.slides.find((s) => s.stage === "teacher_intro");
  const lesson = deck.slides.find((s) => s.stage === "lesson_intro");
  const existingIntro = deck.slides.find((s) => s.stage === "intro");
  if (existingIntro && !teacher && !lesson) return deck;

  const combined: SlideItem = {
    slideNumber: 2,
    stepNumber: 2,
    stage: "intro",
    stageLabel: COMBINED_INTRO_PRESET.stageLabel,
    emoji: "🪪",
    stageIcon: existingIntro?.stageIcon ?? teacher?.stageIcon ?? getDefaultStageIcon("intro"),
    title: existingIntro?.title ?? "শিক্ষক ও পাঠ পরিচিতি",
    subtitle: existingIntro?.subtitle ?? lesson?.subtitle ?? deck.periodTitle,
    teacherPhotoUrl:
      existingIntro?.teacherPhotoUrl ?? teacher?.teacherPhotoUrl ?? DEFAULT_TEACHER_PHOTO,
    teacherName:
      existingIntro?.teacherName ?? teacher?.teacherName ?? deck.lessonMetadata?.teacherName,
    teacherTitle:
      existingIntro?.teacherTitle ?? teacher?.teacherTitle ?? deck.lessonMetadata?.teacherTitle,
    schoolName: existingIntro?.schoolName ?? teacher?.schoolName ?? deck.lessonMetadata?.schoolName,
    teacherBio: normalizeTeacherBio(
      existingIntro?.teacherBio ?? teacher?.teacherBio ?? teacher?.body,
      existingIntro?.teacherName ?? teacher?.teacherName ?? deck.lessonMetadata?.teacherName,
      existingIntro?.teacherTitle ?? teacher?.teacherTitle ?? deck.lessonMetadata?.teacherTitle,
      existingIntro?.schoolName ?? teacher?.schoolName ?? deck.lessonMetadata?.schoolName,
    ),
    className: existingIntro?.className ?? lesson?.className ?? deck.className,
    subjectName: existingIntro?.subjectName ?? lesson?.subjectName ?? deck.subjectName,
    chapterName: existingIntro?.chapterName ?? lesson?.chapterName ?? deck.chapterName,
    periodLabel: existingIntro?.periodLabel ?? lesson?.periodLabel ?? deck.periodLabel,
    textbookPage: existingIntro?.textbookPage ?? lesson?.textbookPage,
    lessonSummary: existingIntro?.lessonSummary ?? lesson?.lessonSummary ?? lesson?.body,
    speechText:
      existingIntro?.speechText ??
      ([teacher?.speechText, lesson?.speechText].filter(Boolean).join(" ") || undefined),
    background:
      existingIntro?.background ??
      teacher?.background ??
      lesson?.background ??
      getDefaultStageBackground("intro", deck.subjectName),
    media: existingIntro?.media ?? teacher?.media ?? lesson?.media ?? { images: [], video: null },
  };

  let inserted = false;
  const nextSlides: SlideItem[] = [];
  for (const sl of deck.slides) {
    if (sl.stage === "intro" || sl.stage === "teacher_intro" || sl.stage === "lesson_intro") {
      if (!inserted) {
        nextSlides.push(combined);
        inserted = true;
      }
      continue;
    }
    nextSlides.push(sl);
  }
  if (!inserted) {
    nextSlides.splice(Math.min(1, nextSlides.length), 0, combined);
  }

  return {
    ...deck,
    slides: renumberSlides(nextSlides),
  };
}

/**
 * Migration Adapter: Losslessly converts v1 15-slide decks into the v2 16-stage schema.
 * Preserves all visuals, words, traceTarget, strokeSteps, readingLines, groups, gridChars, evaluationOptions.
 */
export function migrateDeckToV2(inputDeck: LessonSlideDeck): LessonSlideDeck {
  const meta: LessonMetadata = {
    className: inputDeck.className ?? inputDeck.lessonMetadata?.className,
    subjectName: inputDeck.subjectName ?? inputDeck.lessonMetadata?.subjectName,
    chapterName: inputDeck.chapterName ?? inputDeck.lessonMetadata?.chapterName,
    periodLabel: inputDeck.periodLabel ?? inputDeck.lessonMetadata?.periodLabel,
    periodTitle: inputDeck.periodTitle ?? inputDeck.lessonMetadata?.periodTitle,
    teacherName: inputDeck.lessonMetadata?.teacherName,
    teacherTitle: inputDeck.lessonMetadata?.teacherTitle,
    schoolName: inputDeck.lessonMetadata?.schoolName,
  };

  const migratedSlides: SlideItem[] = inputDeck.slides
    .filter((sl) => sl.stage !== "lesson_intro")
    .map((sl) => {
      let stage: SlideStage16Id | CombinedIntroStageId;
      let legacyStage: LegacySlideStageId | undefined = sl.legacyStage;

      if (sl.stage === "intro") {
        stage = "intro";
      } else if (STAGE_16_BY_ID.has(sl.stage as SlideStage16Id)) {
        stage = sl.stage as SlideStage16Id;
      } else {
        legacyStage = sl.stage as LegacySlideStageId;
        stage = sl.stage === "textbook_open" ? "practice_task" : "practice";
      }

      const preset = getStagePreset(stage);
      if (sl.stage === "teacher_intro" || sl.stage === "intro") {
        meta.teacherName = sl.teacherName ?? meta.teacherName;
        meta.teacherTitle = sl.teacherTitle ?? meta.teacherTitle;
        meta.schoolName = sl.schoolName ?? meta.schoolName;
      }

      // Carry legacy imageUrl into media.images cleanly without losing imageUrl
      const existingImages = sl.media?.images ?? [];
      const mergedImages: SlideMediaImage[] =
        existingImages.length > 0
          ? existingImages
          : sl.imageUrl
            ? [
                {
                  id: `img_migrated_${sl.slideNumber}`,
                  src: sl.imageUrl,
                  alt: sl.title,
                  position: "center",
                  fit: "contain",
                  size: "md",
                },
              ]
            : [];

      return {
        ...sl,
        stage,
        stepNumber: preset.stepNumber,
        stageLabel: preset.stageLabel,
        ...(legacyStage ? { legacyStage } : {}),
        media: {
          images: mergedImages,
          video: sl.media?.video ?? null,
        },
      };
    });

  const existingStages = new Set<string>(migratedSlides.map((s) => s.stage));
  if (existingStages.has("intro")) {
    existingStages.add("teacher_intro");
  }
  const defaults = createSampleDeck({
    className: meta.className,
    subjectName: meta.subjectName,
    chapterName: meta.chapterName,
    periodLabel: meta.periodLabel,
    periodTitle: meta.periodTitle,
    teacherName: meta.teacherName,
    teacherTitle: meta.teacherTitle,
    schoolName: meta.schoolName,
  });

  for (const defSlide of defaults.slides) {
    const alreadyCovered =
      defSlide.stage === "intro"
        ? existingStages.has("intro") || existingStages.has("teacher_intro")
        : existingStages.has(defSlide.stage);
    if (!alreadyCovered) {
      if (defSlide.stage === "thank_you") {
        // Check if legacy homework carried closing body text
        const hw = migratedSlides.find((s) => s.stage === "homework");
        migratedSlides.push({
          ...defSlide,
          body: hw?.body || defSlide.body,
        });
      } else {
        migratedSlides.push(defSlide);
      }
    }
  }

  return {
    version: 2,
    title: inputDeck.title,
    className: meta.className,
    subjectName: meta.subjectName,
    chapterName: meta.chapterName,
    periodLabel: meta.periodLabel,
    periodTitle: meta.periodTitle,
    lessonMetadata: meta,
    presentationSettings: {
      aspectRatio: "16:9",
      width: 1280,
      height: 720,
      fullscreenEnabled: true,
    },
    slides: sortSlidesByStageOrder(migratedSlides),
  };
}

export type PeriodSyncContext = {
  className?: string | undefined;
  subjectName?: string | undefined;
  chapterName?: string | undefined;
  periodLabel?: string | undefined;
  periodTitle?: string | undefined;
  teacherName?: string | undefined;
  teacherTitle?: string | undefined;
  schoolName?: string | undefined;
  tb?: string | undefined;
  tg?: string | undefined;
  outcomes?: string | undefined;
  materials?: string | undefined;
  methods?: string | undefined;
  steps?: string[] | undefined;
};

export function cleanLessonTitle(rawTitle?: string): string {
  return (rawTitle || "")
    .replace(/^আজকের\s*পাঠ\s*(?::|ঃ|-)?\s*/i, "")
    .replace(/^পাঠ\s*শিরোনাম\s*(?::|ঃ|-)*\s*/i, "")
    .trim();
}

export function formatDeclarationLessonTitle(rawTitle?: string): string {
  const cleaned = cleanLessonTitle(rawTitle) || "ছোটো - বড় তুলনা।";
  return cleaned.endsWith("।") || cleaned.endsWith("!") || cleaned.endsWith("?")
    ? cleaned
    : `${cleaned}।`;
}

export function formatTextbookPageLabel(rawTb?: string): string {
  const trimmed = (rawTb || "").trim();
  if (!trimmed || /^(?:TB-?)?N\/A$/i.test(trimmed)) return "";
  const stripped = trimmed.replace(/^TB\s*[-:]\s*/i, "").trim();
  if (!stripped || /^N\/A$/i.test(stripped)) return "";
  if (stripped.includes("পৃষ্ঠা") || /page/i.test(stripped)) return stripped;
  return `${stripped} পৃষ্ঠা`;
}

export function createSampleDeck(ctx?: PeriodSyncContext): LessonSlideDeck {
  const cls = ctx?.className || "প্রথম";
  const subj = ctx?.subjectName || "আমার বাংলা বই";
  const ch = ctx?.chapterName || DEFAULT_SLIDE2_CHAPTER;
  const pLabel = ctx?.periodLabel || "পিরিয়ড ১";
  const pTitle = cleanLessonTitle(ctx?.periodTitle) || DEFAULT_SLIDE2_SUBTITLE;
  const rawTeacherName = (ctx?.teacherName || "").trim();
  const isDefaultOrLegacyTeacher =
    !rawTeacherName ||
    /md\.?\s*mostafa\s*kamal/i.test(rawTeacherName) ||
    rawTeacherName === "শ্রেণি শিক্ষক" ||
    rawTeacherName === DEFAULT_TEACHER_NAME;
  const teacherName = isDefaultOrLegacyTeacher ? DEFAULT_TEACHER_NAME : rawTeacherName;
  const teacherTitle = ctx?.teacherTitle || "সহকারী শিক্ষক";
  const schoolName = ctx?.schoolName || "শিকড়ী সরকারি প্রাথমিক বিদ্যালয়, সাতক্ষীরা";
  const teacherBio = isDefaultOrLegacyTeacher
    ? DEFAULT_TEACHER_BIO
    : `${teacherName} (${teacherTitle}, ${schoolName})`;
  const formattedTb = formatTextbookPageLabel(ctx?.tb);
  const tbPage = formattedTb || (ctx?.tb === undefined ? "২৬ পৃষ্ঠা" : "");
  const formattedDeclarationTitle = formatDeclarationLessonTitle(
    ctx?.periodTitle || "ছোটো - বড় তুলনা।",
  );

  const rawOutcomes = ctx?.outcomes
    ? ctx.outcomes
        .split(/\s*_\s*/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const sampleOutcomes =
    rawOutcomes.length > 0
      ? rawOutcomes
      : [
          "শোনা: বাক্য ও শব্দে ব্যবহৃত মূল ধ্বনি মনোযোগ দিয়ে শুনে শনাক্ত করতে পারবে।",
          "বলা: ছবি দেখে প্রমিত উচ্চারণে বর্ণ ও নতুন শব্দ স্পষ্টভাবে বলতে পারবে।",
          "পড়া: পাঠ্যবইয়ের বর্ণ ও শব্দ চিনে শুদ্ধভাবে পড়তে পারবে।",
          "লেখা: সঠিক প্রবাহে মাত্রাসহ বর্ণটি সুন্দরভাবে লিখতে পারবে।",
        ];

  const warmupBody =
    ctx?.steps && ctx.steps.length > 0 && ctx.steps[0]
      ? ctx.steps[0]
      : "ছবিগুলো দেখো এবং বাস্তব অভিজ্ঞতা থেকে নিজেদের মধ্যে আলোচনা করো।";
  const warmupSpeech = `আজকের পাঠের প্রস্তুতি: ${warmupBody}`;

  const slides: SlideItem[] = [
    {
      slideNumber: 1,
      stepNumber: 1,
      stage: "greeting",
      stageLabel: "শুভেচ্ছা ও স্বাগতম",
      emoji: "🌺",
      transition: "fade",
      title: "সবাইকে শুভেচ্ছা ও স্বাগতম!",
      subtitle: "শুভ সকাল প্রিয় শিক্ষার্থীরা",
      body: "আজকের আনন্দময় পাঠে তোমাদের সবাইকে স্বাগতম। চলো আমরা হাসিমুখে নতুন কিছু শিখি!",
      speechText: "শুভ সকাল প্রিয় শিক্ষার্থীরা! আজকের আনন্দময় পাঠে তোমাদের সবাইকে স্বাগতম।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 2,
      stepNumber: 2,
      stage: "teacher_intro",
      stageLabel: "শিক্ষক ও পাঠ পরিচিতি",
      emoji: "👩‍🏫",
      transition: "slide",
      title: "শিক্ষক ও পাঠ পরিচিতি",
      subtitle: pTitle,
      teacherPhotoUrl: DEFAULT_TEACHER_PHOTO,
      teacherName,
      teacherTitle,
      schoolName,
      teacherBio,
      teacherBadge: DEFAULT_TEACHER_BADGE,
      teacherDistrict: DEFAULT_TEACHER_DISTRICT,
      teacherPhone: DEFAULT_TEACHER_WHATSAPP,
      className: cls,
      subjectName: subj,
      chapterName: ch,
      periodLabel: pLabel,
      textbookPage: tbPage,
      lessonSummary: pTitle,
      speechText: `আমি ${teacherBio}। আজকের পাঠ: ${ch} — ${pTitle}।`,
      media: { images: [], video: null },
    },
    {
      slideNumber: 3,
      stepNumber: 3,
      stage: "outcomes",
      stageLabel: "শিখনফল",
      emoji: "🎯",
      transition: "fade",
      title: "এই পাঠ শেষে শিক্ষার্থীরা যা শিখবে",
      subtitle: "পরিমাপযোগ্য শিখনফল (শোনা, বলা, পড়া ও লেখা)",
      outcomes: sampleOutcomes,
      speechText: "এই পাঠ শেষে শিক্ষার্থীরা নির্দিষ্ট শিখনফলগুলো অর্জন করবে।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 5,
      stepNumber: 5,
      stage: "warmup",
      stageLabel: "আবেগ সৃষ্টি / শিখন পরিবেশ সৃষ্টি / বাস্তব পর্যায়",
      emoji: "🖼️",
      title: "ছবি দেখি ও বাস্তব অভিজ্ঞতা থেকে বলি",
      subtitle: ctx?.materials
        ? `প্রয়োজনীয় উপকরণ: ${ctx.materials}`
        : "বলো তো ছবিগুলোতে কী কী দেখা যাচ্ছে?",
      body: warmupBody,
      visuals: [
        { emoji: "🌟", label: "বাস্তব পর্যায়", caption: ctx?.materials || "পাঠ-সংশ্লিষ্ট উপকরণ" },
      ],
      questions: [
        "আজকের পাঠের বিষয়ের সাথে তোমার বাস্তব অভিজ্ঞতার কী মিল পাও?",
        "এই বিষয়ে তোমার কী মনে হয়?",
      ],
      speechText: warmupSpeech,
      videoSearchHint: `${ch} ${pTitle} শিশুতোষ পাঠ`,
      media: { images: [], video: null },
    },
    {
      slideNumber: 5,
      stepNumber: 6,
      stage: "declaration",
      stageLabel: "পাঠ ঘোষণা",
      emoji: "📢",
      title: "আজকের পাঠ ঘোষণা",
      subtitle: "চলো সবাই মিলে আনন্দের সাথে আজকের পাঠটি শিখি!",
      body: formattedDeclarationTitle,
      textBoxStyle: { ...DEFAULT_DECLARATION_TEXTBOX_STYLE, fontSize: 34 },
      speechText: `পাঠ শিরোনাম: ${formattedDeclarationTitle} চলো সবাই মিলে আনন্দের সাথে আজকের পাঠটি শিখি!`,
      media: { images: [], video: null },
    },
    {
      slideNumber: 7,
      stepNumber: 7,
      stage: "practice_question",
      stageLabel: "অনুশীলন — মূল প্রশ্ন",
      emoji: "❓",
      title: "অনুশীলন — মূল প্রশ্ন",
      subtitle: "ছবি ও পাঠ ভেবে নিচের প্রশ্নগুলোর উত্তর খুঁজে বের করো",
      questions: [
        "‘ক’ ধ্বনি দিয়ে শুরু হয় এমন তিনটি পরিচিত জিনিসের নাম বলো।",
        "কলম, কমলা ও কলস—এই তিনটি শব্দের শুরুতে কোন একই বর্ণ আছে?",
        "বর্ণের উপরে পূর্ণ মাত্রা কোথায় দিতে হয়?",
      ],
      body: "শিক্ষার্থীরা ছবি ও পূর্বজ্ঞান মিলিয়ে মূল প্রশ্নগুলোর উত্তর চিন্তা করবে ও বলবে।",
      speechText: "এসো মূল প্রশ্নগুলো ভাবি: ক দিয়ে শুরু হয় এমন তিনটি পরিচিত জিনিসের নাম কী কী?",
      media: { images: [], video: null },
    },
    {
      slideNumber: 8,
      stepNumber: 8,
      stage: "practice_task",
      stageLabel: "অনুশীলন — কাজ",
      emoji: "🛠️",
      title: "অনুশীলন — হাতে-কলমে কাজ ও পাঠ্যবই সংযোগ",
      subtitle: `পাঠ্যবইয়ের ${tbPage} খুলে হাতে-কলমে অনুশীলন`,
      textbookPage: tbPage,
      words: [
        { word: "কলম", parts: ["ক", "ল", "ম"], emoji: "🖊️", sentence: "কলম দিয়ে লিখি।" },
        { word: "কমলা", parts: ["ক", "ম", "লা"], emoji: "🍊", sentence: "কমলা একটি মিষ্টি ফল।" },
        { word: "কলস", parts: ["ক", "ল", "স"], emoji: "🏺", sentence: "কলসে পানি রাখি।" },
      ],
      body: `তোমাদের পাঠ্যবইয়ের ${tbPage} খোলো এবং কার্ডে চাপ দিয়ে বর্ণ মিলিয়ে শব্দ গঠন অনুশীলন করো।`,
      speechText: `পাঠ্যবইয়ের ${tbPage} খোলো এবং বর্ণ মিলিয়ে কলম, কমলা ও কলস শব্দ গঠন করো।`,
      media: { images: [], video: null },
    },
    {
      slideNumber: 9,
      stepNumber: 9,
      stage: "practice",
      stageLabel: "অনুশীলন",
      emoji: "✍️",
      title: "অনুশীলন — উচ্চারণ ও সঠিক প্রবাহে লেখা",
      subtitle: "প্রথমে বাক্য পড়ো, তারপর বোর্ডে আঙুল বা মাউস দিয়ে লেখো",
      readingLines: ["ক — কল, কলম, কমলা, কলস।", "কল থেকে পানি পড়ে।", "কলম দিয়ে সুন্দর করে লিখি।"],
      traceTarget: "ক",
      strokeSteps: [
        "১. প্রথমে বাম থেকে ডানে সোজা মাত্রা টানি।",
        "২. মাত্রার মাঝখান থেকে নিচে ও বামে কোণা করে ঘুরিয়ে আনি।",
        "৩. ডান পাশে ছোট বাঁকা গোল অংশটি যুক্ত করি।",
      ],
      speechText: "এখন প্রমিত উচ্চারণে লাইনগুলো পড়ো এবং ডানের বোর্ডে ক বর্ণ লেখা অনুশীলন করো।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 10,
      stepNumber: 10,
      stage: "individual_work",
      stageLabel: "একক কাজ",
      emoji: "🙋",
      title: "একক কাজ",
      subtitle: "প্রত্যেকে একা একা নিজের খাতায় বা স্ক্রিনে চেষ্টা করো",
      traceTarget: "ক",
      questions: [
        "নিজের খাতায় মাত্রাসহ স্পষ্ট করে ‘ক’ বর্ণটি ৩ বার লেখো।",
        "তোমার চারপাশের ‘ক’ দিয়ে শুরু এমন ১টি বস্তুর নাম বলো।",
      ],
      body: "প্রতিটি শিক্ষার্থী কারও সাহায্য ছাড়া নিজে নিজে কাজটি সম্পন্ন করবে।",
      speechText: "এবার একক কাজ: সবাই একা একা নিজের খাতায় ও বোর্ডে ‘ক’ বর্ণটি লেখো।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 11,
      stepNumber: 11,
      stage: "pair_work",
      stageLabel: "জোড়ায় কাজ",
      emoji: "🤝",
      title: "জোড়ায় কাজ",
      subtitle: "পাশের বন্ধুর সাথে দুজনে মিলে অনুশীলন করো",
      visuals: [
        { emoji: "🖊️", label: "কলম", caption: "বন্ধুকে ‘ক’ দেখাও" },
        { emoji: "🍊", label: "কমলা", caption: "উচ্চারণ করে শোনাও" },
        { emoji: "🏺", label: "কলস", caption: "বইয়ে খুঁজে বের করো" },
      ],
      body: "একজন পাঠ্যবইয়ে ‘ক’ বর্ণ আঙুল দিয়ে দেখাবে, অন্যজন প্রমিত উচ্চারণে পড়বে—তারপর পালা বদল করবে।",
      speechText: "জোড়ায় কাজ: পাশের বন্ধুর সাথে মিলে শব্দগুলো বলো ও বর্ণ চিহ্নিত করো।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 12,
      stepNumber: 12,
      stage: "group_work",
      stageLabel: "দলীয় কাজ",
      emoji: "👥",
      title: "দলীয় কাজ: ‘ক’ বর্ণ খুঁজে বের করি",
      subtitle: "দলে মিলে এলোমেলো বর্ণের ঝুড়ি থেকে সব ‘ক’ বর্ণ খুঁজে বের করে চাপ দাও",
      groups: [
        { name: "কমলা দল", emoji: "🍊", instruction: "বোর্ড থেকে সব ‘ক’ বর্ণ খুঁজে বের করো।" },
        { name: "কলস দল", emoji: "🏺", instruction: "‘ক’ দিয়ে গঠিত দুটি নতুন শব্দ লিখো।" },
      ],
      targetChar: "ক",
      gridChars: ["অ", "ক", "খ", "ম", "ক", "ল", "আ", "ক", "গ", "স", "ক", "ই"],
      speechText: "কমলা দল ও কলস দল মিলে এলোমেলো বর্ণ থেকে ‘ক’ বর্ণ খুঁজে বের করো।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 13,
      stepNumber: 13,
      stage: "group_presentation",
      stageLabel: "দলীয় উপস্থাপনা",
      emoji: "🎤",
      title: "দলীয় উপস্থাপনা",
      subtitle: "প্রতিটি দলের দলনেতা সবার সামনে কাজ উপস্থাপন করবে",
      groups: [
        { name: "কমলা দল উপস্থাপনা", emoji: "🍊", instruction: "খুঁজে পাওয়া বর্ণ ও ধ্বনি পড়ে শোনাবে।" },
        { name: "কলস দল উপস্থাপনা", emoji: "🏺", instruction: "তৈরি করা নতুন শব্দগুলো বোর্ডে দেখাবে।" },
      ],
      body: "অন্য দলের শিক্ষার্থীরা মনোযোগ দিয়ে শুনবে ও হাততালি দিয়ে উৎসাহ দেবে।",
      speechText: "এখন দলীয় উপস্থাপনা—প্রতিটি দলের একজন করে এসে দলের কাজ সবার সামনে দেখাও।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 14,
      stepNumber: 14,
      stage: "evaluation",
      stageLabel: "মূল্যায়ন",
      emoji: "📝",
      title: "মূল্যায়ন",
      subtitle: "সঠিক উত্তরটি বেছে নাও এবং লেখার মাধ্যমে যাচাই করো",
      evaluationPrompt: "নিচের কোন শব্দটি ‘ক’ বর্ণ দিয়ে শুরু হয়েছে?",
      evaluationOptions: [
        { label: "কলম 🖊️", correct: true },
        { label: "খই 🍿", correct: false },
        { label: "আম 🥭", correct: false },
      ],
      traceTarget: "ক",
      speechText: "চলো যাচাই করি! সঠিক উত্তরটিতে চাপ দাও এবং ‘ক’ বর্ণটি লিখে দেখাও।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 15,
      stepNumber: 15,
      stage: "homework",
      stageLabel: "বাড়ির কাজ",
      emoji: "🏠",
      title: "বাড়ির কাজ",
      subtitle: "পরবর্তী ক্লাসের জন্য অনুশীলন",
      homework:
        "তোমাদের খাতায় সুন্দর করে মাত্রাসহ ‘ক’ বর্ণ ৫ বার লিখে আনবে এবং ‘ক’ দিয়ে ৩টি নতুন শব্দ পরিবারে সবার সাথে বলে অনুশীলন করবে।",
      speechText: "বাড়ির কাজ হলো খাতায় মাত্রাসহ ‘ক’ বর্ণ ৫ বার সুন্দর করে লিখে আনা।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 16,
      stepNumber: 16,
      stage: "thank_you",
      stageLabel: "ধন্যবাদ ও সমাপ্তি",
      emoji: "🙏",
      title: "ধন্যবাদ ও আজকের পাঠ সমাপ্তি",
      subtitle: "সবাইকে অনেক ভালোবাসা ও শুভেচ্ছা",
      body: "আজকের ক্লাসে মনোযোগ ও আনন্দের সাথে অংশগ্রহণ করার জন্য তোমাদের সবাইকে অসংখ্য ধন্যবাদ! ভালো থেকো, সুস্থ থেকো।",
      speechText: "আজকের পাঠে অংশ নেওয়ার জন্য সবাইকে অনেক ধন্যবাদ! ভালো থেকো, দেখা হবে পরের ক্লাসে।",
      media: { images: [], video: null },
    },
  ];

  const enrichedSlides: SlideItem[] = renumberSlides(slides).map((sl) => ({
    ...sl,
    stageIcon: sl.stageIcon ?? getDefaultStageIcon(sl.stage),
    background: sl.background ?? getDefaultStageBackground(sl.stage, subj),
  }));

  return {
    version: 2,
    title: `${ch} — ${pLabel}`,
    className: cls,
    subjectName: subj,
    chapterName: ch,
    periodLabel: pLabel,
    periodTitle: pTitle,
    lessonMetadata: {
      className: cls,
      subjectName: subj,
      chapterName: ch,
      periodLabel: pLabel,
      periodTitle: pTitle,
      teacherName,
      teacherTitle,
      schoolName,
    },
    presentationSettings: {
      aspectRatio: "16:9",
      width: 1280,
      height: 720,
      fullscreenEnabled: true,
    },
    slides: enrichedSlides,
  };
}

export const EXAMPLE_ANIMATED_SLIDE_ELEMENTS: SlideCanvasElement[] = [
  {
    id: "el_q_card",
    type: "card",
    shapeVariant: "rounded_box",
    emoji: "❓",
    content: "ছবিতে কল থেকে কী পড়ছে? ক্লিক করে উত্তর দেখো!",
    x: 6,
    y: 10,
    w: 88,
    h: 24,
    bgColor: "#EFF6FF",
    textColor: "#0F172A",
    borderColor: "#3B82F6",
    fontSize: 26,
    textAlign: "center",
    animation: { type: "flyIn", direction: "top", duration: 0.45, order: 1 },
    speechText: "ছবিতে কল থেকে কী পড়ছে? নিচের বোতামে চাপ দিয়ে উত্তর দেখো।",
  },
  {
    id: "el_trigger_btn",
    type: "button",
    shapeVariant: "pill",
    emoji: "👆",
    content: "উত্তর দেখতে এখানে চাপ দাও",
    x: 24,
    y: 42,
    w: 52,
    h: 18,
    bgColor: "#FEF3C7",
    textColor: "#0F172A",
    borderColor: "#F59E0B",
    fontSize: 22,
    textAlign: "center",
    animation: { type: "bounce", duration: 0.5, order: 2 },
    trigger: {
      triggerId: "trig_answer_1",
      targetElementIds: ["el_answer_card"],
      action: "toggle",
      hint: "উত্তর দেখতে চাপ দাও",
    },
    speechText: "উত্তর দেখতে এখানে চাপ দাও",
  },
  {
    id: "el_answer_card",
    type: "shape",
    shapeVariant: "callout",
    emoji: "💧",
    content: "উত্তর: পানি! ক — কল, কলস, কমলা, কলম।",
    x: 12,
    y: 66,
    w: 76,
    h: 24,
    bgColor: "#DCFCE7",
    textColor: "#0F172A",
    borderColor: "#16A34A",
    fontSize: 25,
    textAlign: "center",
    initiallyHidden: true,
    animation: { type: "zoom", duration: 0.4 },
    speechText: "সঠিক উত্তর: পানি! ক দিয়ে কল, কলস, কমলা, কলম।",
  },
];

export const SLIDE_AI_PROMPT = `তুমি প্রাথমিক বিদ্যালয়ের শ্রেণিকক্ষের জন্য ১৬:৯ ওয়াইডস্ক্রিন ও মোবাইল-বান্ধব ইন্টার‍্যাক্টিভ প্রেজেন্টেশনের ১৫টি ধাপের (Stages) JSON (version: 2) তৈরি করবে। (স্লাইড ২-এ শিক্ষক পরিচিতি ও পাঠ পরিচিতি একসাথে থাকে, তাই আলাদা lesson_intro স্লাইড রাখবে না।) শুধু বৈধ JSON দাও, অন্য কোনো লেখা নয়।

১৫টি বাধ্যতামূলক Stage ক্রম:
১. "greeting" — শুভেচ্ছা ও স্বাগতম
২. "teacher_intro" — শিক্ষক ও পাঠ পরিচিতি (বাম পাশে শিক্ষক পরিচিতি, ডান পাশে className, subjectName, chapterName, periodLabel, textbookPage ও lessonSummary)
৩. "outcomes" — শিখনফল (outcomes: ["শোনা: ...", "বলা: ...", "পড়া: ...", "লেখা: ..."])
৪. "warmup" — আবেগ সৃষ্টি / শিখন পরিবেশ সৃষ্টি / বাস্তব পর্যায় (visuals, questions, videoSearchHint, ঐচ্ছিক media.video)
৫. "declaration" — পাঠ ঘোষণা
৬. "practice_question" — অনুশীলন — মূল প্রশ্ন [বাধ্যতামূলক]
৭. "practice_task" — অনুশীলন — কাজ [বাধ্যতামূলক]
৮. "practice" — অনুশীলন [বাধ্যতামূলক — প্রয়োজনে ৮.১, ৮.২ হিসেবে একাধিক practice স্লাইড দেওয়া যাবে]
৯. "individual_work" — একক কাজ
১০. "pair_work" — জোড়ায় কাজ
১১. "group_work" — দলীয় কাজ
১২. "group_presentation" — দলীয় উপস্থাপনা
১৩. "evaluation" — মূল্যায়ন
১৪. "homework" — বাড়ির কাজ
১৫. "thank_you" — ধন্যবাদ ও সমাপ্তি

অ্যানিমেশন, অডিও ও শেপ-ট্রিগার কাঠামো (প্রতিটি স্লাইডে ঐচ্ছিক):
- "transition": "fade" | "slide" | "zoom"
- "audioUrl": বাংলা MP3 অডিও ফাইল পাথ বা URL (যেমন: "/audio/slide_2.mp3")
- "elements": [
    {
      "id": "el_1",
      "type": "card" | "text" | "shape" | "image" | "button",
      "shapeVariant": "rounded_box" | "pill" | "callout" | "arrow" | "circle" | "star",
      "content": "দৃশ্যমান বাংলা লেখা",
      "x": 10, "y": 15, "w": 80, "h": 25,
      "bgColor": "#FFFBEB", "textColor": "#0F172A", "borderColor": "#F59E0B",
      "animation": { "type": "fade" | "flyIn" | "zoom" | "bounce", "direction": "left" | "right" | "top" | "bottom", "order": 1, "duration": 0.45 },
      "initiallyHidden": false,
      "trigger": { "triggerId": "trig_1", "targetElementIds": ["el_2"], "action": "reveal" | "hide" | "toggle" | "bounce" },
      "speechText": "ক্লিক করলে যা পড়ে শোনাবে"
    }
  ]

সকল স্লাইডের ডিফল্ট ব্যাকগ্রাউন্ড ও হালকা উজ্জ্বল কার্ড নিয়ম:
"background": { "mode": "auto", "src": "/allicon/slide_background.png", "fit": "cover", "overlayOpacity": 0 }
কার্ডের bgColor অবশ্যই হালকা উজ্জ্বল (#FFFFFF, #FFFBEB, #F0FDF4, #EFF6FF, #DCFCE7) এবং textColor "#0F172A" রাখবে।`;

/**
 * Synchronizes Slides 1-5 default metadata (Greeting, Teacher+Lesson Intro, Declaration, and deck root metadata)
 * with the currently selected Class / Subject / Chapter / Period.
 */
export function syncDeckWithPeriodMetadata(
  deck: LessonSlideDeck | null,
  ctx?: PeriodSyncContext,
): LessonSlideDeck {
  const sample = createSampleDeck(ctx);
  if (!deck || !Array.isArray(deck.slides) || deck.slides.length === 0) {
    return sample;
  }

  const cleanedLessonTitle =
    cleanLessonTitle(ctx?.periodTitle) || deck.periodTitle || sample.periodTitle;
  const formattedDeclTitle = formatDeclarationLessonTitle(
    ctx?.periodTitle || cleanedLessonTitle || "আজকের পাঠ",
  );
  const formattedTb = formatTextbookPageLabel(ctx?.tb);
  const sampleByStage = new Map(sample.slides.map((s) => [s.stage, s] as const));

  const nextSlides = deck.slides.map((sl) => {
    if (sl.stage === "greeting") {
      const def = sampleByStage.get("greeting")!;
      return {
        ...def,
        ...sl,
        title: sl.title || def.title,
        subtitle: sl.subtitle || def.subtitle,
        body: sl.body || def.body,
        speechText: sl.speechText || def.speechText,
        stageIcon: sl.stageIcon ?? def.stageIcon,
        background: getDefaultStageBackground("greeting", sample.subjectName),
      };
    }

    if (sl.stage === "teacher_intro" || sl.stage === "intro") {
      const def = sampleByStage.get("teacher_intro")!;
      return {
        ...def,
        ...sl,
        teacherPhotoUrl: sl.teacherPhotoUrl || def.teacherPhotoUrl,
        teacherName: sl.teacherName || def.teacherName,
        teacherTitle: sl.teacherTitle || def.teacherTitle,
        schoolName: sl.schoolName || def.schoolName,
        teacherBadge: sl.teacherBadge || def.teacherBadge,
        teacherDistrict: sl.teacherDistrict || def.teacherDistrict,
        teacherPhone: sl.teacherPhone || def.teacherPhone,
        teacherBio: normalizeTeacherBio(
          sl.teacherBio,
          sl.teacherName || def.teacherName,
          sl.teacherTitle || def.teacherTitle,
          sl.schoolName || def.schoolName,
        ),
        className: ctx?.className || sl.className || def.className,
        subjectName: ctx?.subjectName || sl.subjectName || def.subjectName,
        chapterName: ctx?.chapterName || sl.chapterName || def.chapterName,
        periodLabel: ctx?.periodLabel || sl.periodLabel || def.periodLabel,
        textbookPage: formattedTb || sl.textbookPage || def.textbookPage,
        subtitle: cleanedLessonTitle || sl.subtitle || def.subtitle,
        lessonSummary: cleanedLessonTitle || sl.lessonSummary || def.lessonSummary,
        speechText: `আমি ${sl.teacherName || def.teacherName}। আজকের পাঠ: ${ctx?.chapterName || def.chapterName} — ${cleanedLessonTitle}।`,
        background: getDefaultStageBackground(sl.stage, sample.subjectName),
      };
    }

    if (sl.stage === "outcomes") {
      const def = sampleByStage.get("outcomes")!;
      const rawOutcomes = ctx?.outcomes
        ? ctx.outcomes
            .split(/\s*_\s*/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      return {
        ...def,
        ...sl,
        outcomes: rawOutcomes.length > 0 ? rawOutcomes : sl.outcomes || def.outcomes,
        background: getDefaultStageBackground("outcomes", sample.subjectName),
      };
    }

    if (sl.stage === "warmup") {
      const def = sampleByStage.get("warmup")!;
      const warmupBody =
        ctx?.steps && ctx.steps.length > 0 && ctx.steps[0] ? ctx.steps[0] : sl.body || def.body;
      return {
        ...def,
        ...sl,
        subtitle: ctx?.materials ? `প্রয়োজনীয় উপকরণ: ${ctx.materials}` : sl.subtitle || def.subtitle,
        body: warmupBody,
        speechText: `আজকের পাঠের প্রস্তুতি: ${warmupBody}`,
        background: getDefaultStageBackground("warmup", sample.subjectName),
      };
    }

    if (sl.stage === "declaration") {
      const def = sampleByStage.get("declaration")!;
      return {
        ...def,
        ...sl,
        title: sl.title || def.title,
        subtitle: sl.subtitle || def.subtitle,
        body: ctx?.periodTitle ? formattedDeclTitle : sl.body || formattedDeclTitle,
        textBoxStyle: sl.textBoxStyle ?? def.textBoxStyle,
        speechText: `পাঠ শিরোনাম: ${ctx?.periodTitle ? formattedDeclTitle : sl.body || formattedDeclTitle} চলো সবাই মিলে আনন্দের সাথে আজকের পাঠটি শিখি!`,
        background: getDefaultStageBackground("declaration", sample.subjectName),
      };
    }

    return sl;
  });

  // Guarantee Slides 1-5 & 15 exist if missing from a partial deck
  const presentStages = new Set<string>(nextSlides.map((s) => s.stage));
  if (presentStages.has("intro")) presentStages.add("teacher_intro");
  for (const coreStage of [
    "greeting",
    "teacher_intro",
    "outcomes",
    "warmup",
    "declaration",
    "thank_you",
  ] as const) {
    if (!presentStages.has(coreStage)) {
      const def = sampleByStage.get(coreStage);
      if (def) nextSlides.push(def);
    }
  }

  return {
    ...deck,
    title: sample.title,
    className: ctx?.className || deck.className || sample.className,
    subjectName: ctx?.subjectName || deck.subjectName || sample.subjectName,
    chapterName: ctx?.chapterName || deck.chapterName || sample.chapterName,
    periodLabel: ctx?.periodLabel || deck.periodLabel || sample.periodLabel,
    periodTitle: cleanedLessonTitle || deck.periodTitle,
    lessonMetadata: {
      ...deck.lessonMetadata,
      className: ctx?.className || deck.lessonMetadata?.className || sample.className,
      subjectName: ctx?.subjectName || deck.lessonMetadata?.subjectName || sample.subjectName,
      chapterName: ctx?.chapterName || deck.lessonMetadata?.chapterName || sample.chapterName,
      periodLabel: ctx?.periodLabel || deck.lessonMetadata?.periodLabel || sample.periodLabel,
      periodTitle: cleanedLessonTitle || deck.lessonMetadata?.periodTitle,
      teacherName:
        ctx?.teacherName || deck.lessonMetadata?.teacherName || sample.lessonMetadata?.teacherName,
      teacherTitle:
        ctx?.teacherTitle ||
        deck.lessonMetadata?.teacherTitle ||
        sample.lessonMetadata?.teacherTitle,
      schoolName:
        ctx?.schoolName || deck.lessonMetadata?.schoolName || sample.lessonMetadata?.schoolName,
    },
    slides: sortSlidesByStageOrder(nextSlides),
  };
}

/**
 * Checks whether a raw JSON string looks like a partial / remaining-slides payload
 * (e.g. a bare array `[...]`, `{ stages: [...] }`, missing root `title`, or missing Slides 1-2).
 */
export function isPartialSlidesInput(rawText: string): boolean {
  const cleaned = rawText
    .trim()
    .replace(/^\s*```(?:json)?/i, "")
    .replace(/```\s*$/, "")
    .trim();
  if (!cleaned) return false;
  try {
    const parsed = JSON.parse(cleaned) as unknown;
    if (Array.isArray(parsed)) return true;
    if (!parsed || typeof parsed !== "object") return false;
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj["stages"]) && !Array.isArray(obj["slides"])) return true;
    if (!str(obj["title"]) && Array.isArray(obj["slides"])) return true;
    if (Array.isArray(obj["slides"])) {
      const stages = new Set(
        (obj["slides"] as unknown[])
          .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
          .map((x) => str(x["stage"])),
      );
      if (!stages.has("greeting") && !stages.has("teacher_intro") && !stages.has("intro")) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Accepts partial or remaining-slides JSON (`[...]`, `{ stages: [...] }`, `{ slides: [...] }`, or full deck JSON)
 * and merges them cleanly onto `baseDeck` while keeping synced Slides 1, 2, 5, and default Slide 15 intact.
 */
export function mergeRemainingSlidesJson(
  input: unknown,
  baseDeck: LessonSlideDeck,
  options?: { preserveSyncedDefaults?: boolean },
):
  | { ok: true; deck: LessonSlideDeck; mergedCount: number; replacedStages: string[] }
  | { ok: false; errors: string[] } {
  let raw: unknown = input;
  if (typeof input === "string") {
    const cleaned = input
      .trim()
      .replace(/^\s*```(?:json)?/i, "")
      .replace(/```\s*$/, "")
      .trim();
    if (!cleaned) {
      return { ok: false, errors: ["কোড ফাঁকা — অনুগ্রহ করে স্লাইডের JSON কোড দিন।"] };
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

  let candidateSlides: unknown[] | null = null;
  let rootMeta: Record<string, unknown> = {};
  if (Array.isArray(raw)) {
    candidateSlides = raw;
  } else if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    rootMeta = obj;
    if (Array.isArray(obj["slides"])) {
      candidateSlides = obj["slides"] as unknown[];
    } else if (Array.isArray(obj["stages"])) {
      candidateSlides = obj["stages"] as unknown[];
    }
  }

  if (!candidateSlides || candidateSlides.length === 0) {
    return {
      ok: false,
      errors: [
        'স্লাইডের তালিকা পাওয়া যায়নি — `[ ... ]`, `{ "slides": [ ... ] }` অথবা `{ "stages": [ ... ] }` আকারে বৈধ JSON দিন।',
      ],
    };
  }

  const normalizedWrapper = {
    version: Number(rootMeta["version"]) === 3 ? 3 : 2,
    title: str(rootMeta["title"]) || baseDeck.title,
    className: str(rootMeta["className"]) || baseDeck.className,
    subjectName: str(rootMeta["subjectName"]) || baseDeck.subjectName,
    chapterName: str(rootMeta["chapterName"]) || baseDeck.chapterName,
    periodLabel: str(rootMeta["periodLabel"]) || baseDeck.periodLabel,
    periodTitle: str(rootMeta["periodTitle"]) || baseDeck.periodTitle,
    slides: candidateSlides,
  };

  const validated = validateSlideDeck(normalizedWrapper);
  if (!validated.ok) {
    return { ok: false, errors: validated.errors };
  }

  const preserveSynced = options?.preserveSyncedDefaults !== false;
  const incomingByStage = new Map<string, SlideItem[]>();
  for (const sl of validated.deck.slides) {
    if (
      preserveSynced &&
      (sl.stage === "greeting" || sl.stage === "teacher_intro" || sl.stage === "intro")
    ) {
      continue;
    }
    const existing = incomingByStage.get(sl.stage) ?? [];
    existing.push(sl);
    incomingByStage.set(sl.stage, existing);
  }

  const replacedStages = Array.from(incomingByStage.keys());
  const usedStages = new Set<string>();
  const mergedSlides: SlideItem[] = [];

  for (const baseSl of baseDeck.slides) {
    const stageKey = baseSl.stage === "intro" ? "teacher_intro" : baseSl.stage;
    const incomingList = incomingByStage.get(baseSl.stage) ?? incomingByStage.get(stageKey);
    if (incomingList && incomingList.length > 0 && !usedStages.has(baseSl.stage)) {
      usedStages.add(baseSl.stage);
      if (baseSl.stage === "declaration" && preserveSynced) {
        const inc = incomingList[0]!;
        mergedSlides.push({
          ...baseSl,
          ...inc,
          body: baseSl.body || inc.body,
          textBoxStyle: inc.textBoxStyle ?? baseSl.textBoxStyle,
          speechText: inc.speechText || baseSl.speechText,
          background: inc.background ?? baseSl.background,
          stageIcon: inc.stageIcon ?? baseSl.stageIcon,
        });
      } else {
        for (const inc of incomingList) {
          mergedSlides.push({
            ...inc,
            stageIcon: inc.stageIcon ?? baseSl.stageIcon ?? getDefaultStageIcon(inc.stage),
            background:
              inc.background ?? getDefaultStageBackground(inc.stage, baseDeck.subjectName),
          });
        }
      }
    } else if (!usedStages.has(baseSl.stage)) {
      mergedSlides.push(baseSl);
    }
  }

  // Append any remaining incoming slides whose stage was not yet in baseDeck
  for (const [st, list] of incomingByStage.entries()) {
    if (usedStages.has(st)) continue;
    for (const inc of list) {
      mergedSlides.push({
        ...inc,
        stageIcon: inc.stageIcon ?? getDefaultStageIcon(inc.stage),
        background: inc.background ?? getDefaultStageBackground(inc.stage, baseDeck.subjectName),
      });
    }
  }

  const finalSlides = sortSlidesByStageOrder(mergedSlides);
  return {
    ok: true,
    deck: {
      ...baseDeck,
      version: validated.deck.version === 3 ? 3 : 2,
      slides: finalSlides,
    },
    mergedCount: candidateSlides.length,
    replacedStages,
  };
}

/**
 * Generates a period-synced AI prompt specifically for building the remaining slides
 * (Slides 3-4 & 6-14, while keeping synced Slides 1, 2, 5, and 15 intact).
 */
export function buildRemainingSlidesAiPrompt(ctx: PeriodSyncContext): string {
  const cls = ctx.className || "প্রথম";
  const subj = ctx.subjectName || "আমার বাংলা বই";
  const ch = ctx.chapterName || DEFAULT_SLIDE2_CHAPTER;
  const per = ctx.periodLabel || "পিরিয়ড ১";
  const lessonTitle = cleanLessonTitle(ctx.periodTitle) || ch;
  const tb = formatTextbookPageLabel(ctx.tb) || ctx.tb || "নির্দিষ্ট পৃষ্ঠা";
  const tg = (ctx.tg || "").trim();

  return `তুমি বাংলাদেশ প্রাথমিক বিদ্যালয়ের (NCTB) অভিজ্ঞ কারিকুলাম বিশেষজ্ঞ। নিচের পাঠের মেটাডাটা অনুযায়ী ১৬:৯ ওয়াইডস্ক্রিন প্রেজেন্টেশনের **বাকি স্লাইডগুলোর JSON কোড** তৈরি করো।

পাঠের সিঙ্ককৃত মেটাডাটা:
- শ্রেণি: ${cls}
- বিষয়: ${subj}
- অধ্যায়/ইউনিট: ${ch}
- পিরিয়ড: ${per}
- আজকের পাঠ শিরোনাম: ${lessonTitle}
- পাঠ্যবই পৃষ্ঠা: ${tb}${tg ? `\n- শিক্ষক সহায়িকা (TG): ${tg}` : ""}

সিস্টেমে আগে থেকেই যা সিঙ্ক করা আছে (এগুলো তৈরি করার দরকার নেই):
✓ স্লাইড ১ ("greeting"): শুভেচ্ছা ও স্বাগতম (ডিফল্ট)
✓ স্লাইড ২ ("teacher_intro"): শিক্ষক ও পাঠ পরিচিতি (শিক্ষক তথ্য + উপরের মেটাডাটা)
✓ স্লাইড ৫ ("declaration"): পাঠ ঘোষণা ("${formatDeclarationLessonTitle(lessonTitle)}")
✓ স্লাইড ১৫ ("thank_you"): ধন্যবাদ ও সমাপ্তি (ডিফল্ট)

তোমাকে যা তৈরি করতে হবে (নিচের stage নাম হুবহু ব্যবহার করে { "slides": [ ... ] } JSON দাও):
৩. "outcomes" — এই পাঠের উপযোগী ৩–৪টি পরিমাপযোগ্য শিখনফল ("outcomes": ["শোনা: ...", "বলা: ...", "পড়া: ...", "লেখা: ..."])
৪. "warmup" — আবেগ সৃষ্টি / বাস্তব পর্যায় ("visuals": ৩টি কার্ড {emoji, label, caption}, "questions": ২–৩টি মৌখিক প্রশ্ন, "videoSearchHint": YouTube সার্চ বাক্য)
৬. "practice_question" — অনুশীলন — মূল প্রশ্ন ("questions": [...], "body": "...")
৭. "practice_task" — অনুশীলন — হাতে-কলমে কাজ (প্রয়োজনে একাধিক স্লাইড দিতে পারো যেমন ৭.১, ৭.২ হিসেবে; "textbookPage": "${tb}", "words" বা "body", "questions")
৮. "practice" — অনুশীলন (প্রয়োজনে একাধিক স্লাইড দিতে পারো যেমন ৮.১, ৮.২ হিসেবে; "readingLines", "traceTarget", "strokeSteps" বা "elements" অ্যানিমেশন/ট্রিগারসহ)
৯. "individual_work" — একক কাজ ("questions", "body", প্রয়োজনে "traceTarget")
১০. "pair_work" — জোড়ায় কাজ ("visuals", "body")
১১. "group_work" — দলীয় কাজ ("groups": ২–৩টি দল {name, emoji, instruction}, প্রয়োজনে "targetChar" ও "gridChars")
১২. "group_presentation" — দলীয় উপস্থাপনা ("groups", "body")
১৩. "evaluation" — মূল্যায়ন ("evaluationPrompt", "evaluationOptions": [{label, correct: true/false}])
১৪. "homework" — বাড়ির কাজ ("homework")

জরুরি নিয়ম:
1. শুধু বৈধ JSON (অবজেক্ট { "slides": [ ... ] } আকারে) উত্তর দাও, অন্য কোনো ব্যাখ্যা নয়।
2. প্রতিটি স্লাইডে অবশ্যই "stage", "title", "subtitle", "body", এবং "speechText" রাখবে।
3. লেখা সংক্ষিপ্ত, শিশু-বান্ধব ও ১৬:৯ নন-স্ক্রলিং ফ্রেমের উপযোগী রাখবে; কোনো elements দিলে bgColor হালকা উজ্জ্বল (#FFFFFF, #FFFBEB, #F0FDF4, #EFF6FF) ও textColor "#0F172A" রাখবে।`;
}
