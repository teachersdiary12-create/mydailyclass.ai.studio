import { buildSafeYouTubeEmbedUrl, extractYouTubeVideoId } from "./youtube";

export type SlideStage16Id =
  | "greeting"
  | "teacher_intro"
  | "lesson_intro"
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
  provider: "youtube";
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
  version: 1 | 2;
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
    stageLabel: "শিক্ষক পরিচিতি",
    emoji: "👩‍🏫",
    defaultTitle: "শিক্ষক পরিচিতি",
  },
  {
    stepNumber: 3,
    stage: "lesson_intro",
    stageLabel: "পাঠ পরিচিতি",
    emoji: "📚",
    defaultTitle: "পাঠ পরিচিতি",
  },
  {
    stepNumber: 4,
    stage: "outcomes",
    stageLabel: "শিখনফল",
    emoji: "🎯",
    defaultTitle: "এই পাঠ শেষে শিক্ষার্থীরা যা শিখবে",
  },
  {
    stepNumber: 5,
    stage: "warmup",
    stageLabel: "আবেগ সৃষ্টি / শিখন পরিবেশ সৃষ্টি / বাস্তব পর্যায়",
    emoji: "🖼️",
    defaultTitle: "আবেগ সৃষ্টি ও বাস্তব অভিজ্ঞতা",
  },
  {
    stepNumber: 6,
    stage: "declaration",
    stageLabel: "পাঠ ঘোষণা",
    emoji: "📢",
    defaultTitle: "আজকের পাঠ ঘোষণা",
  },
  {
    stepNumber: 7,
    stage: "practice_question",
    stageLabel: "অনুশীলন — মূল প্রশ্ন",
    emoji: "❓",
    defaultTitle: "অনুশীলন — মূল প্রশ্ন",
    required: true,
  },
  {
    stepNumber: 8,
    stage: "practice_task",
    stageLabel: "অনুশীলন — কাজ",
    emoji: "🛠️",
    defaultTitle: "অনুশীলন — হাতে-কলমে কাজ",
    required: true,
  },
  {
    stepNumber: 9,
    stage: "practice",
    stageLabel: "অনুশীলন",
    emoji: "📖",
    defaultTitle: "পাঠ উপস্থাপন ও অনুশীলন",
    required: true,
  },
  {
    stepNumber: 10,
    stage: "individual_work",
    stageLabel: "একক কাজ",
    emoji: "🙋",
    defaultTitle: "একক কাজ",
  },
  {
    stepNumber: 11,
    stage: "pair_work",
    stageLabel: "জোড়ায় কাজ",
    emoji: "🤝",
    defaultTitle: "জোড়ায় কাজ",
  },
  {
    stepNumber: 12,
    stage: "group_work",
    stageLabel: "দলীয় কাজ",
    emoji: "👥",
    defaultTitle: "দলীয় কাজ",
  },
  {
    stepNumber: 13,
    stage: "group_presentation",
    stageLabel: "দলীয় উপস্থাপনা",
    emoji: "🎤",
    defaultTitle: "দলীয় উপস্থাপনা",
  },
  {
    stepNumber: 14,
    stage: "evaluation",
    stageLabel: "মূল্যায়ন",
    emoji: "📝",
    defaultTitle: "মূল্যায়ন",
  },
  {
    stepNumber: 15,
    stage: "homework",
    stageLabel: "বাড়ির কাজ",
    emoji: "🏠",
    defaultTitle: "বাড়ির কাজ",
  },
  {
    stepNumber: 16,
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
  presentation_listen: {
    stepNumber: 9,
    stageLabel: "পাঠ উপস্থাপন (শোনা)",
    emoji: "👂",
    defaultTitle: "ছবি দেখি ও শুনি",
  },
  presentation_speak: {
    stepNumber: 9,
    stageLabel: "পাঠ উপস্থাপন (বলা)",
    emoji: "🗣️",
    defaultTitle: "ছবির সাথে মিলিয়ে বলি",
  },
  word_building: {
    stepNumber: 9,
    stageLabel: "নতুন শব্দ গঠন",
    emoji: "🧩",
    defaultTitle: "নতুন শব্দ গঠন করি",
  },
  letter_writing: {
    stepNumber: 9,
    stageLabel: "বর্ণ লেখার নিয়ম",
    emoji: "✍️",
    defaultTitle: "সঠিক প্রবাহে বর্ণ লেখা",
  },
  textbook_open: {
    stepNumber: 8,
    stageLabel: "পাঠ্যবই সংযোগ",
    emoji: "📖",
    defaultTitle: "পাঠ্যবইয়ের পৃষ্ঠা খুলি",
  },
  loud_reading: {
    stepNumber: 9,
    stageLabel: "সরব পাঠ",
    emoji: "🔊",
    defaultTitle: "প্রমিত উচ্চারণে সরব পাঠ",
  },
};

