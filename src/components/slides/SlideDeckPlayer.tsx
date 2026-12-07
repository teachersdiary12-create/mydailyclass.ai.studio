import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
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
  DEFAULT_TEACHER_BIO,
  DEFAULT_TEACHER_PHOTO,
  getDefaultStageBackground,
  getDefaultStageIcon,
  getStagePreset,
  normalizeTeacherBio,
  parseDeclarationDisplay,
  type LessonSlideDeck,
  type SlideBackground,
  type SlideCanvasElement,
  type SlideItem,
  type SlideMediaImage,
  type SlideTextBoxStyle,
  type SlideTransitionType,
} from "@/lib/slide-schema";
import { speak } from "@/lib/speech";
import { getIconImagePath } from "@/utils/iconHelpers";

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

function SlideBody({
  slide,
  deck,
  displayLabel,
  animStep,
  maxAnimStep,
  revealedIds,
  hiddenIds,
  bounceTicks,
  onTriggerClick,
  onPlayAudio,
  audioPlaying,
}: {
  slide: SlideItem;
  deck: LessonSlideDeck;
  displayLabel: string;
  animStep: number;
  maxAnimStep: number;
  revealedIds: Set<string>;
  hiddenIds: Set<string>;
  bounceTicks: Record<string, number>;
  onTriggerClick: (el: SlideCanvasElement) => void;
  onPlayAudio: (audioUrl?: string, speechText?: string) => void;
  audioPlaying: boolean;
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
  const meta = deck.lessonMetadata;

  const teacherName = slide.teacherName || meta?.teacherName;
  const teacherTitle = slide.teacherTitle || meta?.teacherTitle;
  const schoolName = slide.schoolName || meta?.schoolName;
  const clsName = slide.className || deck.className || meta?.className;
  const subjName = slide.subjectName || deck.subjectName || meta?.subjectName;
  const chapName = slide.chapterName || deck.chapterName || meta?.chapterName;
  const perLabel = slide.periodLabel || deck.periodLabel || meta?.periodLabel;

  const hasSideImage =
    combinedImages.length === 1 &&
    (combinedImages[0]?.position === "left" || combinedImages[0]?.position === "right");
  const hasSideVideo = Boolean(video && video.position === "right");
  const hasCustomElements = Boolean(slide.elements && slide.elements.length > 0);

  const stageIconPath = slide.stageIcon || getDefaultStageIcon(slide.stage);
  const speechFallback = slide.speechText || slide.body || slide.title;
  const isTeacherIntroHeader = slide.stage === "teacher_intro" || slide.stage === "intro";
  const rawTeacherPhoto = slide.teacherPhotoUrl?.trim();
  const resolvedTeacherPhoto =
    !rawTeacherPhoto || rawTeacherPhoto === "/allicon/people_icons/teacher.webp"
      ? DEFAULT_TEACHER_PHOTO
      : rawTeacherPhoto;
  const resolvedTeacherBio = normalizeTeacherBio(
    slide.teacherBio || (slide.stage === "intro" ? slide.body : undefined),
    teacherName,
    teacherTitle,
    schoolName,
  );
  const fallbackTeacherPortrait = getIconImagePath("/allicon/people_icons/teacher.webp");

  return (
    <div className="flex h-full min-h-0 flex-col justify-between gap-2.5 overflow-hidden">
      {/* High-Contrast Slide Top Header inside 1cm Safe 16:9 Canvas */}
      <div className="flex flex-none flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 px-3.5 py-2 text-[#0F172A] shadow-sm">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {stageIconPath && (
            <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] p-1 sm:flex">
              <IconImage
                imagePath={stageIconPath}
                alt={isTeacherIntroHeader ? "শিক্ষক ও পাঠ পরিচিতি" : slide.stageLabel}
                fallbackLabel={slide.emoji || slide.stageLabel}
                className="h-full w-full object-contain"
              />
            </div>
          )}
          {isTeacherIntroHeader ? (
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-display text-[clamp(1.2rem,2.1vw,1.7rem)] leading-tight font-bold text-[#0F172A]">
                শিক্ষক ও পাঠ পরিচিতি
              </h2>
            </div>
          ) : (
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
          )}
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

            {/* Combined Intro (Left: Teacher Intro, Right: Lesson Intro) */}
            {slide.stage === "intro" && (
              <div className="grid items-stretch gap-3 md:grid-cols-2">
                {/* Left Column: Teacher Photo + Bio */}
                <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-300 bg-[#FFFBEB] p-4 text-center text-[#0F172A] shadow-sm">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-amber-400 bg-white shadow-sm sm:h-28 sm:w-28">
                    <img
                      src={getIconImagePath(resolvedTeacherPhoto)}
                      alt="শিক্ষক পরিচিতি"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (
                          target.src !== fallbackTeacherPortrait &&
                          !target.dataset["fallbackUsed"]
                        ) {
                          target.dataset["fallbackUsed"] = "1";
                          target.src = fallbackTeacherPortrait;
                        }
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="rounded-xl border border-amber-200 bg-white/95 px-3 py-2 text-[clamp(0.85rem,1.15vw,1.02rem)] leading-snug font-bold text-[#0F172A]">
                    {resolvedTeacherBio}
                  </p>
                </div>

                {/* Right Column: Lesson Intro */}
                <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-sky-300 bg-[#EFF6FF] p-4 text-[#0F172A] shadow-sm">
                  <div className="flex items-center gap-2.5 border-b border-sky-200 pb-2">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-white p-1">
                      <IconImage
                        imagePath="/allicon/slidetitle_icons/icon-lesson-introduction.webp"
                        alt="পাঠ পরিচিতি"
                        fallbackLabel="📚"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <h3 className="font-display text-[clamp(1.05rem,1.5vw,1.35rem)] font-bold text-[#0F172A]">
                      📚 {chapName || DEFAULT_SLIDE2_CHAPTER}
                    </h3>
                  </div>

                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {clsName && (
                      <div className="rounded-xl border border-sky-200 bg-white px-2.5 py-1.5">
                        <p className="text-[clamp(0.68rem,0.85vw,0.78rem)] font-semibold text-slate-700">
                          শ্রেণি
                        </p>
                        <p className="font-display text-[clamp(0.88rem,1.15vw,1.05rem)] font-bold text-[#0F172A]">
                          {clsName} শ্রেণি
                        </p>
                      </div>
                    )}
                    {subjName && (
                      <div className="rounded-xl border border-sky-200 bg-white px-2.5 py-1.5">
                        <p className="text-[clamp(0.68rem,0.85vw,0.78rem)] font-semibold text-slate-700">
                          বিষয়
                        </p>
                        <p className="font-display text-[clamp(0.88rem,1.15vw,1.05rem)] font-bold text-[#0F172A]">
                          {subjName}
                        </p>
                      </div>
                    )}
                    {perLabel && (
                      <div className="rounded-xl border border-sky-200 bg-white px-2.5 py-1.5">
                        <p className="text-[clamp(0.68rem,0.85vw,0.78rem)] font-semibold text-slate-700">
                          পিরিয়ড
                        </p>
                        <p className="font-display text-[clamp(0.88rem,1.15vw,1.05rem)] font-bold text-[#0F172A]">
                          {perLabel}
                        </p>
                      </div>
                    )}
                    {slide.textbookPage && (
                      <div className="rounded-xl border border-sky-200 bg-white px-2.5 py-1.5">
                        <p className="text-[clamp(0.68rem,0.85vw,0.78rem)] font-semibold text-slate-700">
                          পাঠ্যবই
                        </p>
                        <p className="font-display text-[clamp(0.88rem,1.15vw,1.05rem)] font-bold text-[#0F172A]">
                          📖 {slide.textbookPage}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-sky-200 bg-white px-3 py-2">
                    <p className="text-[11px] font-bold text-slate-700">আজকের পাঠ শিরোনাম</p>
                    <p className="font-display text-[clamp(0.92rem,1.2vw,1.08rem)] font-bold text-[#0F172A]">
                      {slide.lessonSummary || slide.subtitle || DEFAULT_SLIDE2_SUBTITLE}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Slide 2: Teacher Intro (Special 2-Column Layout Rule) */}
            {slide.stage === "teacher_intro" && (
              <div className="grid items-stretch gap-3 md:grid-cols-2">
                {/* Left Section: Rounded Teacher Photo + Teacher Info Below */}
                <motion.div
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-300 bg-[#FFFBEB] p-4 text-center text-[#0F172A] shadow-sm"
                >
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-amber-400 bg-white shadow-sm sm:h-28 sm:w-28">
                    <img
                      src={getIconImagePath(resolvedTeacherPhoto)}
                      alt={teacherName || "শিক্ষক পরিচিতি"}
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (
                          target.src !== fallbackTeacherPortrait &&
                          !target.dataset["fallbackUsed"]
                        ) {
                          target.dataset["fallbackUsed"] = "1";
                          target.src = fallbackTeacherPortrait;
                        }
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="rounded-xl border border-amber-200 bg-white/95 px-3 py-2 text-[clamp(0.85rem,1.15vw,1.02rem)] leading-snug font-bold text-[#0F172A]">
                      {resolvedTeacherBio}
                    </p>
                    {slide.body &&
                      slide.body !== slide.teacherBio &&
                      !/md\.?\s*mostafa\s*kamal/i.test(slide.body) && (
                        <p className="text-[clamp(0.82rem,1.05vw,0.95rem)] font-semibold text-slate-800">
                          {slide.body}
                        </p>
                      )}
                  </div>
                </motion.div>

                {/* Right Section: Lesson / Chapter Info Right Beside Teacher */}
                <motion.div
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-sky-300 bg-[#EFF6FF] p-4 text-[#0F172A] shadow-sm"
                >
                  <div className="flex items-center gap-2.5 border-b border-sky-200 pb-2">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-white p-1">
                      <IconImage
                        imagePath="/allicon/slidetitle_icons/icon-lesson-introduction.webp"
                        alt="পাঠ পরিচিতি"
                        fallbackLabel="📚"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <h3 className="font-display text-[clamp(1.05rem,1.5vw,1.35rem)] font-bold text-[#0F172A]">
                      📚 {chapName || DEFAULT_SLIDE2_CHAPTER}
                    </h3>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {clsName && (
                      <div className="rounded-xl border border-sky-200 bg-white px-3 py-1.5">
                        <p className="text-[11px] font-semibold text-slate-700">শ্রেণি</p>
                        <p className="font-display text-[clamp(0.9rem,1.15vw,1.05rem)] font-bold text-[#0F172A]">
                          {clsName} শ্রেণি
                        </p>
                      </div>
                    )}
                    {subjName && (
                      <div className="rounded-xl border border-sky-200 bg-white px-3 py-1.5">
                        <p className="text-[11px] font-semibold text-slate-700">বিষয়</p>
                        <p className="font-display text-[clamp(0.9rem,1.15vw,1.05rem)] font-bold text-[#0F172A]">
                          {subjName}
                        </p>
                      </div>
                    )}
                    {perLabel && (
                      <div className="rounded-xl border border-sky-200 bg-white px-3 py-1.5">
                        <p className="text-[11px] font-semibold text-slate-700">পিরিয়ড</p>
                        <p className="font-display text-[clamp(0.9rem,1.15vw,1.05rem)] font-bold text-[#0F172A]">
                          {perLabel}
                        </p>
                      </div>
                    )}
                    {slide.textbookPage && (
                      <div className="rounded-xl border border-sky-200 bg-white px-3 py-1.5">
                        <p className="text-[11px] font-semibold text-slate-700">পাঠ্যবই</p>
                        <p className="font-display text-[clamp(0.9rem,1.15vw,1.05rem)] font-bold text-[#0F172A]">
                          📖 {slide.textbookPage}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-sky-200 bg-white px-3 py-2">
                    <p className="text-[11px] font-bold text-slate-700">আজকের পাঠ শিরোনাম</p>
                    <p className="font-display text-[clamp(0.92rem,1.2vw,1.08rem)] font-bold text-[#0F172A]">
                      {slide.lessonSummary || slide.subtitle || DEFAULT_SLIDE2_SUBTITLE}
                    </p>
                  </div>
                </motion.div>
              </div>
            )}

            {/* Lesson Intro */}
            {slide.stage === "lesson_intro" && (
              <div className="space-y-2.5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {clsName && (
                    <div className="rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-[#0F172A] shadow-sm">
                      <p className="text-[clamp(0.75rem,0.95vw,0.88rem)] font-semibold text-slate-700">
                        শ্রেণি
                      </p>
                      <p className="font-display text-[clamp(1.05rem,1.5vw,1.35rem)] font-bold text-[#0F172A]">
                        {clsName} শ্রেণি
                      </p>
                    </div>
                  )}
                  {subjName && (
                    <div className="rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-[#0F172A] shadow-sm">
                      <p className="text-[clamp(0.75rem,0.95vw,0.88rem)] font-semibold text-slate-700">
                        বিষয়
                      </p>
                      <p className="font-display text-[clamp(1.05rem,1.5vw,1.35rem)] font-bold text-[#0F172A]">
                        {subjName}
                      </p>
                    </div>
                  )}
                  {chapName && (
                    <div className="rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-[#0F172A] shadow-sm">
                      <p className="text-[clamp(0.75rem,0.95vw,0.88rem)] font-semibold text-slate-700">
                        অধ্যায় / পাঠ
                      </p>
                      <p className="font-display text-[clamp(1.05rem,1.5vw,1.35rem)] font-bold text-[#0F172A]">
                        {chapName}
                      </p>
                    </div>
                  )}
                  {perLabel && (
                    <div className="rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-[#0F172A] shadow-sm">
                      <p className="text-[clamp(0.75rem,0.95vw,0.88rem)] font-semibold text-slate-700">
                        পিরিয়ড
                      </p>
                      <p className="font-display text-[clamp(1.05rem,1.5vw,1.35rem)] font-bold text-[#0F172A]">
                        {perLabel}
                      </p>
                    </div>
                  )}
                </div>
                {slide.body && (
                  <p className="rounded-2xl border-2 border-slate-200/95 bg-white/96 p-3 text-[clamp(0.95rem,1.3vw,1.15rem)] font-bold text-[#0F172A] shadow-sm">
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
  onExit,
  onOverflowWarning,
}: {
  deck: LessonSlideDeck;
  compact?: boolean | undefined;
  onExit?: (() => void) | undefined;
  onOverflowWarning?: ((overflows: boolean) => void) | undefined;
}) {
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

  const slides = deck.slides;
  const total = slides.length;
  const safeIndex = Math.min(index, Math.max(0, total - 1));
  const current = slides[safeIndex];
  const displayLabels = useMemo(() => computeSlideDisplayLabels(slides), [slides]);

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
  }, [deck]);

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
              ধাপ {toBn(currentStep)} / ১৬ · স্লাইড {currentDisplayLabel} / {toBn(total)} · ১৬:৯
              ওয়াইডস্ক্রিন
            </p>
            {!compact && (
              <h1 className="font-display text-lg font-extrabold sm:text-xl">{deck.title}</h1>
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
                deck={deck}
                displayLabel={currentDisplayLabel}
                animStep={animStep}
                maxAnimStep={maxAnimStep}
                revealedIds={revealedIds}
                hiddenIds={hiddenIds}
                bounceTicks={bounceTicks}
                onTriggerClick={handleTriggerClick}
                onPlayAudio={playAudio}
                audioPlaying={audioPlaying}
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
