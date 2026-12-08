import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Video,
  Volume2,
  X,
} from "lucide-react";
import { Speak } from "@/components/play/ui";
import { IconImage } from "@/components/IconImage";
import { SlideAnimatedStage } from "@/components/slides/SlideAnimatedStage";
import { SlideCanvas } from "@/components/slides/SlideCanvas";
import { SlideImageGallery, SlideVideoEmbed } from "@/components/slides/SlideMediaRenderer";
import { toBn } from "@/lib/assessment-data";
import {
  computeSlideDisplayLabels,
  DEFAULT_DECLARATION_TEXTBOX_STYLE,
  DEFAULT_SLIDE2_CHAPTER,
  DEFAULT_SLIDE2_SUBTITLE,
  DEFAULT_TEACHER_BADGE,
  DEFAULT_TEACHER_DISTRICT,
  DEFAULT_TEACHER_NAME,
  DEFAULT_TEACHER_PHOTO,
  DEFAULT_TEACHER_SCHOOL_SHORT,
  DEFAULT_TEACHER_TITLE,
  DEFAULT_TEACHER_WHATSAPP,
  getDefaultStageBackground,
  getDefaultStageIcon,
  getStagePreset,
  parseDeclarationDisplay,
  SLIDE_STAGES_16,
  type LessonSlideDeck,
  type SlideBackground,
  type SlideCanvasElement,
  type SlideItem,
  type SlideMediaImage,
  type SlideMediaVideo,
  type SlideTextBoxStyle,
  type SlideTransitionType,
} from "@/lib/slide-schema";
import { speak } from "@/lib/speech";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { getIconImagePath } from "@/utils/iconHelpers";

export type SlideServerContext = {
  className?: string | undefined;
  subjectName?: string | undefined;
  chapterName?: string | undefined;
  periodLabel?: string | undefined;
  periodTitle?: string | undefined;
  textbookPage?: string | undefined;
};

function resolveSlideBackground(
  slide: SlideItem,
  deck: LessonSlideDeck,
): SlideBackground | undefined {
  if (slide.background?.mode === "image" && slide.background.src) {
    return slide.background;
  }
  if (deck.defaultBackground?.mode === "image" && deck.defaultBackground.src) {
    return deck.defaultBackground;
  }
  const subj = deck.subjectName || deck.lessonMetadata?.subjectName;
  return getDefaultStageBackground(slide.stage, subj);
}

