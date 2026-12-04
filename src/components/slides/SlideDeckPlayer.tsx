import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import { Speak } from "@/components/play/ui";
import { IconImage } from "@/components/IconImage";
import { speak } from "@/lib/speech";
import { toBn } from "@/lib/assessment-data";
import type { LessonSlideDeck, SlideItem } from "@/lib/slide-schema";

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
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center font-display text-[130px] font-extrabold text-primary/15"
          aria-hidden
        >
          {target}
        </div>
        <canvas
          ref={canvasRef}
          width={360}
          height={220}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="relative z-10 h-[210px] w-full touch-none cursor-crosshair"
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
    <div className="space-y-3">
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
              className={`tile flex h-14 items-center justify-center font-display text-2xl font-extrabold transition ${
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

function SlideBody({ slide }: { slide: SlideItem }) {
  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);

  useEffect(() => {
    setActiveCard(null);
    setSelectedOpt(null);
  }, [slide.slideNumber, slide.stage]);

  return (
    <div className="space-y-5">
      {/* Header inside slide */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-accent-foreground">
            <span>{slide.emoji || "✨"}</span>
            <span>{slide.stageLabel}</span>
          </span>
          <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p className="text-base font-semibold text-muted-foreground">{slide.subtitle}</p>
          )}
        </div>
        {(slide.speechText || slide.body || slide.title) && (
          <Speak text={slide.speechText || slide.body || slide.title} />
        )}
      </div>

      {/* Optional image */}
      {slide.imageUrl && (
        <div className="overflow-hidden rounded-2xl border-2 border-border bg-muted/30">
          <IconImage
            imagePath={slide.imageUrl}
            alt={slide.title}
            className="mx-auto max-h-64 w-full"
          />
        </div>
      )}

      {/* Stage 1: Greeting */}
      {slide.stage === "greeting" && (
        <div className="rounded-2xl border-2 border-primary/30 bg-primary/10 p-6 text-center space-y-3">
          <div className="animate-bob text-6xl">{slide.emoji || "🌺"}</div>
          <p className="text-xl font-bold leading-relaxed">{slide.body}</p>
        </div>
      )}

      {/* Stage 2a: Teacher Intro */}
      {slide.stage === "teacher_intro" && (
        <div className="grid gap-4 sm:grid-cols-[auto_1fr] items-center rounded-2xl border-2 border-border bg-sky/25 p-5">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-2xl bg-card text-5xl shadow-pop">
            {slide.emoji || "👩‍🏫"}
          </div>
          <div className="space-y-1.5 text-center sm:text-left">
            {slide.teacherName && (
              <p className="font-display text-2xl font-extrabold">{slide.teacherName}</p>
            )}
            {slide.teacherTitle && (
              <p className="font-semibold text-primary">{slide.teacherTitle}</p>
            )}
            {slide.schoolName && (
              <p className="text-sm font-semibold text-muted-foreground">🏫 {slide.schoolName}</p>
            )}
            {slide.body && <p className="pt-1 text-base">{slide.body}</p>}
          </div>
        </div>
      )}

      {/* Stage 2b: Lesson Intro */}
      {slide.stage === "lesson_intro" && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {slide.className && (
              <div className="rounded-xl border-2 border-border bg-muted/50 p-3">
                <p className="text-xs font-semibold text-muted-foreground">শ্রেণি</p>
                <p className="font-display text-lg font-bold">{slide.className} শ্রেণি</p>
              </div>
            )}
            {slide.subjectName && (
              <div className="rounded-xl border-2 border-border bg-muted/50 p-3">
                <p className="text-xs font-semibold text-muted-foreground">বিষয়</p>
                <p className="font-display text-lg font-bold">{slide.subjectName}</p>
              </div>
            )}
            {slide.chapterName && (
              <div className="rounded-xl border-2 border-border bg-muted/50 p-3">
                <p className="text-xs font-semibold text-muted-foreground">অধ্যায় / পাঠ</p>
                <p className="font-display text-lg font-bold">{slide.chapterName}</p>
              </div>
            )}
            {slide.periodLabel && (
              <div className="rounded-xl border-2 border-border bg-muted/50 p-3">
                <p className="text-xs font-semibold text-muted-foreground">পিরিয়ড</p>
                <p className="font-display text-lg font-bold">{slide.periodLabel}</p>
              </div>
            )}
          </div>
          {slide.body && <p className="rounded-xl bg-primary/10 p-3 font-medium">{slide.body}</p>}
        </div>
      )}

      {/* Stage 3: Learning Outcomes */}
      {slide.stage === "outcomes" && slide.outcomes && (
        <ul className="space-y-2.5">
          {slide.outcomes.map((o, idx) => (
            <li
              key={idx}
              onClick={() => speak(o)}
              className="tile flex cursor-pointer items-center justify-between gap-3 p-3.5 hover:border-primary/60"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {toBn(idx + 1)}
                </span>
                <span className="text-base font-semibold leading-snug">{o}</span>
              </div>
              <Speak text={o} size="sm" />
            </li>
          ))}
        </ul>
      )}

      {/* Stage 4 & 6 (Warmup, Listen, Speak): Visual Cards */}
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
                className={`tile flex flex-col items-center gap-2 p-4 text-center ${
                  active ? "border-primary bg-primary/10" : ""
                }`}
              >
                {v.imageUrl ? (
                  <IconImage
                    imagePath={v.imageUrl}
                    alt={v.label}
                    className="h-24 w-24 rounded-xl"
                  />
                ) : (
                  <span className="text-5xl">{v.emoji}</span>
                )}
                <span className="font-display text-2xl font-extrabold">{v.label}</span>
                {v.caption && (
                  <span className="text-sm font-medium text-muted-foreground">{v.caption}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {slide.questions && slide.questions.length > 0 && (
        <div className="rounded-2xl border-2 border-accent bg-accent/20 p-4 space-y-2">
          <p className="font-bold">🤔 শিক্ষার্থীদের জন্য প্রশ্ন:</p>
          <ul className="space-y-1.5 text-base font-medium">
            {slide.questions.map((q, i) => (
              <li key={i} className="flex items-center justify-between gap-2">
                <span>• {q}</span>
                <Speak text={q} size="sm" />
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Stage 5: Declaration */}
      {slide.stage === "declaration" && slide.focusSymbol && (
        <button
          type="button"
          onClick={() => speak(slide.focusSymbol!)}
          className="mx-auto flex h-40 w-40 flex-col items-center justify-center rounded-3xl border-4 border-primary bg-primary/15 shadow-pop transition hover:scale-105"
        >
          <span className="font-display text-7xl font-extrabold text-primary">
            {slide.focusSymbol}
          </span>
          <span className="text-xs font-bold text-muted-foreground">শুনতে চাপ দাও 🔊</span>
        </button>
      )}

      {/* Stage 6: Word Building (Slide 9) */}
      {slide.words && slide.words.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {slide.words.map((w, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => speak(w.sentence ? `${w.word}। ${w.sentence}` : w.word)}
              className="tile flex flex-col items-center gap-2 p-4 text-center hover:border-primary"
            >
              <span className="text-4xl">{w.emoji}</span>
              <div className="flex flex-wrap items-center justify-center gap-1">
                {w.parts.map((p, pi) => (
                  <span key={pi} className="inline-flex items-center gap-1">
                    <span className="rounded-lg bg-sky/40 px-2 py-0.5 font-display text-lg font-bold">
                      {p}
                    </span>
                    {pi < w.parts.length - 1 && <span className="text-muted-foreground">+</span>}
                  </span>
                ))}
              </div>
              <p className="font-display text-2xl font-extrabold text-primary">{w.word}</p>
              {w.sentence && (
                <p className="text-xs font-medium text-muted-foreground">{w.sentence}</p>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Stage 6: Letter Writing (Slide 10) */}
      {slide.stage === "letter_writing" && (
        <div className="grid gap-4 md:grid-cols-2 items-start">
          {slide.strokeSteps && slide.strokeSteps.length > 0 && (
            <div className="space-y-2 rounded-2xl border-2 border-border bg-muted/40 p-4">
              <p className="font-bold">✍️ লেখার নিয়ম:</p>
              <ol className="space-y-2 text-sm font-semibold">
                {slide.strokeSteps.map((step, i) => (
                  <li key={i} className="rounded-xl bg-card p-2.5 shadow-sm">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}
          <TracingBoard target={slide.traceTarget || slide.focusSymbol || "ক"} />
        </div>
      )}

      {/* Stage 7: Textbook Open (Slide 11) */}
      {slide.stage === "textbook_open" && slide.textbookPage && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-3 border-secondary/50 bg-secondary/10 p-6 text-center">
          <div className="text-6xl">📖</div>
          <p className="rounded-full bg-secondary px-5 py-2 font-display text-2xl font-extrabold text-secondary-foreground shadow-pop">
            পাঠ্যবইয়ের {slide.textbookPage}
          </p>
        </div>
      )}

      {/* Stage 7: Loud Reading (Slide 12) */}
      {slide.readingLines && slide.readingLines.length > 0 && (
        <div className="space-y-2.5">
          {slide.readingLines.map((line, i) => (
            <div
              key={i}
              onClick={() => speak(line)}
              className="tile flex cursor-pointer items-center justify-between gap-3 p-4 hover:border-primary"
            >
              <p className="font-display text-xl font-bold">{line}</p>
              <Speak text={line} size="sm" />
            </div>
          ))}
        </div>
      )}

      {/* Stage 8: Group Work (Slide 13) */}
      {slide.stage === "group_work" && (
        <div className="space-y-4">
          {slide.groups && slide.groups.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {slide.groups.map((g, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border-2 border-primary/40 bg-primary/10 p-4 space-y-1"
                >
                  <p className="font-display text-xl font-extrabold">
                    {g.emoji || "👥"} {g.name}
                  </p>
                  <p className="text-sm font-medium">{g.instruction}</p>
                </div>
              ))}
            </div>
          )}
          {slide.targetChar && slide.gridChars && slide.gridChars.length > 0 && (
            <GroupLetterFinder targetChar={slide.targetChar} gridChars={slide.gridChars} />
          )}
        </div>
      )}

      {/* Stage 9: Evaluation (Slide 14) */}
      {slide.stage === "evaluation" && (
        <div className="space-y-4">
          {slide.evaluationPrompt && (
            <div className="rounded-2xl border-2 border-border bg-muted/40 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-xl font-bold">{slide.evaluationPrompt}</p>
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
                        className={`tile p-3 font-display text-lg font-bold ${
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
          {slide.traceTarget && (
            <div className="space-y-2">
              <p className="text-center text-sm font-bold text-muted-foreground">
                একক লেখা যাচাই: নিজের মতো করে ‘{slide.traceTarget}’ লেখো
              </p>
              <TracingBoard target={slide.traceTarget} />
            </div>
          )}
        </div>
      )}

      {/* Stage 10: Homework & Closing (Slide 15) */}
      {slide.stage === "homework" && slide.homework && (
        <div className="rounded-2xl border-3 border-primary/50 bg-primary/10 p-5 space-y-2">
          <p className="flex items-center gap-2 font-display text-xl font-extrabold text-primary">
            <CheckCircle2 className="h-6 w-6" /> বাড়ির কাজ
          </p>
          <p className="text-lg font-bold leading-relaxed">{slide.homework}</p>
        </div>
      )}

      {/* Generic body fallback for stages that also carry extra notes */}
      {slide.body &&
        slide.stage !== "greeting" &&
        slide.stage !== "teacher_intro" &&
        slide.stage !== "lesson_intro" && (
          <p className="rounded-xl bg-muted/50 p-3 text-base font-medium leading-relaxed">
            {slide.body}
          </p>
        )}
    </div>
  );
}