export const COMBINED_INTRO_PRESET = {
  stepNumber: 2,
  stage: "intro" as const,
  stageLabel: "পরিচিতি (শিক্ষক ও পাঠ পরিচিতি)",
  emoji: "🪪",
  defaultTitle: "শিক্ষক ও পাঠ পরিচিতি",
};

export const SLIDE_STAGE_OPTIONS: {
  stepNumber: number;
  stage: SlideStage16Id | CombinedIntroStageId;
  stageLabel: string;
  emoji: string;
  defaultTitle: string;
  required?: boolean;
}[] = [SLIDE_STAGES_16[0]!, COMBINED_INTRO_PRESET, ...SLIDE_STAGES_16.slice(1)];

export const MANDATORY_STAGES: SlideStage16Id[] = [
  "practice_question",
  "practice_task",
  "practice",
];

const STAGE_16_BY_ID = new Map(SLIDE_STAGES_16.map((s) => [s.stage, s]));
const VALID_STAGES = new Set<SlideStageId>([
  COMBINED_INTRO_PRESET.stage,
  ...SLIDE_STAGES_16.map((p) => p.stage),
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
    const rawEmbed = str(v["embedUrl"]);
    let videoId = "";
    let embedUrl = "";

    const fromId = rawId ? buildSafeYouTubeEmbedUrl(rawId) : null;
    if (fromId) {
      videoId = rawId;
      embedUrl = fromId;
    } else if (rawEmbed) {
      const parsed = extractYouTubeVideoId(rawEmbed);
      if (parsed.ok) {
        videoId = parsed.videoId;
        embedUrl = parsed.embedUrl;
      }
    }

    if (videoId && embedUrl) {
      const ratio = str(v["aspectRatio"]);
      const vPos = str(v["position"]);
      video = {
        provider: "youtube",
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
    const stageIcon = str(s["stageIcon"]) || undefined;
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
      emoji: str(s["emoji"]) || matchedPreset.emoji,
      ...(stageIcon && !/^(javascript|vbscript):/i.test(stageIcon) ? { stageIcon } : {}),
      imageUrl: str(s["imageUrl"]) || undefined,
      ...(background ? { background } : {}),
      ...(media ? { media } : {}),
      teacherName: str(s["teacherName"]) || undefined,
      teacherTitle: str(s["teacherTitle"]) || undefined,
      schoolName: str(s["schoolName"]) || undefined,
      teacherBio: str(s["teacherBio"]) || undefined,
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

  const version = Number(obj["version"]) === 2 ? 2 : 1;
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

export type StageCoverageReport = {
  presentStages: SlideStage16Id[];
  missingStages: { stage: SlideStage16Id; stageLabel: string; required: boolean }[];
  missingMandatory: { stage: SlideStage16Id; stageLabel: string }[];
  orderWarnings: string[];
  isPublishReady: boolean;
};

export function validateDeckStages(deck: LessonSlideDeck): StageCoverageReport {
  const mapStageTo16 = (s: SlideItem): SlideStage16Id[] => {
    if (s.stage === "intro") return ["teacher_intro", "lesson_intro"];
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

export function sortSlidesByStageOrder(slides: SlideItem[]): SlideItem[] {
  const sorted = [...slides].sort((a, b) => {
    const sa = getStagePreset(a.stage).stepNumber;
    const sb = getStagePreset(b.stage).stepNumber;
    if (sa !== sb) return sa - sb;
    return a.slideNumber - b.slideNumber;
  });
  return renumberSlides(sorted);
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
    teacherName:
      existingIntro?.teacherName ?? teacher?.teacherName ?? deck.lessonMetadata?.teacherName,
    teacherTitle:
      existingIntro?.teacherTitle ?? teacher?.teacherTitle ?? deck.lessonMetadata?.teacherTitle,
    schoolName: existingIntro?.schoolName ?? teacher?.schoolName ?? deck.lessonMetadata?.schoolName,
    teacherBio: existingIntro?.teacherBio ?? teacher?.teacherBio ?? teacher?.body,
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

  const migratedSlides: SlideItem[] = inputDeck.slides.map((sl) => {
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
    existingStages.add("lesson_intro");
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
        ? existingStages.has("intro") ||
          existingStages.has("teacher_intro") ||
          existingStages.has("lesson_intro")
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

export function createSampleDeck(ctx?: {
  className?: string | undefined;
  subjectName?: string | undefined;
  chapterName?: string | undefined;
  periodLabel?: string | undefined;
  periodTitle?: string | undefined;
  teacherName?: string | undefined;
  teacherTitle?: string | undefined;
  schoolName?: string | undefined;
  tb?: string | undefined;
}): LessonSlideDeck {
  const cls = ctx?.className || "প্রথম";
  const subj = ctx?.subjectName || "আমার বাংলা বই";
  const ch = ctx?.chapterName || "পাঠ ১৯: বর্ণ শিখি: ক খ গ ঘ ঙ";
  const pLabel = ctx?.periodLabel || "পিরিয়ড ১";
  const pTitle = ctx?.periodTitle || "বর্ণ 'ক' চেনা, উচ্চারণ, পড়া ও লেখা";
  const teacherName = ctx?.teacherName || "শ্রেণি শিক্ষক";
  const teacherTitle = ctx?.teacherTitle || "সহকারী শিক্ষক";
  const schoolName = ctx?.schoolName || "সরকারি প্রাথমিক বিদ্যালয়";
  const tbPage = ctx?.tb || "২৬ পৃষ্ঠা";
  const cleanDeclarationTitle = (ctx?.periodTitle || "ছোটো - বড় তুলনা।")
    .replace(/^আজকের\s*পাঠ\s*(?::|ঃ|-)?\s*/i, "")
    .replace(/^পাঠ\s*শিরোনাম\s*(?::|ঃ|-)*\s*/i, "")
    .trim();
  const formattedDeclarationTitle =
    cleanDeclarationTitle.endsWith("।") ||
    cleanDeclarationTitle.endsWith("!") ||
    cleanDeclarationTitle.endsWith("?")
      ? cleanDeclarationTitle
      : `${cleanDeclarationTitle}।`;

  const slides: SlideItem[] = [
    {
      slideNumber: 1,
      stepNumber: 1,
      stage: "greeting",
      stageLabel: "শুভেচ্ছা ও স্বাগতম",
      emoji: "🌺",
      title: "সবাইকে শুভেচ্ছা ও স্বাগতম!",
      subtitle: "শুভ সকাল প্রিয় শিক্ষার্থীরা",
      body: "আজকের আনন্দময় পাঠে তোমাদের সবাইকে স্বাগতম। চলো আমরা হাসিমুখে নতুন কিছু শিখি!",
      speechText: "শুভ সকাল প্রিয় শিক্ষার্থীরা! আজকের আনন্দময় পাঠে তোমাদের সবাইকে স্বাগতম।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 2,
      stepNumber: 2,
      stage: "intro",
      stageLabel: "পরিচিতি (শিক্ষক ও পাঠ পরিচিতি)",
      emoji: "🪪",
      title: "পরিচিতি",
      subtitle: pTitle,
      teacherName,
      teacherTitle,
      schoolName,
      teacherBio: "আমি তোমাদের সাথে আজকের ক্লাসটি পরিচালনা করব। সবাই মনোযোগ দিয়ে শুনবে ও বলবে।",
      className: cls,
      subjectName: subj,
      chapterName: ch,
      periodLabel: pLabel,
      textbookPage: tbPage,
      lessonSummary: `আজকের পিরিয়ডে আমরা ${ch}-এর মূল অংশ সুন্দরভাবে শিখব।`,
      speechText: `আমি ${teacherName}, ${teacherTitle}, ${schoolName}। আজ আমরা ${cls} শ্রেণির ${subj} বিষয়ের ${ch} (${pLabel}) শিখব।`,
      media: { images: [], video: null },
    },
    {
      slideNumber: 4,
      stepNumber: 4,
      stage: "outcomes",
      stageLabel: "শিখনফল",
      emoji: "🎯",
      title: "এই পাঠ শেষে শিক্ষার্থীরা যা শিখবে",
      subtitle: "পরিমাপযোগ্য শিখনফল (শোনা, বলা, পড়া ও লেখা)",
      outcomes: [
        "শোনা: বাক্য ও শব্দে ব্যবহৃত মূল ধ্বনি মনোযোগ দিয়ে শুনে শনাক্ত করতে পারবে।",
        "বলা: ছবি দেখে প্রমিত উচ্চারণে বর্ণ ও নতুন শব্দ স্পষ্টভাবে বলতে পারবে।",
        "পড়া: পাঠ্যবইয়ের বর্ণ ও শব্দ চিনে শুদ্ধভাবে পড়তে পারবে।",
        "লেখা: সঠিক প্রবাহে মাত্রাসহ বর্ণটি সুন্দরভাবে লিখতে পারবে।",
      ],
      speechText: "এই পাঠ শেষে শিক্ষার্থীরা শোনা, বলা, পড়া ও লেখার চারটি দক্ষতা অর্জন করবে।",
      media: { images: [], video: null },
    },
    {
      slideNumber: 5,
      stepNumber: 5,
      stage: "warmup",
      stageLabel: "আবেগ সৃষ্টি / শিখন পরিবেশ সৃষ্টি / বাস্তব পর্যায়",
      emoji: "🖼️",
      title: "ছবি দেখি ও বাস্তব অভিজ্ঞতা থেকে বলি",
      subtitle: "বলো তো ছবিগুলোতে কী কী দেখা যাচ্ছে?",
      visuals: [
        { emoji: "🚰", label: "কল", caption: "কল থেকে পানি পড়ে" },
        { emoji: "🍿", label: "খই", caption: "বাটিতে মুড়মুড়ে খই" },
      ],
      questions: [
        "তোমাদের বাড়িতে কি কল আছে? কল দিয়ে কী কাজ করা হয়?",
        "‘কল’ বলতে গেলে প্রথমে কোন ধ্বনি শোনা যায়?",
      ],
      speechText: "ছবিগুলো দেখো—কল এবং খই। বলো তো ‘কল’ বলতে গেলে প্রথমে কোন ধ্বনি শোনা যায়?",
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

export const SLIDE_AI_PROMPT = `তুমি প্রাথমিক বিদ্যালয়ের শ্রেণিকক্ষের জন্য ১৬:৯ ওয়াইডস্ক্রিন প্রেজেন্টেশনের উপযোগী নির্ধারিত ১৬টি ধাপের (Stages) একটি পাঠ উপস্থাপন JSON (version: 2) তৈরি করবে। শুধু বৈধ JSON দাও, অন্য কোনো লেখা নয়।

১৬টি নির্ধারিত Stage ক্রম এবং রিপোজিটরি আইকন ও ব্যাকগ্রাউন্ড নিয়ম:
১. stage: "greeting" — শুভেচ্ছা ও স্বাগতম (কেন্দ্রে স্বাগতম ছবি ও বার্তা প্রদর্শিত হবে)
   - stageIcon: "/allicon/people_icons/children_group.webp"
২–৩ (একত্রে এক স্লাইডে). stage: "intro" — পরিচিতি (বাম পাশে শিক্ষক পরিচিতি: teacherName, teacherTitle, schoolName, teacherBio এবং ডান পাশে পাঠ পরিচিতি: className, subjectName, chapterName, periodLabel, textbookPage, lessonSummary)
   - অথবা আলাদা চাইলে "teacher_intro" ও "lesson_intro" ব্যবহার করা যাবে
   - stageIcon: "/allicon/people_icons/teacher.webp"
৪. stage: "outcomes" — শিখনফল (outcomes: ["শোনা: ...", "বলা: ...", "পড়া: ...", "লেখা: ..."])
   - stageIcon: "/allicon/slidetitle_icons/icon-learning_outcome.webp"
৫. stage: "warmup" — আবেগ সৃষ্টি / শিখন পরিবেশ সৃষ্টি / বাস্তব পর্যায় (visuals, questions)
   - stageIcon: "/allicon/people_icons/thinking_child.webp"
৬. stage: "declaration" — আজকের পাঠ ঘোষণা (উপরে আলাদা টেক্সট বক্সে "পাঠ শিরোনামঃ-", তার নিচে body-তে মূল পাঠ শিরোনাম বড় রঙিন বক্সে, তার নিচে subtitle-এ "চলো সবাই মিলে আনন্দের সাথে আজকের পাঠটি শিখি!")
   - stageIcon: "/allicon/slidetitle_icons/icon_lesson_decleration.webp"
৭. stage: "practice_question" — অনুশীলন — মূল প্রশ্ন (questions) [বাধ্যতামূলক]
   - stageIcon: "/allicon/mathbook_icon/04_question_map.png"
৮. stage: "practice_task" — অনুশীলন — কাজ (textbookPage, words/tasks, body) [বাধ্যতামূলক]
   - stageIcon: "/allicon/people_icons/task_checklist.webp"
৯. stage: "practice" — অনুশীলন (readingLines, traceTarget, strokeSteps) [বাধ্যতামূলক]
   - stageIcon: "/allicon/slidetitle_icons/icon_excersize.webp"
১০. stage: "individual_work" — একক কাজ (questions, traceTarget, body)
   - stageIcon: "/allicon/slidetitle_icons/icon_indiv_work.webp"
১১. stage: "pair_work" — জোড়ায় কাজ (visuals, body)
   - stageIcon: "/allicon/slidetitle_icons/icon_pair_work.webp"
১২. stage: "group_work" — দলীয় কাজ (groups, targetChar, gridChars)
   - stageIcon: "/allicon/slidetitle_icons/icon_group_work.webp"
১৩. stage: "group_presentation" — দলীয় উপস্থাপনা (groups, body)
   - stageIcon: "/allicon/slidetitle_icons/icon_present_groupwork.webp"
১৪. stage: "evaluation" — মূল্যায়ন (evaluationPrompt, evaluationOptions: [{label, correct}], traceTarget)
   - stageIcon: "/allicon/slidetitle_icons/icon_assisment.webp"
১৫. stage: "homework" — বাড়ির কাজ (homework)
   - stageIcon: "/allicon/slidetitle_icons/icon_homw_work.webp"
১৬. stage: "thank_you" — ধন্যবাদ ও সমাপ্তি (কেন্দ্রে ধন্যবাদ ছবি ও সমাপনী বার্তা প্রদর্শিত হবে)
   - stageIcon: "/allicon/people_icons/graduate.webp"

সকল স্লাইডের ডিফল্ট ব্যাকগ্রাউন্ড:
"background": { "mode": "auto", "src": "/allicon/slide_background.png", "fit": "cover", "overlayOpacity": 0 }

পাঠের বিষয়বস্তু অনুযায়ী প্রাসঙ্গিক ছবি/ভিজ্যুয়ালে (visuals[].imageUrl বা media.images[].src) নিচের রিপোজিটরি ফোল্ডারের আইকনগুলো ব্যবহার করবে (যখন পাঠের সাথে মিলে):
- প্রাণী: "/allicon/animal_icons/" (01_giraffe.webp, 02_elephant.webp, 05_deer.webp, 06_monkey.webp, 07_lion.webp, 11_horse.webp, 14_dog.webp, 15_cat.webp, 16_rabbit.webp)
- পোষা প্রাণী ও প্রকৃতি: "/allicon/pet_icons/" (01_dog.webp, 02_cat.webp, 03_bird.webp, 04_fish.webp, 05_rabbit.webp, 07_turtle.webp, 08_frog.webp, 10_owl.webp, 13_butterfly.webp)
- মানুষ ও পেশা: "/allicon/people_icons/" (teacher.webp, student.webp, children_group.webp, thinking_child.webp, family.webp, doctor.webp, gardener.webp, scientist.webp, librarian.webp, handshake.webp)
- ক্রম ও ধাপ / চার্ট: "/allicon/sequence_icons/" ও "/allicon/infographic_shapes/" (circular_process.webp, step_pyramid.webp, puzzle_blocks.webp, progress_bars.webp, pie_chart.webp)

প্রতিটি স্লাইডে slideNumber, stepNumber, stage, stageLabel, title, stageIcon, background, speechText এবং ঐচ্ছিক media: { images: [], video: null } থাকবে। প্রতিটি পাঠের জন্য যেকোনো ধাপে প্রয়োজন হলে একাধিক স্লাইডও দেওয়া যাবে।`;