function TracingBoard({ target }: { target: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [penColor, setPenColor] = useState("#15803d");
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  }, [target]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(e);
    drawingRef.current = true;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    setHasInk(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const onPointerUp = () => {
    drawingRef.current = false;
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  };

  return (
    <div className="space-y-1.5">
      <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border-2 border-dashed border-slate-400 bg-white/96 shadow-sm">
        <div
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center font-display text-[96px] font-bold text-slate-300"
          aria-hidden
        >
          {target}
        </div>
        <canvas
          ref={canvasRef}
          width={360}
          height={170}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="relative z-10 h-[140px] w-full touch-none cursor-crosshair"
        />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {[
          ["#15803d", "সবুজ"],
          ["#1d4ed8", "নীল"],
          ["#b91c1c", "লাল"],
        ].map(([col, label]) => (
          <button
            key={col}
            type="button"
            onClick={() => setPenColor(col!)}
            className={`flex items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-[clamp(0.75rem,0.95vw,0.88rem)] font-bold ${
              penColor === col
                ? "border-slate-900 bg-[#FFFBEB] text-[#0F172A]"
                : "border-slate-300 bg-white/96 text-[#0F172A]"
            }`}
          >
            <span className="h-3 w-3 rounded-full" style={{ background: col }} />
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={clear}
          disabled={!hasInk}
          className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-300 bg-white/96 px-3 py-1 text-[clamp(0.75rem,0.95vw,0.88rem)] font-bold text-[#0F172A] disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" /> মুছুন
        </button>
      </div>
    </div>
  );
}

function GroupLetterFinder({ targetChar, gridChars }: { targetChar: string; gridChars: string[] }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);

  useEffect(() => {
    setPicked([]);
    setWrongIdx(null);
  }, [targetChar, gridChars]);

  const totalTargets = gridChars.filter((c) => c === targetChar).length;
  const foundCount = picked.length;

  const tap = (idx: number, ch: string) => {
    if (picked.includes(idx)) return;
    if (ch === targetChar) {
      setPicked((prev) => [...prev, idx]);
      setWrongIdx(null);
      speak(ch);
    } else {
      setWrongIdx(idx);
      setTimeout(() => setWrongIdx(null), 500);
    }
  };

  return (
    <div className="space-y-2 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-[#0F172A] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[clamp(0.88rem,1.2vw,1.08rem)] font-bold">
        <span>
          খুঁজে বের করো:{" "}
          <span className="rounded-lg border border-slate-300 bg-[#FFFBEB] px-2.5 py-0.5 text-[clamp(1rem,1.4vw,1.25rem)] font-bold text-[#0F172A]">
            {targetChar}
          </span>
        </span>
        <span className="text-[#15803D] tabular-nums">
          পাওয়া গেছে: {toBn(foundCount)} / {toBn(totalTargets)} টি
          {totalTargets > 0 && foundCount === totalTargets ? " 🎉 দারুণ!" : ""}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {gridChars.map((ch, idx) => {
          const isFound = picked.includes(idx);
          const isWrong = wrongIdx === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => tap(idx, ch)}
              className={`flex h-11 items-center justify-center rounded-xl border-2 font-display text-[clamp(1.25rem,1.9vw,1.65rem)] font-bold shadow-sm transition ${
                isFound
                  ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                  : isWrong
                    ? "border-[#DC2626] bg-[#FEE2E2] text-[#0F172A]"
                    : "border-slate-300 bg-[#FFFBEB] text-[#0F172A] hover:border-slate-500 hover:bg-white"
              }`}
            >
              {ch}
            </button>
          );
        })}
      </div>
      {foundCount > 0 && (
        <div className="text-right">
          <button
            type="button"
            onClick={() => setPicked([])}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-1 text-xs font-bold text-[#0F172A]"
          >
            <RotateCcw className="h-3 w-3" /> আবার খেলো
          </button>
        </div>
      )}
    </div>
  );
}

function isDarkHexColor(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.55;
}

function StyledTextBox({ text, box }: { text: string; box: SlideTextBoxStyle }) {
  const isDarkBg = isDarkHexColor(box.backgroundColor);
  const bg = !box.backgroundColor || isDarkBg ? "#FFFBEB" : box.backgroundColor;
  const fg =
    isDarkBg || !box.textColor || box.textColor.toLowerCase() === "#ffffff"
      ? "#0F172A"
      : box.textColor;
  const border = box.borderColor || "#CBD5E1";
  const fontSize = box.fontSize ?? 30;
  const widthPercent = box.widthPercent ?? 100;
  const paddingPx = Math.min(28, box.paddingPx ?? 22);
  const textAlign = box.textAlign ?? "center";
  const fontWeight = box.fontWeight === "normal" ? 500 : box.fontWeight === "bold" ? 700 : 800;

  return (
    <div className="flex w-full justify-center">
      <button
        type="button"
        onClick={() => speak(text)}
        title="শুনতে চাপ দিন"
        className="rounded-3xl border-2 shadow-sm transition hover:scale-[1.01]"
        style={{
          backgroundColor: bg,
          color: fg,
          borderColor: border,
          fontSize: `clamp(1.35rem, 2.4vw, ${Math.max(fontSize, 32)}px)`,
          lineHeight: 1.35,
          width: `${widthPercent}%`,
          padding: `${paddingPx}px`,
          textAlign,
          fontWeight,
        }}
      >
        {text}
      </button>
    </div>
  );
}

function TeacherLessonIntroSlide({
  slide,
  deck,
  serverContext,
  onPlayAudio,
  audioPlaying,
}: {
  slide: SlideItem;
  deck: LessonSlideDeck;
  serverContext?: SlideServerContext | undefined;
  onPlayAudio: (audioUrl?: string, speechText?: string) => void;
  audioPlaying: boolean;
}) {
  const meta = deck.lessonMetadata;
  const rawPhoto = slide.teacherPhotoUrl?.trim();
  const resolvedPhoto =
    !rawPhoto || rawPhoto === "/allicon/people_icons/teacher.webp"
      ? DEFAULT_TEACHER_PHOTO
      : rawPhoto;
  const fallbackPortrait = getIconImagePath("/allicon/people_icons/teacher.webp");

  const rawTeacherName = (slide.teacherName || meta?.teacherName || "").trim();
  const teacherName =
    !rawTeacherName || /md\.?\s*mostafa\s*kamal/i.test(rawTeacherName)
      ? DEFAULT_TEACHER_NAME
      : rawTeacherName;
  const teacherTitle = slide.teacherTitle || meta?.teacherTitle || DEFAULT_TEACHER_TITLE;
  const rawSchool = (slide.schoolName || meta?.schoolName || "").trim();
  const schoolDisplay =
    !rawSchool || rawSchool === "শিকড়ী সরকারি প্রাথমিক বিদ্যালয়, সাতক্ষীরা"
      ? DEFAULT_TEACHER_SCHOOL_SHORT
      : rawSchool;
  const badgeText = slide.teacherBadge || DEFAULT_TEACHER_BADGE;
  const badgeParts = badgeText.includes("অ্যাম্বাসেডর")
    ? {
        prefix: badgeText.replace("অ্যাম্বাসেডর", "").trim() || "আই সি টি",
        highlight: "অ্যাম্বাসেডর",
      }
    : { prefix: badgeText, highlight: "" };
  const districtDisplay = slide.teacherDistrict || DEFAULT_TEACHER_DISTRICT;
  const phoneDisplay = slide.teacherPhone || DEFAULT_TEACHER_WHATSAPP;

  const dynClass =
    serverContext?.className || slide.className || deck.className || meta?.className || "প্রথম";
  const dynSubject =
    serverContext?.subjectName ||
    slide.subjectName ||
    deck.subjectName ||
    meta?.subjectName ||
    "আমার বাংলা বই";
  const dynChapter =
    serverContext?.chapterName ||
    slide.chapterName ||
    deck.chapterName ||
    meta?.chapterName ||
    DEFAULT_SLIDE2_CHAPTER;
  const dynPeriodLabel =
    serverContext?.periodLabel ||
    slide.periodLabel ||
    deck.periodLabel ||
    meta?.periodLabel ||
    "পিরিয়ড ১";
  const dynTextbookPage = serverContext?.textbookPage || slide.textbookPage;
  const dynLessonTitle =
    serverContext?.periodTitle ||
    slide.lessonSummary ||
    deck.periodTitle ||
    meta?.periodTitle ||
    slide.subtitle ||
    DEFAULT_SLIDE2_SUBTITLE;

  const speechText =
    slide.speechText ||
    `শিক্ষক পরিচিতি: ${teacherName}, ${teacherTitle}, ${schoolDisplay}, ${districtDisplay}। পাঠ পরিচিতি: ${dynClass} শ্রেণি, বিষয় ${dynSubject}, ${dynChapter}, আজকের পাঠ: ${dynLessonTitle}।`;

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#0284C7] bg-white px-3.5 py-2.5 text-[#001B5E] shadow-sm sm:px-5 sm:py-3">
      {/* Top-Left & Bottom-Right Curved Cyan-to-Royal-Blue Gradient Waves */}
      <svg
        viewBox="0 0 320 220"
        className="pointer-events-none absolute top-0 left-0 z-0 h-28 w-40 select-none sm:h-36 sm:w-52"
        aria-hidden
      >
        <defs>
          <linearGradient id="tlWaveA" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#002D9C" />
            <stop offset="55%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="tlWaveB" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0369A1" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path d="M0,0 L280,0 C200,25 140,70 95,120 C55,165 25,195 0,210 Z" fill="url(#tlWaveA)" />
        <path d="M0,0 L215,0 C150,30 105,65 70,105 C40,140 15,165 0,180 Z" fill="url(#tlWaveB)" />
      </svg>

      <svg
        viewBox="0 0 320 220"
        className="pointer-events-none absolute right-0 bottom-0 z-0 h-28 w-40 select-none sm:h-36 sm:w-52"
        aria-hidden
      >
        <defs>
          <linearGradient id="brWaveA" x1="100%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#002D9C" />
            <stop offset="55%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="brWaveB" x1="100%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#0369A1" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path
          d="M320,220 L40,220 C120,195 180,150 225,100 C265,55 295,25 320,10 Z"
          fill="url(#brWaveA)"
        />
        <path
          d="M320,220 L105,220 C170,190 215,155 250,115 C280,80 305,55 320,40 Z"
          fill="url(#brWaveB)"
        />
      </svg>

      {/* Top Centered Pill Header ("পরিচিতি") with Extending Blue Accent Lines */}
      <div className="relative z-10 flex flex-none items-center gap-2.5 sm:gap-4">
        <div className="h-[3px] flex-1 rounded-full bg-gradient-to-r from-[#BAE6FD] via-[#0284C7] to-[#002D9C]" />
        <div className="rounded-full border-2 border-[#003399] bg-gradient-to-b from-[#E0F2FE] via-[#7DD3FC] to-[#38BDF8] px-6 py-0.5 shadow-sm sm:px-9">
          <h2 className="font-display text-[clamp(1.02rem,1.7vw,1.45rem)] leading-tight font-extrabold text-[#001B5E]">
            পরিচিতি
          </h2>
        </div>
        <div className="h-[3px] flex-1 rounded-full bg-gradient-to-l from-[#BAE6FD] via-[#0284C7] to-[#002D9C]" />
        <div className="shrink-0">
          {slide.audioUrl ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlayAudio(slide.audioUrl, speechText);
              }}
              className="inline-flex items-center gap-1 rounded-full border-2 border-[#0284C7] bg-[#E0F2FE] px-2.5 py-1 text-[11px] font-bold text-[#001B5E] shadow-xs"
            >
              <Volume2 className="h-3.5 w-3.5" />
              {audioPlaying ? "বন্ধ" : "শুনুন"}
            </button>
          ) : (
            <Speak text={speechText} size="sm" />
          )}
        </div>
      </div>

      {/* Two-Column Content Divided Vertically by Solid Bold Blue Line */}
      <div className="relative z-10 grid min-h-0 flex-1 grid-cols-1 items-center gap-2 py-1 md:grid-cols-[1fr_auto_1fr] md:gap-4">
        {/* Left Column: Teacher Introduction (Static Defaults unless Overridden) */}
        <motion.div
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35 }}
          className="flex min-h-0 flex-col items-center justify-center gap-1.5 text-center"
        >
          <div className="rounded-full border-2 border-[#003399] bg-gradient-to-b from-[#E0F2FE] via-[#7DD3FC] to-[#38BDF8] px-5 py-0.5 shadow-xs">
            <span className="font-display text-[clamp(0.84rem,1.25vw,1.1rem)] font-extrabold text-[#001B5E]">
              শিক্ষক পরিচিতি
            </span>
          </div>

          <div className="h-24 w-20 overflow-hidden rounded-xl border-[3px] border-[#0284C7] bg-white shadow-md sm:h-28 sm:w-24 lg:h-32 lg:w-28">
            <img
              src={getIconImagePath(resolvedPhoto)}
              alt={teacherName}
              onError={(e) => {
                const target = e.currentTarget;
                if (target.src !== fallbackPortrait && !target.dataset["fallbackUsed"]) {
                  target.dataset["fallbackUsed"] = "1";
                  target.src = fallbackPortrait;
                }
              }}
              className="h-full w-full object-cover object-top"
            />
          </div>

          <div className="rounded-full border border-[#1E40AF] bg-[#002D9C] px-4 py-0.5 shadow-sm sm:px-6">
            <p className="font-display text-[clamp(0.85rem,1.28vw,1.14rem)] font-extrabold text-[#FFE600]">
              {teacherName}
            </p>
          </div>

          <div className="space-y-0.5 leading-tight text-[#002060]">
            <p className="text-[clamp(0.76rem,1.06vw,0.94rem)] font-extrabold">{teacherTitle}</p>
            <p className="text-[clamp(0.76rem,1.06vw,0.94rem)] font-extrabold">{schoolDisplay}</p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#FACC15] bg-[#002060] px-3 py-0.5 shadow-sm">
            <svg viewBox="0 0 28 28" className="h-5 w-5 shrink-0" aria-hidden>
              <circle cx="14" cy="14" r="12.5" fill="#0284C7" stroke="#FFE600" strokeWidth="2" />
              <text
                x="14"
                y="17.5"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="800"
                fontFamily="sans-serif"
              >
                ICT
              </text>
            </svg>
            <span className="text-[clamp(0.72rem,0.96vw,0.88rem)] font-extrabold tracking-tight text-white">
              {badgeParts.prefix}{" "}
              {badgeParts.highlight && (
                <span className="text-[#FFE600]">{badgeParts.highlight}</span>
              )}
            </span>
          </div>

          <p className="text-[clamp(0.74rem,1vw,0.9rem)] font-extrabold text-[#002060]">
            {districtDisplay}
          </p>

          <p className="inline-flex items-center gap-1.5 text-[clamp(0.74rem,1vw,0.9rem)] font-extrabold text-[#002060]">
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden>
              <circle cx="12" cy="12" r="11" fill="#25D366" />
              <path
                d="M16.5 14.3c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1-.1.2-.6.8-.7.9-.1.1-.3.2-.5.1-.3-.1-1.1-.4-2.1-1.3-.8-.7-1.3-1.6-1.5-1.8-.1-.2 0-.4.1-.5.1-.1.2-.3.4-.4.1-.1.2-.2.3-.4.1-.1 0-.3 0-.4-.1-.1-.5-1.3-.7-1.8-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9 0 1.1.8 2.2.9 2.4.1.2 1.6 2.5 3.9 3.5.6.2 1 .4 1.3.5.6.2 1.1.2 1.5.1.5-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.3-.2-.5-.3z"
                fill="#FFFFFF"
              />
            </svg>
            <span>WhatsApp: {phoneDisplay}</span>
          </p>
        </motion.div>

        {/* Vertical Solid Bold Blue Divider */}
        <div
          className="hidden h-[88%] w-[3px] self-center rounded-full bg-gradient-to-b from-[#38BDF8] via-[#003399] to-[#38BDF8] md:block"
          aria-hidden
        />

        {/* Right Column: Lesson Introduction (Dynamic Server Data) */}
        <motion.div
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          className="flex min-h-0 flex-col items-center justify-center gap-2 text-center"
        >
          <div className="rounded-full border-2 border-[#003399] bg-gradient-to-b from-[#E0F2FE] via-[#7DD3FC] to-[#38BDF8] px-5 py-0.5 shadow-xs">
            <span className="font-display text-[clamp(0.84rem,1.25vw,1.1rem)] font-extrabold text-[#001B5E]">
              পাঠ পরিচিতি
            </span>
          </div>

          {/* Open Book Emblem Flanked by Horizontal Tapered Accent Lines */}
          <div className="flex w-full max-w-[260px] items-center justify-center gap-2">
            <div className="h-[2px] flex-1 bg-gradient-to-r from-transparent to-[#003399]" />
            <svg viewBox="0 0 64 40" className="h-8 w-12 shrink-0 sm:h-9 sm:w-14" aria-hidden>
              <path
                d="M4,8 Q18,3 32,9 Q46,3 60,8 L60,33 Q46,28 32,34 Q18,28 4,33 Z"
                fill="#0284C7"
                stroke="#002060"
                strokeWidth="2"
              />
              <path
                d="M7,10 Q19,6 31,11 L31,31 Q19,26 7,30 Z"
                fill="#FFFFFF"
                stroke="#BAE6FD"
                strokeWidth="1"
              />
              <path
                d="M57,10 Q45,6 33,11 L33,31 Q45,26 57,30 Z"
                fill="#FFFFFF"
                stroke="#BAE6FD"
                strokeWidth="1"
              />
              <line x1="12" y1="16" x2="26" y2="17" stroke="#94A3B8" strokeWidth="1.5" />
              <line x1="12" y1="21" x2="26" y2="22" stroke="#94A3B8" strokeWidth="1.5" />
              <line x1="38" y1="17" x2="52" y2="16" stroke="#94A3B8" strokeWidth="1.5" />
              <line x1="38" y1="22" x2="52" y2="21" stroke="#94A3B8" strokeWidth="1.5" />
              <path d="M40,9 L45,9 L45,25 L42.5,22 L40,25 Z" fill="#DC2626" />
            </svg>
            <div className="h-[2px] flex-1 bg-gradient-to-l from-transparent to-[#003399]" />
          </div>

          {/* Dynamic Lesson Cards from Server / Period */}
          <div className="grid w-full grid-cols-2 gap-1.5 text-left">
            <div className="rounded-xl border-2 border-[#7DD3FC] bg-[#F0F9FF] px-2.5 py-1.5 shadow-xs">
              <p className="text-[10px] font-bold text-[#0369A1]">শ্রেণি</p>
              <p className="truncate font-display text-[clamp(0.84rem,1.15vw,1.02rem)] font-extrabold text-[#001B5E]">
                {dynClass.includes("শ্রেণি") ? dynClass : `${dynClass} শ্রেণি`}
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#7DD3FC] bg-[#F0F9FF] px-2.5 py-1.5 shadow-xs">
              <p className="text-[10px] font-bold text-[#0369A1]">বিষয়</p>
              <p className="truncate font-display text-[clamp(0.84rem,1.15vw,1.02rem)] font-extrabold text-[#001B5E]">
                {dynSubject}
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#7DD3FC] bg-[#F0F9FF] px-2.5 py-1.5 shadow-xs">
              <p className="text-[10px] font-bold text-[#0369A1]">পিরিয়ড</p>
              <p className="truncate font-display text-[clamp(0.84rem,1.15vw,1.02rem)] font-extrabold text-[#001B5E]">
                {dynPeriodLabel}
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#7DD3FC] bg-[#F0F9FF] px-2.5 py-1.5 shadow-xs">
              <p className="text-[10px] font-bold text-[#0369A1]">
                {dynTextbookPage ? "পাঠ্যবই পৃষ্ঠা" : "অধ্যায় / ইউনিট"}
              </p>
              <p className="truncate font-display text-[clamp(0.84rem,1.15vw,1.02rem)] font-extrabold text-[#001B5E]">
                {dynTextbookPage ? `📖 ${dynTextbookPage}` : dynChapter}
              </p>
            </div>
          </div>

          <div className="w-full rounded-xl border-2 border-[#0284C7] bg-gradient-to-r from-[#EFF6FF] to-[#E0F2FE] px-3 py-2 text-left shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-[11px] font-extrabold text-[#003399]">আজকের পাঠ শিরোনাম</span>
              {dynTextbookPage && dynChapter && (
                <span className="truncate rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#0369A1]">
                  {dynChapter}
                </span>
              )}
            </div>
            <p className="mt-0.5 line-clamp-2 font-display text-[clamp(0.88rem,1.25vw,1.12rem)] leading-snug font-extrabold text-[#001B5E]">
              {dynLessonTitle}
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function WarmupStagePanel({
  slide,
  deck,
  serverContext,
  onPatchSlide,
}: {
  slide: SlideItem;
  deck: LessonSlideDeck;
  serverContext?: SlideServerContext | undefined;
  onPatchSlide: (patch: Partial<SlideItem>) => void;
}) {
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [videoInput, setVideoInput] = useState("");
  const [videoErr, setVideoErr] = useState<string | null>(null);
  const [activeCard, setActiveCard] = useState<number | null>(null);

  const existingVideo = slide.media?.video ?? null;

  useEffect(() => {
    if (existingVideo) {
      setVideoInput(
        existingVideo.provider === "direct"
          ? existingVideo.embedUrl
          : `https://www.youtube.com/watch?v=${existingVideo.videoId}`,
      );
    } else {
      setVideoInput("");
    }
    setVideoErr(null);
  }, [slide.slideNumber, existingVideo]);

  const handleGenerateAiWarmup = async () => {
    setAiBusy(true);
    setAiError(null);
    try {
      const outcomesSlide = deck.slides.find((s) => s.stage === "outcomes");
      const introSlide = deck.slides.find(
        (s) => s.stage === "teacher_intro" || s.stage === "intro",
      );
      const res = await fetch("/api/slides/ai-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "warmup",
          className: serverContext?.className || deck.className || deck.lessonMetadata?.className,
          subjectName:
            serverContext?.subjectName || deck.subjectName || deck.lessonMetadata?.subjectName,
          chapterName:
            serverContext?.chapterName || deck.chapterName || deck.lessonMetadata?.chapterName,
          periodLabel:
            serverContext?.periodLabel || deck.periodLabel || deck.lessonMetadata?.periodLabel,
          lessonTitle:
            serverContext?.periodTitle ||
            introSlide?.lessonSummary ||
            deck.periodTitle ||
            deck.chapterName,
          textbookPage: serverContext?.textbookPage || introSlide?.textbookPage,
          outcomes: outcomesSlide?.outcomes ?? [],
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        data?: {
          title?: string;
          subtitle?: string;
          body?: string;
          speechText?: string;
          visuals?: SlideItem["visuals"];
          questions?: string[];
          videoSearchHint?: string;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setAiError(json.error || "AI দিয়ে নির্দেশনা তৈরি করা যায়নি।");
        return;
      }
      onPatchSlide({
        title: json.data.title || slide.title,
        subtitle: json.data.subtitle || slide.subtitle,
        body: json.data.body || slide.body,
        speechText: json.data.speechText || slide.speechText,
        visuals: json.data.visuals?.length ? json.data.visuals : slide.visuals,
        questions: json.data.questions?.length ? json.data.questions : slide.questions,
        videoSearchHint: json.data.videoSearchHint || slide.videoSearchHint,
      });
    } catch {
      setAiError("AI সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।");
    } finally {
      setAiBusy(false);
    }
  };

  const handleAttachVideo = (e: FormEvent) => {
    e.preventDefault();
    const raw = videoInput.trim();
    if (!raw) {
      setVideoErr("অনুগ্রহ করে YouTube বা সরাসরি ভিডিওর (.mp4) লিংক দিন।");
      return;
    }

    const yt = extractYouTubeVideoId(raw);
    let nextVideo: SlideMediaVideo | null = null;
    if (yt.ok) {
      nextVideo = {
        provider: "youtube",
        videoId: yt.videoId,
        embedUrl: yt.embedUrl,
        title: existingVideo?.title || slide.title || "আবেগ সৃষ্টি ও বাস্তব পর্যায় ভিডিও",
        aspectRatio: "16:9",
        position: "right",
      };
    } else if (/^https?:\/\/\S+/i.test(raw) || raw.startsWith("/uploads/")) {
      nextVideo = {
        provider: "direct",
        videoId: "direct",
        embedUrl: raw,
        title: existingVideo?.title || slide.title || "আবেগ সৃষ্টি ও বাস্তব পর্যায় ভিডিও",
        aspectRatio: "16:9",
        position: "right",
      };
    } else {
      setVideoErr("সঠিক YouTube লিংক (watch?v=... / youtu.be/...) বা https:// ভিডিও লিংক দিন।");
      return;
    }

    setVideoErr(null);
    onPatchSlide({
      media: {
        images: slide.media?.images ?? [],
        video: nextVideo,
      },
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      {/* Inline AI Trigger & Suggested Search Hint Bar */}
      <div className="flex flex-none flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-300 bg-[#FFFBEB] px-3 py-1.5 text-[#0F172A] shadow-xs">
        <button
          type="button"
          onClick={() => void handleGenerateAiWarmup()}
          disabled={aiBusy}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1 text-xs font-extrabold text-primary-foreground shadow-xs transition hover:brightness-105 disabled:opacity-60"
        >
          {aiBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          {aiBusy ? "AI নির্দেশনা তৈরি করছে…" : "AI দিয়ে পাঠ-ভিত্তিক নির্দেশনা তৈরি করুন"}
        </button>

        {slide.videoSearchHint && (
          <span className="truncate rounded-lg border border-sky-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#003399]">
            🔍 ভিডিও সার্চ: {slide.videoSearchHint}
          </span>
        )}
      </div>

      {aiError && (
        <div className="flex flex-none items-center justify-between gap-2 rounded-xl border border-red-300 bg-[#FEE2E2] px-3 py-1.5 text-xs font-bold text-[#991B1B]">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            {aiError}
          </span>
          <button type="button" onClick={() => setAiError(null)} aria-label="বার্তা বন্ধ করুন">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Split 2-Column Interactive Warm-up Content & Video Player */}
      <div className="grid min-h-0 flex-1 grid-cols-1 items-stretch gap-2.5 overflow-hidden lg:grid-cols-[1.15fr_1fr]">
        {/* Left: Classroom Activity Instructions, Visuals & Oral Questions */}
        <div className="flex min-h-0 flex-col justify-center gap-2 overflow-hidden">
          {slide.body && (
            <div className="rounded-2xl border-2 border-slate-200/95 bg-white/96 p-2.5 text-[#0F172A] shadow-xs">
              <p className="text-[clamp(0.82rem,1.15vw,1.02rem)] leading-snug font-bold text-[#0F172A]">
                {slide.body}
              </p>
            </div>
          )}

          {slide.visuals && slide.visuals.length > 0 && (
            <div
              className={`grid gap-2 ${slide.visuals.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}
            >
              {slide.visuals.slice(0, 3).map((v, idx) => {
                const active = activeCard === idx;
                const toSpeak = v.caption ? `${v.label}। ${v.caption}` : v.label;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveCard(idx);
                      speak(toSpeak);
                    }}
                    className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2 text-center shadow-xs transition ${
                      active
                        ? "border-slate-900 bg-[#FFFBEB] text-[#0F172A]"
                        : "border-slate-200/95 bg-white/96 text-[#0F172A] hover:border-slate-400"
                    }`}
                  >
                    <span className="text-2xl sm:text-3xl">{v.emoji}</span>
                    <span className="font-display text-[clamp(0.84rem,1.18vw,1.05rem)] font-bold text-[#0F172A]">
                      {v.label}
                    </span>
                    {v.caption && (
                      <span className="line-clamp-2 text-[clamp(0.68rem,0.9vw,0.82rem)] font-semibold text-slate-700">
                        {v.caption}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {slide.questions && slide.questions.length > 0 && (
            <div className="space-y-1 rounded-2xl border-2 border-sky-200 bg-[#F0F9FF]/95 p-2.5 text-[#0F172A] shadow-xs">
              <p className="text-[clamp(0.8rem,1.05vw,0.95rem)] font-extrabold text-[#003399]">
                🤔 শিক্ষার্থীদের জন্য প্রশ্ন:
              </p>
              <ul className="space-y-1 text-[clamp(0.78rem,1.05vw,0.96rem)] font-bold text-[#0F172A]">
                {slide.questions.slice(0, 3).map((q, i) => (
                  <li key={i} className="flex items-center justify-between gap-2">
                    <span className="line-clamp-1">• {q}</span>
                    <Speak text={q} size="sm" />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Embedded Video Player + Live Video Link Bar */}
        <div className="flex min-h-0 flex-col justify-between gap-2 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-2.5 text-[#0F172A] shadow-sm">
          <form onSubmit={handleAttachVideo} className="flex flex-none items-center gap-1.5">
            <div className="relative min-w-0 flex-1">
              <Link2 className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={videoInput}
                onChange={(e) => setVideoInput(e.target.value)}
                placeholder="YouTube বা ভিডিও (.mp4) লিংক দিন…"
                aria-label="YouTube বা ভিডিও লিংক"
                className="w-full rounded-xl border border-slate-300 bg-white py-1.5 pr-2 pl-7 text-xs font-semibold text-[#0F172A] focus:border-primary focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-primary px-2.5 py-1.5 text-xs font-extrabold text-primary-foreground shadow-xs"
            >
              <Play className="h-3 w-3" /> চালান
            </button>
            {existingVideo && (
              <button
                type="button"
                title="ভিডিও সরান"
                onClick={() => {
                  setVideoInput("");
                  setVideoErr(null);
                  onPatchSlide({
                    media: { images: slide.media?.images ?? [], video: null },
                  });
                }}
                className="inline-flex shrink-0 items-center rounded-xl border border-red-200 bg-red-50 p-1.5 text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          {videoErr && (
            <p className="flex-none rounded-lg bg-[#FEE2E2] px-2 py-1 text-[11px] font-bold text-[#991B1B]">
              {videoErr}
            </p>
          )}

          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
            {existingVideo ? (
              <div className="w-full max-w-[400px]">
                <SlideVideoEmbed video={existingVideo} />
              </div>
            ) : (
              <div className="flex h-full min-h-[140px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-sky-300 bg-[#F0F9FF] p-3 text-center">
                <Video className="h-8 w-8 text-[#0284C7]" />
                <p className="font-display text-sm font-extrabold text-[#001B5E]">
                  পাঠ-সংশ্লিষ্ট ভিডিও প্লেয়ার
                </p>
                <p className="max-w-xs text-[11px] font-semibold text-slate-700">
                  উপরের বক্সে YouTube লিংক অথবা MP4 ভিডিওর ঠিকানা দিয়ে “চালান” চাপুন।
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SlideBody({
  slide,
  deck,
  serverContext,
  displayLabel,
  animStep,
  maxAnimStep,
  revealedIds,
  hiddenIds,
  bounceTicks,
  onTriggerClick,
  onPlayAudio,
  audioPlaying,
  onPatchSlide,
}: {
  slide: SlideItem;
  deck: LessonSlideDeck;
  serverContext?: SlideServerContext | undefined;
  displayLabel: string;
  animStep: number;
  maxAnimStep: number;
  revealedIds: Set<string>;
  hiddenIds: Set<string>;
  bounceTicks: Record<string, number>;
  onTriggerClick: (el: SlideCanvasElement) => void;
  onPlayAudio: (audioUrl?: string, speechText?: string) => void;
  audioPlaying: boolean;
  onPatchSlide: (patch: Partial<SlideItem>) => void;
}) {
  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);

  useEffect(() => {
    setActiveCard(null);
    setSelectedOpt(null);
  }, [slide.slideNumber, slide.stage]);

  const combinedImages = useMemo<SlideMediaImage[]>(() => {
    const imgs = [...(slide.media?.images ?? [])];
    if (slide.imageUrl && !imgs.some((i) => i.src === slide.imageUrl)) {
      imgs.unshift({
        id: "legacy_image",
        src: slide.imageUrl,
        alt: slide.title,
        position: "center",
        fit: "contain",
        size: "md",
      });
    }
    return imgs;
  }, [slide.imageUrl, slide.media?.images, slide.title]);

  const video = slide.media?.video ?? null;

  const hasSideImage =
    combinedImages.length === 1 &&
    (combinedImages[0]?.position === "left" || combinedImages[0]?.position === "right");
  const hasSideVideo = Boolean(video && video.position === "right");
  const hasCustomElements = Boolean(slide.elements && slide.elements.length > 0);

  const stageIconPath = slide.stageIcon || getDefaultStageIcon(slide.stage);
  const speechFallback = slide.speechText || slide.body || slide.title;
  const isTeacherIntro = slide.stage === "teacher_intro" || slide.stage === "intro";

  // Dedicated Slide 2 ("পরিচিতি" — Left: Teacher Intro, Right: Lesson Intro)
  if (isTeacherIntro && !hasCustomElements) {
    return (
      <TeacherLessonIntroSlide
        slide={slide}
        deck={deck}
        serverContext={serverContext}
        onPlayAudio={onPlayAudio}
        audioPlaying={audioPlaying}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col justify-between gap-2.5 overflow-hidden">
      {/* High-Contrast Slide Top Header inside 1cm Safe 16:9 Canvas */}
      <div className="flex flex-none flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 px-3.5 py-2 text-[#0F172A] shadow-sm">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {stageIconPath && (
            <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] p-1 sm:flex">
              <IconImage
                imagePath={stageIconPath}
                alt={isTeacherIntro ? "শিক্ষক ও পাঠ পরিচিতি" : slide.stageLabel}
                fallbackLabel={slide.emoji || slide.stageLabel}
                className="h-full w-full object-contain"
              />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-[#FFFBEB] px-2.5 py-0.5 text-[clamp(0.72rem,0.92vw,0.84rem)] font-bold text-[#0F172A]">
                <span>{slide.emoji || "✨"}</span>
                <span>{slide.stageLabel}</span>
              </span>
              <span className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[clamp(0.7rem,0.88vw,0.82rem)] font-bold text-[#0F172A] tabular-nums">
                স্লাইড {displayLabel}
              </span>
              {maxAnimStep > 0 && (
                <span className="rounded-lg border border-amber-300 bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-bold text-[#0F172A]">
                  ধাপ {toBn(animStep)}/{toBn(maxAnimStep)}
                </span>
              )}
            </div>
            <h2 className="truncate font-display text-[clamp(1.15rem,2vw,1.65rem)] leading-tight font-bold text-[#0F172A]">
              {slide.title}
            </h2>
            {slide.subtitle && slide.stage !== "declaration" && (
              <p className="truncate text-[clamp(0.78rem,1.02vw,0.94rem)] font-semibold text-slate-800">
                {slide.subtitle}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {slide.audioUrl ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlayAudio(slide.audioUrl, speechFallback);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-bold shadow-xs transition ${
                audioPlaying
                  ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                  : "border-slate-300 bg-[#FFFBEB] text-[#0F172A] hover:border-slate-500"
              }`}
            >
              <Volume2 className="h-4 w-4" />
              {audioPlaying ? "বন্ধ করুন" : "অডিও শুনুন"}
            </button>
          ) : speechFallback ? (
            <Speak text={speechFallback} size="sm" />
          ) : null}
        </div>
      </div>

      {/* Main Content Area Strictly Bounded Inside 1cm Margin */}
      {hasCustomElements && slide.elements ? (
        <div className="min-h-0 flex-1 overflow-hidden">
          <SlideAnimatedStage
            elements={slide.elements}
            animStep={animStep}
            revealedIds={revealedIds}
            hiddenIds={hiddenIds}
            bounceTicks={bounceTicks}
            onTriggerClick={onTriggerClick}
            onPlayAudio={onPlayAudio}
          />
        </div>
      ) : slide.stage === "warmup" ? (
        <WarmupStagePanel
          slide={slide}
          deck={deck}
          serverContext={serverContext}
          onPatchSlide={onPatchSlide}
        />
      ) : (
        <div
          className={`my-auto grid min-h-0 flex-1 items-center gap-3 overflow-hidden ${
            hasSideImage || hasSideVideo ? "lg:grid-cols-[1.2fr_1fr]" : "grid-cols-1"
          }`}
        >
          <div className="flex min-h-0 flex-col justify-center gap-2.5 overflow-hidden">
            {/* Greeting / Thank You centered inside slide_background */}
            {(slide.stage === "greeting" || slide.stage === "thank_you") && (
              <div className="mx-auto flex w-full max-w-xl flex-col items-center justify-center gap-3 rounded-3xl border-2 border-slate-200/95 bg-white/96 p-4 text-center text-[#0F172A] shadow-sm sm:p-5">
                {combinedImages.length === 0 && (
                  <div className="aspect-video w-full max-w-[300px] overflow-hidden rounded-2xl border-2 border-slate-200 bg-white sm:max-w-[360px] lg:max-w-[400px]">
                    <img
                      src={
                        slide.stage === "thank_you"
                          ? "/allicon/thanks_math.png"
                          : "/allicon/welcome-math.jpg"
                      }
                      alt={slide.stage === "thank_you" ? "ধন্যবাদ" : "স্বাগতম"}
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
                {combinedImages.length > 0 && (
                  <div className="animate-bob text-4xl sm:text-5xl">
                    {slide.emoji || (slide.stage === "thank_you" ? "🙏" : "🌺")}
                  </div>
                )}
                {slide.body && (
                  <p className="max-w-lg text-[clamp(1rem,1.45vw,1.25rem)] leading-snug font-bold text-[#0F172A]">
                    {slide.body}
                  </p>
                )}
              </div>
            )}

            {/* Legacy Lesson Intro fallback (folded automatically on validation) */}
            {slide.stage === "lesson_intro" && (
              <div className="rounded-2xl border-2 border-slate-200/95 bg-white/96 p-4 text-[#0F172A] shadow-sm">
                {slide.body && (
                  <p className="text-[clamp(0.95rem,1.3vw,1.15rem)] font-bold text-[#0F172A]">
                    {slide.body}
                  </p>
                )}
              </div>
            )}

            {/* Outcomes */}
            {slide.outcomes && slide.outcomes.length > 0 && (
              <ul className="space-y-2">
                {slide.outcomes.map((o, idx) => (
                  <li
                    key={idx}
                    onClick={() => speak(o)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-[#0F172A] shadow-sm transition hover:border-slate-400 hover:bg-[#FFFBEB]"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-[#FFFBEB] text-[clamp(0.78rem,0.95vw,0.9rem)] font-bold text-[#0F172A]">
                        {toBn(idx + 1)}
                      </span>
                      <span className="text-[clamp(0.98rem,1.4vw,1.22rem)] leading-snug font-bold text-[#0F172A]">
                        {o}
                      </span>
                    </div>
                    <Speak text={o} size="sm" />
                  </li>
                ))}
              </ul>
            )}

            {/* Declaration Focus Symbol & Adjustable Colored Text Box */}
            {slide.focusSymbol && (
              <button
                type="button"
                onClick={() => speak(slide.focusSymbol!)}
                className="mx-auto flex h-32 w-32 flex-col items-center justify-center rounded-3xl border-2 border-slate-300 bg-white/96 text-[#0F172A] shadow-sm transition hover:scale-105"
              >
                <span className="font-display text-5xl font-bold text-[#0F172A]">
                  {slide.focusSymbol}
                </span>
                <span className="text-xs font-bold text-slate-700">শুনতে চাপ দাও 🔊</span>
              </button>
            )}

            {slide.stage === "declaration" &&
              (() => {
                const decl = parseDeclarationDisplay(slide, deck);
                const box = slide.textBoxStyle ?? DEFAULT_DECLARATION_TEXTBOX_STYLE;
                return (
                  <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center space-y-3 py-1 text-center">
                    <div className="flex w-full justify-center">
                      <div className="inline-flex items-center justify-center rounded-2xl border-2 border-slate-300 bg-white/96 px-6 py-2 text-center font-display text-[clamp(1.15rem,1.9vw,1.55rem)] font-bold text-[#0F172A] shadow-sm">
                        {decl.labelBox}
                      </div>
                    </div>

                    <StyledTextBox text={decl.lessonTitle} box={box} />

                    <p className="max-w-2xl rounded-xl border border-slate-200 bg-white/96 px-4 py-1.5 text-center text-[clamp(0.92rem,1.28vw,1.12rem)] font-bold text-[#0F172A] shadow-sm">
                      {decl.encouragement}
                    </p>
                  </div>
                );
              })()}

            {slide.body &&
              slide.stage !== "declaration" &&
              Boolean(slide.textBoxStyle) &&
              slide.stage !== "greeting" &&
              slide.stage !== "thank_you" &&
              slide.stage !== "intro" &&
              slide.stage !== "teacher_intro" &&
              slide.stage !== "lesson_intro" && (
                <StyledTextBox
                  text={slide.body}
                  box={slide.textBoxStyle ?? DEFAULT_DECLARATION_TEXTBOX_STYLE}
                />
              )}

            {/* Visual Cards (Warmup / Pair Work / Presentation) */}
            {slide.visuals && slide.visuals.length > 0 && (
              <div
                className={`grid gap-2.5 ${slide.visuals.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}
              >
                {slide.visuals.map((v, idx) => {
                  const active = activeCard === idx;
                  const toSpeak = v.caption ? `${v.label}। ${v.caption}` : v.label;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setActiveCard(idx);
                        speak(toSpeak);
                      }}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-center shadow-sm transition ${
                        active
                          ? "border-slate-900 bg-[#FFFBEB] text-[#0F172A] ring-2 ring-slate-900/20"
                          : "border-slate-200/95 bg-white/96 text-[#0F172A] hover:border-slate-400 hover:bg-[#FFFBEB]"
                      }`}
                    >
                      {v.imageUrl ? (
                        <IconImage
                          imagePath={v.imageUrl}
                          alt={v.label}
                          className="h-16 w-16 rounded-xl object-contain sm:h-20 sm:w-20"
                        />
                      ) : (
                        <span className="text-4xl sm:text-5xl">{v.emoji}</span>
                      )}
                      <span className="font-display text-[clamp(1.05rem,1.55vw,1.35rem)] font-bold text-[#0F172A]">
                        {v.label}
                      </span>
                      {v.caption && (
                        <span className="text-[clamp(0.8rem,1.05vw,0.95rem)] font-semibold text-slate-800">
                          {v.caption}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Textbook Page Callout */}
            {slide.textbookPage && slide.stage !== "intro" && slide.stage !== "lesson_intro" && (
              <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3.5 text-center text-[#0F172A] shadow-sm">
                <span className="text-3xl">📖</span>
                <p className="rounded-xl border border-slate-300 bg-[#FFFBEB] px-4 py-1 font-display text-[clamp(1.05rem,1.55vw,1.35rem)] font-bold text-[#0F172A]">
                  পাঠ্যবইয়ের {slide.textbookPage}
                </p>
              </div>
            )}

            {/* Word Building Cards */}
            {slide.words && slide.words.length > 0 && (
              <div className="grid gap-2.5 sm:grid-cols-3">
                {slide.words.map((w, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => speak(w.sentence ? `${w.word}। ${w.sentence}` : w.word)}
                    className="flex flex-col items-center gap-1.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-center text-[#0F172A] shadow-sm transition hover:border-slate-400 hover:bg-[#FFFBEB]"
                  >
                    <span className="text-3xl">{w.emoji}</span>
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      {w.parts.map((p, pi) => (
                        <span key={pi} className="inline-flex items-center gap-1">
                          <span className="rounded-lg border border-slate-300 bg-[#FFFBEB] px-2 py-0.5 font-display text-[clamp(0.88rem,1.18vw,1.05rem)] font-bold text-[#0F172A]">
                            {p}
                          </span>
                          {pi < w.parts.length - 1 && <span className="text-slate-700">+</span>}
                        </span>
                      ))}
                    </div>
                    <p className="font-display text-[clamp(1.15rem,1.65vw,1.45rem)] font-bold text-[#0F172A]">
                      {w.word}
                    </p>
                    {w.sentence && (
                      <p className="text-[clamp(0.78rem,1vw,0.92rem)] font-semibold text-slate-800">
                        {w.sentence}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Questions */}
            {slide.questions && slide.questions.length > 0 && (
              <div className="space-y-1.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3.5 text-[#0F172A] shadow-sm">
                <p className="text-[clamp(0.9rem,1.2vw,1.08rem)] font-bold text-[#0F172A]">
                  🤔 শিক্ষার্থীদের জন্য প্রশ্ন:
                </p>
                <ul className="space-y-1.5 text-[clamp(0.95rem,1.35vw,1.18rem)] font-bold text-[#0F172A]">
                  {slide.questions.map((q, i) => (
                    <li key={i} className="flex items-center justify-between gap-2">
                      <span>• {q}</span>
                      <Speak text={q} size="sm" />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Loud Reading Lines */}
            {slide.readingLines && slide.readingLines.length > 0 && (
              <div className="space-y-2">
                {slide.readingLines.map((line, i) => (
                  <div
                    key={i}
                    onClick={() => speak(line)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-[#0F172A] shadow-sm transition hover:border-slate-400 hover:bg-[#FFFBEB]"
                  >
                    <p className="font-display text-[clamp(1.1rem,1.65vw,1.45rem)] font-bold text-[#0F172A]">
                      {line}
                    </p>
                    <Speak text={line} size="sm" />
                  </div>
                ))}
              </div>
            )}

            {/* Stroke Steps + Tracing Board */}
            {(slide.traceTarget || (slide.strokeSteps && slide.strokeSteps.length > 0)) &&
              slide.stage !== "evaluation" && (
                <div
                  className={`grid gap-3 ${
                    slide.strokeSteps && slide.strokeSteps.length > 0
                      ? "md:grid-cols-2"
                      : "grid-cols-1"
                  } items-start`}
                >
                  {slide.strokeSteps && slide.strokeSteps.length > 0 && (
                    <div className="space-y-1.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-[#0F172A] shadow-sm">
                      <p className="text-[clamp(0.88rem,1.15vw,1.04rem)] font-bold text-[#0F172A]">
                        ✍️ লেখার নিয়ম:
                      </p>
                      <ol className="space-y-1.5 text-[clamp(0.82rem,1.08vw,0.96rem)] font-semibold text-[#0F172A]">
                        {slide.strokeSteps.map((step, i) => (
                          <li
                            key={i}
                            className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2"
                          >
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                  {slide.traceTarget && <TracingBoard target={slide.traceTarget} />}
                </div>
              )}

            {/* Group Work / Group Presentation */}
            {(slide.groups?.length || (slide.targetChar && slide.gridChars?.length)) && (
              <div className="space-y-2.5">
                {slide.groups && slide.groups.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {slide.groups.map((g, idx) => (
                      <div
                        key={idx}
                        className="space-y-1 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-[#0F172A] shadow-sm"
                      >
                        <p className="font-display text-[clamp(1.05rem,1.45vw,1.28rem)] font-bold text-[#0F172A]">
                          {g.emoji || "👥"} {g.name}
                        </p>
                        <p className="text-[clamp(0.85rem,1.12vw,1rem)] font-semibold text-slate-800">
                          {g.instruction}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                {slide.targetChar && slide.gridChars && slide.gridChars.length > 0 && (
                  <GroupLetterFinder targetChar={slide.targetChar} gridChars={slide.gridChars} />
                )}
              </div>
            )}

            {/* Evaluation MCQ & Optional Trace */}
            {(slide.evaluationPrompt || slide.evaluationOptions?.length) && (
              <div className="space-y-2.5">
                {slide.evaluationPrompt && (
                  <div className="space-y-2.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3.5 text-[#0F172A] shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-[clamp(1.15rem,1.8vw,1.55rem)] font-bold text-[#0F172A]">
                        {slide.evaluationPrompt}
                      </p>
                      <Speak text={slide.evaluationPrompt} size="sm" />
                    </div>
                    {slide.evaluationOptions && slide.evaluationOptions.length > 0 && (
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        {slide.evaluationOptions.map((opt, idx) => {
                          const picked = selectedOpt === idx;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setSelectedOpt(idx);
                                speak(opt.label);
                              }}
                              className={`rounded-2xl border-2 p-2.5 font-display text-[clamp(0.95rem,1.35vw,1.18rem)] font-bold shadow-sm transition ${
                                picked
                                  ? opt.correct
                                    ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                                    : "border-[#DC2626] bg-[#FEE2E2] text-[#0F172A]"
                                  : "border-slate-200 bg-[#FFFFFF] text-[#0F172A] hover:border-slate-400 hover:bg-[#FFFBEB]"
                              }`}
                            >
                              {opt.label}
                              {picked && opt.correct && " ✓"}
                              {picked && !opt.correct && " ✕"}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
                {slide.stage === "evaluation" && slide.traceTarget && (
                  <div className="space-y-1">
                    <p className="rounded-xl border border-slate-200 bg-white/96 px-3 py-1 text-center text-[clamp(0.8rem,1.05vw,0.95rem)] font-bold text-[#0F172A]">
                      একক লেখা যাচাই: নিজের মতো করে ‘{slide.traceTarget}’ লেখো
                    </p>
                    <TracingBoard target={slide.traceTarget} />
                  </div>
                )}
              </div>
            )}

            {/* Homework */}
            {slide.homework && (
              <div className="space-y-1.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-4 text-[#0F172A] shadow-sm">
                <p className="flex items-center gap-2 font-display text-[clamp(1.1rem,1.55vw,1.35rem)] font-bold text-[#0F172A]">
                  <CheckCircle2 className="h-5 w-5 text-[#15803D]" /> বাড়ির কাজ
                </p>
                <p className="text-[clamp(1rem,1.45vw,1.25rem)] leading-relaxed font-bold text-[#0F172A]">
                  {slide.homework}
                </p>
              </div>
            )}

            {/* Media Images */}
            {!hasSideImage && combinedImages.length > 0 && (
              <SlideImageGallery images={combinedImages} />
            )}

            {/* Media YouTube Video */}
            {!hasSideVideo && video && <SlideVideoEmbed video={video} />}

            {/* Body text fallback */}
            {slide.body &&
              slide.stage !== "greeting" &&
              slide.stage !== "thank_you" &&
              slide.stage !== "intro" &&
              slide.stage !== "teacher_intro" &&
              slide.stage !== "lesson_intro" &&
              slide.stage !== "declaration" &&
              !slide.textBoxStyle && (
                <p className="rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3.5 text-[clamp(0.98rem,1.4vw,1.22rem)] leading-snug font-bold text-[#0F172A] shadow-sm">
                  {slide.body}
                </p>
              )}
          </div>

          {/* Right/Left Side Media Column on Widescreen 16:9 */}
          {(hasSideImage || hasSideVideo) && (
            <div
              className={`space-y-2.5 ${
                combinedImages[0]?.position === "left" ? "lg:order-first" : ""
              }`}
            >
              {hasSideImage && <SlideImageGallery images={combinedImages} />}
              {hasSideVideo && video && <SlideVideoEmbed video={video} />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function getSlideTransitionProps(type?: SlideTransitionType) {
  if (type === "zoom") {
    return {
      initial: { opacity: 0, scale: 0.94 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 1.03 },
      transition: { duration: 0.28 },
    };
  }
  if (type === "slide") {
    return {
      initial: { opacity: 0, x: 36 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: -36 },
      transition: { duration: 0.28 },
    };
  }
  return {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.24 },
  };
}

export function SlideDeckPlayer({
  deck,
  compact = false,
  serverContext,
  onUpdateDeck,
  onExit,
  onOverflowWarning,
}: {
  deck: LessonSlideDeck;
  compact?: boolean | undefined;
  serverContext?: SlideServerContext | undefined;
  onUpdateDeck?: ((nextDeck: LessonSlideDeck) => void) | undefined;
  onExit?: (() => void) | undefined;
  onOverflowWarning?: ((overflows: boolean) => void) | undefined;
}) {
  const [liveDeck, setLiveDeck] = useState<LessonSlideDeck>(deck);
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [hideControls, setHideControls] = useState(false);
  const [fsSupported, setFsSupported] = useState(true);
  const [animStep, setAnimStep] = useState(0);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [bounceTicks, setBounceTicks] = useState<Record<string, number>>({});
  const [autoAudio, setAutoAudio] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setLiveDeck(deck);
  }, [deck]);

  const slides = liveDeck.slides;
  const total = slides.length;
  const safeIndex = Math.min(index, Math.max(0, total - 1));
  const current = slides[safeIndex];
  const displayLabels = useMemo(() => computeSlideDisplayLabels(slides), [slides]);

  const patchSlideAt = useCallback(
    (slideIndex: number, patch: Partial<SlideItem>) => {
      setLiveDeck((prev) => {
        const nextSlides = prev.slides.map((sl, i) =>
          i === slideIndex ? { ...sl, ...patch } : sl,
        );
        const nextDeck = { ...prev, slides: nextSlides };
        onUpdateDeck?.(nextDeck);
        return nextDeck;
      });
    },
    [onUpdateDeck],
  );

  const maxAnimStep = useMemo(() => {
    if (!current?.elements?.length) return 0;
    return current.elements.reduce((m, el) => Math.max(m, el.animation?.order ?? 0), 0);
  }, [current]);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setAudioPlaying(false);
  }, []);

  const playAudio = useCallback(
    (audioUrl?: string, speechText?: string) => {
      if (audioUrl && audioPlaying && audioRef.current) {
        stopAudio();
        return;
      }
      stopAudio();
      if (audioUrl && typeof Audio !== "undefined") {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        setAudioPlaying(true);
        audio.onended = () => setAudioPlaying(false);
        audio.onerror = () => {
          setAudioPlaying(false);
          if (speechText) speak(speechText);
        };
        void audio.play().catch(() => {
          setAudioPlaying(false);
          if (speechText) speak(speechText);
        });
        return;
      }
      if (speechText) {
        speak(speechText);
      }
    },
    [audioPlaying, stopAudio],
  );

  useEffect(() => {
    setIndex(0);
  }, [deck.title, deck.periodLabel]);

  useEffect(() => {
    setAnimStep(0);
    setRevealedIds(new Set());
    setHiddenIds(new Set());
    setBounceTicks({});
    stopAudio();
    if (current && (autoAudio || current.autoPlayAudio)) {
      const textToRead = current.speechText || current.body || current.title;
      if (current.audioUrl || textToRead) {
        const timer = setTimeout(() => {
          playAudio(current.audioUrl, textToRead);
        }, 250);
        return () => clearTimeout(timer);
      }
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeIndex, deck]);

  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      setFsSupported(Boolean(document.documentElement.requestFullscreen));
    }
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setFullscreen(active);
      if (!active) setHideControls(false);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFs = async () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    } else if (containerRef.current.requestFullscreen) {
      await containerRef.current.requestFullscreen().catch(() => {
        setFsSupported(false);
      });
    } else {
      setFsSupported(false);
    }
  };

  const handleNext = useCallback(() => {
    if (animStep < maxAnimStep) {
      setAnimStep((s) => s + 1);
      return;
    }
    setIndex((i) => Math.min(total - 1, i + 1));
  }, [animStep, maxAnimStep, total]);

  const handlePrev = useCallback(() => {
    if (animStep > 0) {
      setAnimStep((s) => Math.max(0, s - 1));
      return;
    }
    setIndex((i) => Math.max(0, i - 1));
  }, [animStep]);

  const handleTriggerClick = useCallback((el: SlideCanvasElement) => {
    const trig = el.trigger;
    if (!trig || !trig.targetElementIds.length) return;
    const targets = trig.targetElementIds;

    if (trig.action === "reveal") {
      setRevealedIds((prev) => {
        const next = new Set(prev);
        for (const id of targets) next.add(id);
        return next;
      });
      setHiddenIds((prev) => {
        const next = new Set(prev);
        for (const id of targets) next.delete(id);
        return next;
      });
    } else if (trig.action === "hide") {
      setHiddenIds((prev) => {
        const next = new Set(prev);
        for (const id of targets) next.add(id);
        return next;
      });
    } else if (trig.action === "toggle") {
      setRevealedIds((prev) => {
        const next = new Set(prev);
        for (const id of targets) {
          if (next.has(id)) next.delete(id);
          else next.add(id);
        }
        return next;
      });
      setHiddenIds((prev) => {
        const next = new Set(prev);
        for (const id of targets) next.delete(id);
        return next;
      });
    } else if (trig.action === "bounce") {
      setRevealedIds((prev) => {
        const next = new Set(prev);
        for (const id of targets) next.add(id);
        return next;
      });
      setBounceTicks((prev) => {
        const next = { ...prev };
        for (const id of targets) next[id] = (next[id] ?? 0) + 1;
        return next;
      });
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON") return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        handleNext();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      }
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        void toggleFs();
      }
      if (e.key === "Escape" && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleNext, handlePrev]);

  if (!current) return null;

  const currentStep = getStagePreset(current.stage).stepNumber;
  const currentDisplayLabel = displayLabels[safeIndex] ?? toBn(safeIndex + 1);
  const slideMotion = getSlideTransitionProps(current.transition);

  return (
    <div
      ref={containerRef}
      className={`space-y-3 ${
        fullscreen
          ? "flex h-screen w-screen flex-col justify-between overflow-y-auto bg-background p-3 sm:p-5"
          : ""
      }`}
    >
      {/* Top Bar */}
      {(!fullscreen || !hideControls) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-muted-foreground">
              ধাপ {toBn(currentStep)} / {toBn(SLIDE_STAGES_16.length)} · স্লাইড {currentDisplayLabel}{" "}
              / {toBn(total)} · ১৬:৯ ওয়াইডস্ক্রিন
            </p>
            {!compact && (
              <h1 className="font-display text-lg font-extrabold sm:text-xl">{liveDeck.title}</h1>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoAudio((v) => !v)}
              title="প্রতি স্লাইডে স্বয়ংক্রিয়ভাবে কণ্ঠ/অডিও চালু করুন"
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                autoAudio
                  ? "bg-primary text-primary-foreground shadow-pop"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              অটো-অডিও {autoAudio ? "চালু" : "বন্ধ"}
            </button>
            {maxAnimStep > 0 && (
              <button
                type="button"
                onClick={() => {
                  setAnimStep(0);
                  setRevealedIds(new Set());
                  setHiddenIds(new Set());
                }}
                title="অ্যানিমেশন আবার শুরু করুন"
                className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground"
              >
                <Sparkles className="h-3.5 w-3.5" /> আবার অ্যানিমেশন
              </button>
            )}
            {fullscreen && (
              <button
                type="button"
                onClick={() => setHideControls(true)}
                className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-xs font-bold"
              >
                <EyeOff className="h-3.5 w-3.5" /> কন্ট্রোল লুকান
              </button>
            )}
            <button
              type="button"
              onClick={() => void toggleFs()}
              disabled={!fsSupported && !fullscreen}
              title="পূর্ণ স্ক্রিন (কীবোর্ড: F)"
              className="inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-1.5 text-xs font-bold shadow-pop disabled:opacity-50"
            >
              {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              {fullscreen ? "সাধারণ স্ক্রিন (Esc)" : "পূর্ণ স্ক্রিন (F)"}
            </button>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-xs font-bold"
              >
                <X className="h-3.5 w-3.5" /> প্রস্থান
              </button>
            )}
          </div>
        </div>
      )}

      {fullscreen && hideControls && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setHideControls(false)}
            className="inline-flex items-center gap-1 rounded-full bg-card/80 px-3 py-1 text-xs font-bold shadow-sm backdrop-blur"
          >
            <Eye className="h-3.5 w-3.5" /> কন্ট্রোল দেখান
          </button>
        </div>
      )}

      {/* Progress bar */}
      {(!fullscreen || !hideControls) && (
        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${((safeIndex + 1) / total) * 100}%` }}
          />
        </div>
      )}

      {/* 16:9 Widescreen Slide Canvas */}
      <SlideCanvas
        fullscreen={fullscreen}
        background={resolveSlideBackground(current, deck)}
        onOverflowChange={onOverflowWarning}
      >
        <div
          className="h-full w-full"
          onClick={() => {
            if (maxAnimStep > 0 && animStep < maxAnimStep) {
              setAnimStep((s) => s + 1);
            }
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`${safeIndex}-${current.stage}`}
              initial={slideMotion.initial}
              animate={slideMotion.animate}
              exit={slideMotion.exit}
              transition={slideMotion.transition}
              className="h-full w-full"
            >
              <SlideBody
                slide={current}
                deck={liveDeck}
                serverContext={serverContext}
                displayLabel={currentDisplayLabel}
                animStep={animStep}
                maxAnimStep={maxAnimStep}
                revealedIds={revealedIds}
                hiddenIds={hiddenIds}
                bounceTicks={bounceTicks}
                onTriggerClick={handleTriggerClick}
                onPlayAudio={playAudio}
                audioPlaying={audioPlaying}
                onPatchSlide={(patch) => patchSlideAt(safeIndex, patch)}
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </SlideCanvas>

      {/* Bottom Controls */}
      {(!fullscreen || !hideControls) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={safeIndex === 0 && animStep === 0}
            onClick={handlePrev}
            className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-2 text-sm font-bold shadow-pop disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> {animStep > 0 ? "আগের ধাপ" : "আগের স্লাইড"}
          </button>

          <div className="flex flex-wrap justify-center gap-1">
            {slides.map((s, idx) => (
              <button
                key={idx}
                type="button"
                title={`স্লাইড ${displayLabels[idx]}: ${s.stageLabel}`}
                onClick={() => setIndex(idx)}
                className={`h-7 min-w-7 rounded-full px-2 text-xs font-extrabold transition ${
                  idx === safeIndex
                    ? "bg-primary text-primary-foreground shadow-pop"
                    : "border border-border bg-card text-muted-foreground hover:border-primary"
                }`}
              >
                {displayLabels[idx]}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={safeIndex === total - 1 && animStep >= maxAnimStep}
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-pop-primary disabled:opacity-40"
          >
            {animStep < maxAnimStep
              ? `পরের ধাপ (${toBn(animStep + 1)}/${toBn(maxAnimStep)})`
              : "পরের স্লাইড"}{" "}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