export function SlideDeckPlayer({
  deck,
  compact = false,
}: {
  deck: LessonSlideDeck;
  compact?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const slides = deck.slides;
  const total = slides.length;
  const safeIndex = Math.min(index, Math.max(0, total - 1));
  const current = slides[safeIndex];

  useEffect(() => {
    setIndex(0);
  }, [deck]);

  useEffect(() => {
    const onFsChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") setIndex((i) => Math.min(total - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [total]);

  const toggleFs = async () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    } else {
      await containerRef.current.requestFullscreen?.().catch(() => {});
    }
  };

  if (!current) return null;

  return (
    <div
      ref={containerRef}
      className={`space-y-4 ${
        fullscreen ? "flex h-screen flex-col justify-between overflow-y-auto bg-background p-6" : ""
      }`}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-muted-foreground">
            ধাপ {toBn(current.stepNumber)} / {toBn(10)} · স্লাইড {toBn(safeIndex + 1)} /{" "}
            {toBn(total)}
          </p>
          {!compact && <h1 className="font-display text-xl font-extrabold">{deck.title}</h1>}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleFs}
            className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-xs font-bold shadow-pop"
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            {fullscreen ? "সাধারণ স্ক্রিন" : "পূর্ণ স্ক্রিন"}
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-3 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${((safeIndex + 1) / total) * 100}%` }}
        />
      </div>

      {/* Main Slide Card */}
      <div className="card-play min-h-[340px] p-5 sm:p-7">
        <SlideBody slide={current} />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={safeIndex === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-2 font-bold shadow-pop disabled:opacity-40"
        >
          <ChevronLeft className="h-5 w-5" /> আগের স্লাইড
        </button>

        {/* Slide quick jump pills */}
        <div className="flex flex-wrap justify-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={idx}
              type="button"
              title={s.stageLabel}
              onClick={() => setIndex(idx)}
              className={`h-8 min-w-8 rounded-full px-2 text-xs font-extrabold transition ${
                idx === safeIndex
                  ? "bg-primary text-primary-foreground shadow-pop"
                  : "bg-card text-muted-foreground border border-border hover:border-primary"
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
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground shadow-pop-primary disabled:opacity-40"
        >
          পরের স্লাইড <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
