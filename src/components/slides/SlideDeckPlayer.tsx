import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
} from "lucide-react";
import { Speak } from "@/components/play/ui";
import { IconImage } from "@/components/IconImage";
import { SlideCanvas } from "@/components/slides/SlideCanvas";
import { SlideImageGallery, SlideVideoEmbed } from "@/components/slides/SlideMediaRenderer";
import { toBn } from "@/lib/assessment-data";
import {
  DEFAULT_DECLARATION_TEXTBOX_STYLE,
  getDefaultStageBackground,
  getDefaultStageIcon,
  getStagePreset,
  parseDeclarationDisplay,
  type LessonSlideDeck,
  type SlideBackground,
  type SlideItem,
  type SlideMediaImage,
  type SlideTextBoxStyle,
} from "@/lib/slide-schema";
import { speak } from "@/lib/speech";

function resolveSlideBackground(
  slide: SlideItem,
  deck: LessonSlideDeck,
): SlideBackground | undefined {
  if (slide.background?.mode === "none") return undefined;
  if (slide.background?.src) return slide.background;
  if (deck.defaultBackground?.mode === "none") return undefined;
  if (deck.defaultBackground?.src) return deck.defaultBackground;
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
    <div className="space-y-2">
      <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border-3 border-dashed border-primary/50 bg-card shadow-inner">
        <div
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center font-display text-[110px] font-extrabold text-primary/15"
          aria-hidden
        >
          {target}
        </div>
        <canvas
          ref={canvasRef}
          width={360}
          height={190}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="relative z-10 h-[175px] w-full touch-none cursor-crosshair"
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
            className={`flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-bold ${
              penColor === col ? "border-foreground bg-muted" : "border-border bg-card"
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
          className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-bold disabled:opacity-50"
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
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
        <span>
          খুঁজে বের করো:{" "}
          <span className="rounded-lg bg-primary px-2.5 py-0.5 text-lg text-primary-foreground">
            {targetChar}
          </span>
        </span>
        <span className="text-primary">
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
              className={`tile flex h-12 items-center justify-center font-display text-2xl font-extrabold transition ${
                isFound
                  ? "border-primary bg-primary text-primary-foreground"
                  : isWrong
                    ? "border-destructive bg-destructive/20 text-destructive"
                    : "bg-card"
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
            className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-semibold"
          >
            <RotateCcw className="h-3 w-3" /> আবার খেলো
          </button>
        </div>
      )}
    </div>
  );
}

function StyledTextBox({ text, box }: { text: string; box: SlideTextBoxStyle }) {
  const bg = box.backgroundColor || "#fef3c7";
  const fg = box.textColor || "#78350f";
  const border = box.borderColor || "#f59e0b";
  const fontSize = box.fontSize ?? 30;
  const widthPercent = box.widthPercent ?? 100;
  const paddingPx = box.paddingPx ?? 26;
  const textAlign = box.textAlign ?? "center";
  const fontWeight = box.fontWeight === "normal" ? 500 : box.fontWeight === "bold" ? 700 : 800;

  return (
    <div className="flex w-full justify-center">
      <button
        type="button"
        onClick={() => speak(text)}
        title="শুনতে চাপ দিন"
        className="rounded-3xl border-3 shadow-pop transition hover:scale-[1.01]"
        style={{
          backgroundColor: bg,
          color: fg,
          borderColor: border,
          fontSize: `${fontSize}px`,
          lineHeight: 1.45,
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

function SlideBody({ slide, deck }: { slide: SlideItem; deck: LessonSlideDeck }) {
  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);

  useEffect(() => {
    setActiveCard(null);
    setSelectedOpt(null);
  }, [slide.slideNumber, slide.stage]);

  // Combine slide.media.images with legacy slide.imageUrl cleanly without duplication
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

  const stageIconPath = slide.stageIcon || getDefaultStageIcon(slide.stage);

  return (
    <div className="flex h-full flex-col justify-between gap-4">
      {/* Slide Top Header inside 16:9 Canvas */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-3">
        <div className="flex items-start gap-3">
          {stageIconPath && (
            <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-card/90 p-1.5 shadow-sm sm:flex">
              <IconImage
                imagePath={stageIconPath}
                alt={slide.stageLabel}
                fallbackLabel={slide.emoji || slide.stageLabel}
                className="h-full w-full object-contain"
              />
            </div>
          )}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-0.5 text-xs font-extrabold text-accent-foreground">
                <span>{slide.emoji || "✨"}</span>
                <span>{slide.stageLabel}</span>
              </span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-bold text-muted-foreground">
                স্লাইড {toBn(slide.slideNumber)}
              </span>
            </div>
            <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
              {slide.title}
            </h2>
            {slide.subtitle && slide.stage !== "declaration" && (
              <p className="text-sm font-semibold text-muted-foreground sm:text-base">
                {slide.subtitle}
              </p>
            )}
          </div>
        </div>
        {(slide.speechText || slide.body || slide.title) && (
          <Speak text={slide.speechText || slide.body || slide.title} />
        )}
      </div>

      {/* Main Content Area (16:9 aware side-by-side or stacked layout) */}
      <div
        className={`my-auto grid gap-4 ${
          hasSideImage || hasSideVideo ? "lg:grid-cols-[1.2fr_1fr] items-center" : "grid-cols-1"
        }`}
      >
        <div className="space-y-4">
          {/* Greeting / Thank You centered inside slide_background */}
          {(slide.stage === "greeting" || slide.stage === "thank_you") && (
            <div className="mx-auto flex w-full max-w-xl flex-col items-center justify-center gap-3 rounded-3xl border-2 border-primary/30 bg-card/95 p-3.5 text-center shadow-pop sm:p-5">
              {combinedImages.length === 0 && (
                <div className="aspect-video w-full max-w-[320px] overflow-hidden rounded-2xl border-2 border-primary/35 bg-card shadow-sm sm:max-w-[390px] lg:max-w-[440px]">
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
                <p className="max-w-lg text-sm font-bold leading-relaxed text-foreground sm:text-base">
                  {slide.body}
                </p>
              )}
            </div>
          )}

          {/* Combined Intro (Left: Teacher Intro, Right: Lesson Intro) */}
          {slide.stage === "intro" && (
            <div className="grid items-stretch gap-4 md:grid-cols-2">
              {/* Left Column: Teacher Intro */}
              <div className="flex flex-col justify-between space-y-3 rounded-2xl border-2 border-sky/50 bg-sky/15 p-4 shadow-sm">
                <div className="flex items-center gap-3 border-b border-border/60 pb-2.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-card p-1 shadow-sm">
                    <IconImage
                      imagePath="/allicon/people_icons/teacher.webp"
                      alt="শিক্ষক পরিচিতি"
                      fallbackLabel="👩‍🏫"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground">বাম অংশ</p>
                    <h3 className="font-display text-lg font-extrabold text-primary">
                      👩‍🏫 শিক্ষক পরিচিতি
                    </h3>
                  </div>
                </div>

                <div className="my-auto space-y-1.5">
                  {teacherName && (
                    <p className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
                      {teacherName}
                    </p>
                  )}
                  {teacherTitle && (
                    <p className="text-sm font-bold text-primary sm:text-base">{teacherTitle}</p>
                  )}
                  {schoolName && (
                    <p className="text-sm font-semibold text-muted-foreground">🏫 {schoolName}</p>
                  )}
                  {(slide.teacherBio || slide.body) && (
                    <p className="rounded-xl bg-card/85 p-2.5 text-xs font-medium leading-relaxed sm:text-sm">
                      {slide.teacherBio || slide.body}
                    </p>
                  )}
                </div>
              </div>

              {/* Right Column: Lesson Intro */}
              <div className="flex flex-col justify-between space-y-3 rounded-2xl border-2 border-primary/40 bg-primary/10 p-4 shadow-sm">
                <div className="flex items-center gap-3 border-b border-border/60 pb-2.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-card p-1 shadow-sm">
                    <IconImage
                      imagePath="/allicon/slidetitle_icons/icon-lesson-introduction.webp"
                      alt="পাঠ পরিচিতি"
                      fallbackLabel="📚"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground">ডান অংশ</p>
                    <h3 className="font-display text-lg font-extrabold text-primary">
                      📚 পাঠ পরিচিতি
                    </h3>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {clsName && (
                    <div className="rounded-xl border border-border bg-card/90 px-3 py-2">
                      <p className="text-[11px] font-semibold text-muted-foreground">শ্রেণি</p>
                      <p className="font-display text-sm font-bold sm:text-base">{clsName} শ্রেণি</p>
                    </div>
                  )}
                  {subjName && (
                    <div className="rounded-xl border border-border bg-card/90 px-3 py-2">
                      <p className="text-[11px] font-semibold text-muted-foreground">বিষয়</p>
                      <p className="font-display text-sm font-bold sm:text-base">{subjName}</p>
                    </div>
                  )}
                  {chapName && (
                    <div className="rounded-xl border border-border bg-card/90 px-3 py-2 sm:col-span-2">
                      <p className="text-[11px] font-semibold text-muted-foreground">অধ্যায় / পাঠ</p>
                      <p className="font-display text-sm font-bold sm:text-base">{chapName}</p>
                    </div>
                  )}
                  {perLabel && (
                    <div className="rounded-xl border border-border bg-card/90 px-3 py-2">
                      <p className="text-[11px] font-semibold text-muted-foreground">পিরিয়ড</p>
                      <p className="font-display text-sm font-bold sm:text-base">{perLabel}</p>
                    </div>
                  )}
                  {slide.textbookPage && (
                    <div className="rounded-xl border border-border bg-card/90 px-3 py-2">
                      <p className="text-[11px] font-semibold text-muted-foreground">পাঠ্যবই</p>
                      <p className="font-display text-sm font-bold sm:text-base">
                        📖 {slide.textbookPage}
                      </p>
                    </div>
                  )}
                </div>

                {(slide.lessonSummary || slide.subtitle) && (
                  <p className="rounded-xl bg-card/85 p-2.5 text-xs font-medium leading-relaxed sm:text-sm">
                    {slide.lessonSummary || slide.subtitle}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Teacher Intro */}
          {slide.stage === "teacher_intro" && (
            <div className="grid gap-4 sm:grid-cols-[auto_1fr] items-center rounded-2xl border-2 border-border bg-sky/25 p-5">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-card text-5xl shadow-pop">
                {slide.emoji || "👩‍🏫"}
              </div>
              <div className="space-y-1 text-center sm:text-left">
                {teacherName && (
                  <p className="font-display text-2xl font-extrabold">{teacherName}</p>
                )}
                {teacherTitle && <p className="font-semibold text-primary">{teacherTitle}</p>}
                {schoolName && (
                  <p className="text-sm font-semibold text-muted-foreground">🏫 {schoolName}</p>
                )}
                {slide.body && <p className="pt-1 text-sm sm:text-base">{slide.body}</p>}
              </div>
            </div>
          )}

          {/* Lesson Intro */}
          {slide.stage === "lesson_intro" && (
            <div className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {clsName && (
                  <div className="rounded-xl border-2 border-border bg-muted/50 p-3">
                    <p className="text-xs font-semibold text-muted-foreground">শ্রেণি</p>
                    <p className="font-display text-lg font-bold">{clsName} শ্রেণি</p>
                  </div>
                )}
                {subjName && (
                  <div className="rounded-xl border-2 border-border bg-muted/50 p-3">
                    <p className="text-xs font-semibold text-muted-foreground">বিষয়</p>
                    <p className="font-display text-lg font-bold">{subjName}</p>
                  </div>
                )}
                {chapName && (
                  <div className="rounded-xl border-2 border-border bg-muted/50 p-3">
                    <p className="text-xs font-semibold text-muted-foreground">অধ্যায় / পাঠ</p>
                    <p className="font-display text-lg font-bold">{chapName}</p>
                  </div>
                )}
                {perLabel && (
                  <div className="rounded-xl border-2 border-border bg-muted/50 p-3">
                    <p className="text-xs font-semibold text-muted-foreground">পিরিয়ড</p>
                    <p className="font-display text-lg font-bold">{perLabel}</p>
                  </div>
                )}
              </div>
              {slide.body && (
                <p className="rounded-xl bg-primary/10 p-3 text-sm font-medium sm:text-base">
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
                  className="tile flex cursor-pointer items-center justify-between gap-3 p-3 hover:border-primary/60"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {toBn(idx + 1)}
                    </span>
                    <span className="text-sm font-semibold leading-snug sm:text-base">{o}</span>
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
              className="mx-auto flex h-36 w-36 flex-col items-center justify-center rounded-3xl border-4 border-primary bg-primary/15 shadow-pop transition hover:scale-105"
            >
              <span className="font-display text-6xl font-extrabold text-primary">
                {slide.focusSymbol}
              </span>
              <span className="text-xs font-bold text-muted-foreground">শুনতে চাপ দাও 🔊</span>
            </button>
          )}

          {slide.stage === "declaration" &&
            (() => {
              const decl = parseDeclarationDisplay(slide, deck);
              const box = slide.textBoxStyle ?? DEFAULT_DECLARATION_TEXTBOX_STYLE;
              return (
                <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center space-y-4 py-1 text-center">
                  {/* Separate bold middle-aligned label text box */}
                  <div className="flex w-full justify-center">
                    <div className="inline-flex items-center justify-center rounded-2xl border-2 border-primary/50 bg-card/95 px-6 py-2.5 text-center font-display text-xl font-extrabold text-primary shadow-sm sm:text-2xl">
                      {decl.labelBox}
                    </div>
                  </div>

                  {/* Main lesson title inside large bold adjustable colored text box */}
                  <StyledTextBox text={decl.lessonTitle} box={box} />

                  {/* Smaller centered encouragement line underneath */}
                  <p className="max-w-2xl text-center text-sm font-semibold text-foreground/85 sm:text-base">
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
              className={`grid gap-3 ${slide.visuals.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}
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
                    className={`tile flex flex-col items-center gap-1.5 p-3.5 text-center ${
                      active ? "border-primary bg-primary/10" : ""
                    }`}
                  >
                    {v.imageUrl ? (
                      <IconImage
                        imagePath={v.imageUrl}
                        alt={v.label}
                        className="h-20 w-20 rounded-xl"
                      />
                    ) : (
                      <span className="text-4xl sm:text-5xl">{v.emoji}</span>
                    )}
                    <span className="font-display text-xl font-extrabold">{v.label}</span>
                    {v.caption && (
                      <span className="text-xs font-medium text-muted-foreground sm:text-sm">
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
            <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-secondary/50 bg-secondary/10 p-4 text-center">
              <span className="text-4xl">📖</span>
              <p className="rounded-full bg-secondary px-4 py-1.5 font-display text-lg font-extrabold text-secondary-foreground shadow-pop sm:text-xl">
                পাঠ্যবইয়ের {slide.textbookPage}
              </p>
            </div>
          )}

          {/* Word Building Cards */}
          {slide.words && slide.words.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {slide.words.map((w, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => speak(w.sentence ? `${w.word}। ${w.sentence}` : w.word)}
                  className="tile flex flex-col items-center gap-1.5 p-3.5 text-center hover:border-primary"
                >
                  <span className="text-3xl sm:text-4xl">{w.emoji}</span>
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {w.parts.map((p, pi) => (
                      <span key={pi} className="inline-flex items-center gap-1">
                        <span className="rounded-lg bg-sky/40 px-2 py-0.5 font-display text-base font-bold">
                          {p}
                        </span>
                        {pi < w.parts.length - 1 && (
                          <span className="text-muted-foreground">+</span>
                        )}
                      </span>
                    ))}
                  </div>
                  <p className="font-display text-xl font-extrabold text-primary">{w.word}</p>
                  {w.sentence && (
                    <p className="text-xs font-medium text-muted-foreground">{w.sentence}</p>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Questions */}
          {slide.questions && slide.questions.length > 0 && (
            <div className="rounded-2xl border-2 border-accent bg-accent/20 p-3.5 space-y-1.5">
              <p className="text-sm font-bold">🤔 শিক্ষার্থীদের জন্য প্রশ্ন:</p>
              <ul className="space-y-1 text-sm font-medium sm:text-base">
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
                  className="tile flex cursor-pointer items-center justify-between gap-3 p-3 hover:border-primary"
                >
                  <p className="font-display text-lg font-bold sm:text-xl">{line}</p>
                  <Speak text={line} size="sm" />
                </div>
              ))}
            </div>
          )}

          {/* Stroke Steps + Tracing Board (Works on practice, letter_writing, individual_work, evaluation) */}
          {(slide.traceTarget || (slide.strokeSteps && slide.strokeSteps.length > 0)) &&
            slide.stage !== "evaluation" && (
              <div
                className={`grid gap-4 ${
                  slide.strokeSteps && slide.strokeSteps.length > 0
                    ? "md:grid-cols-2"
                    : "grid-cols-1"
                } items-start`}
              >
                {slide.strokeSteps && slide.strokeSteps.length > 0 && (
                  <div className="space-y-2 rounded-2xl border-2 border-border bg-muted/40 p-3.5">
                    <p className="text-sm font-bold">✍️ লেখার নিয়ম:</p>
                    <ol className="space-y-1.5 text-xs font-semibold sm:text-sm">
                      {slide.strokeSteps.map((step, i) => (
                        <li key={i} className="rounded-xl bg-card p-2 shadow-sm">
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
            <div className="space-y-3">
              {slide.groups && slide.groups.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {slide.groups.map((g, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border-2 border-primary/40 bg-primary/10 p-3.5 space-y-1"
                    >
                      <p className="font-display text-lg font-extrabold">
                        {g.emoji || "👥"} {g.name}
                      </p>
                      <p className="text-xs font-medium sm:text-sm">{g.instruction}</p>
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
            <div className="space-y-3">
              {slide.evaluationPrompt && (
                <div className="rounded-2xl border-2 border-border bg-muted/40 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-lg font-bold sm:text-xl">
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
                            className={`tile p-2.5 font-display text-base font-bold sm:text-lg ${
                              picked
                                ? opt.correct
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-destructive bg-destructive/15 text-destructive"
                                : "bg-card"
                            }`}
                          >
                            {opt.label}
                            {picked && opt.correct && " ✓"}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              {slide.stage === "evaluation" && slide.traceTarget && (
                <div className="space-y-1.5">
                  <p className="text-center text-xs font-bold text-muted-foreground sm:text-sm">
                    একক লেখা যাচাই: নিজের মতো করে ‘{slide.traceTarget}’ লেখো
                  </p>
                  <TracingBoard target={slide.traceTarget} />
                </div>
              )}
            </div>
          )}

          {/* Homework */}
          {slide.homework && (
            <div className="rounded-2xl border-3 border-primary/50 bg-primary/10 p-4 space-y-1.5">
              <p className="flex items-center gap-2 font-display text-lg font-extrabold text-primary sm:text-xl">
                <CheckCircle2 className="h-5 w-5" /> বাড়ির কাজ
              </p>
              <p className="text-base font-bold leading-relaxed sm:text-lg">{slide.homework}</p>
            </div>
          )}

          {/* Media Images (top/center/grid when not side-positioned) */}
          {!hasSideImage && combinedImages.length > 0 && (
            <SlideImageGallery images={combinedImages} />
          )}

          {/* Media YouTube Video (when not right-positioned) */}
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
              <p className="rounded-xl bg-muted/50 p-3 text-sm font-medium leading-relaxed sm:text-base">
                {slide.body}
              </p>
            )}
        </div>

        {/* Right/Left Side Media Column on Widescreen 16:9 */}
        {(hasSideImage || hasSideVideo) && (
          <div
            className={`space-y-3 ${
              combinedImages[0]?.position === "left" ? "lg:order-first" : ""
            }`}
          >
            {hasSideImage && <SlideImageGallery images={combinedImages} />}
            {hasSideVideo && video && <SlideVideoEmbed video={video} />}
          </div>
        )}
      </div>
    </div>
  );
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
  const containerRef = useRef<HTMLDivElement | null>(null);

  const slides = deck.slides;
  const total = slides.length;
  const safeIndex = Math.min(index, Math.max(0, total - 1));
  const current = slides[safeIndex];

  useEffect(() => {
    setIndex(0);
  }, [deck]);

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") setIndex((i) => Math.min(total - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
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
  }, [total]);

  if (!current) return null;

  const currentStep = getStagePreset(current.stage).stepNumber;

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
              ধাপ {toBn(currentStep)} / ১৬ · স্লাইড {toBn(safeIndex + 1)} / {toBn(total)} · ১৬:৯
              ওয়াইডস্ক্রিন
            </p>
            {!compact && (
              <h1 className="font-display text-lg font-extrabold sm:text-xl">{deck.title}</h1>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
        <SlideBody slide={current} deck={deck} />
      </SlideCanvas>

      {/* Bottom Controls */}
      {(!fullscreen || !hideControls) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={safeIndex === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-2 text-sm font-bold shadow-pop disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> আগের স্লাইড
          </button>

          <div className="flex flex-wrap justify-center gap-1">
            {slides.map((s, idx) => (
              <button
                key={idx}
                type="button"
                title={`স্লাইড ${toBn(idx + 1)}: ${s.stageLabel}`}
                onClick={() => setIndex(idx)}
                className={`h-7 min-w-7 rounded-full px-2 text-xs font-extrabold transition ${
                  idx === safeIndex
                    ? "bg-primary text-primary-foreground shadow-pop"
                    : "border border-border bg-card text-muted-foreground hover:border-primary"
                }`}
              >
                {toBn(idx + 1)}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={safeIndex === total - 1}
            onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-pop-primary disabled:opacity-40"
          >
            পরের স্লাইড <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
