import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  GripVertical,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
} from "lucide-react";
import { CaIcon } from "@/components/continuous-assessment/CaIcon";
import { CaInteractiveStage } from "@/components/continuous-assessment/CaInteractiveStage";
import { Speak } from "@/components/play/ui";
import { toBn } from "@/lib/assessment-data";
import {
  clampCaMark,
  formatCaMarkBn,
  scoreCaFill,
  scoreCaMatching,
  scoreCaMcq,
  scoreCaTrueFalse,
  type CaItemKey,
  type CaItemSubmission,
  type CaLessonConfig,
  type CaRubricScheme,
  type CaSlideDescriptor,
} from "@/lib/continuous-assessment";

export type CaSlidePlayerProps = {
  rubric: CaRubricScheme;
  config: CaLessonConfig;
  slides: CaSlideDescriptor[];
  activeSlideIdx: number;
  onChangeSlideIdx: (idx: number) => void;
  onClose?: () => void;
  submissions: Partial<Record<CaItemKey, CaItemSubmission>>;
  viewerIsStaff: boolean;
  onSubmitItem: (payload: {
    itemOrder: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
    itemKey: CaItemKey;
    score: number | null;
    autoScore: number | null;
    maxMarks: number;
    pending: boolean;
    studentAnswer: unknown;
    manualOverride?: boolean;
    teacherNote?: string;
  }) => Promise<void>;
  savingKey: CaItemKey | null;
};

export function CaSlidePlayer({
  config,
  slides,
  activeSlideIdx,
  onChangeSlideIdx,
  onClose,
  submissions,
  viewerIsStaff,
  onSubmitItem,
  savingKey,
}: CaSlidePlayerProps) {
  const safeIdx = Math.max(0, Math.min(slides.length - 1, activeSlideIdx));
  const slide = slides[safeIdx]!;
  const itemSpec = slide.itemSpec;
  const sub = submissions[itemSpec.key];

  // Persistent draft states across slide transitions
  const [mcqDraft, setMcqDraft] = useState<(0 | 1 | null)[]>(() => {
    const prev = submissions.mcq?.studentAnswer;
    return Array.isArray(prev)
      ? config.mcq.map((_, i) => (prev[i] === 0 || prev[i] === 1 ? prev[i] : null))
      : config.mcq.map(() => null);
  });
  const [fillDraft, setFillDraft] = useState<(string | null)[]>(() => {
    const prev = submissions.fill_blanks?.studentAnswer;
    return Array.isArray(prev)
      ? config.fill.items.map((_, i) => (typeof prev[i] === "string" ? prev[i] : null))
      : config.fill.items.map(() => null);
  });
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [tfDraft, setTfDraft] = useState<("শুদ্ধ" | "অশুদ্ধ" | null)[]>(() => {
    const prev = submissions.true_false?.studentAnswer;
    return Array.isArray(prev)
      ? config.true_false.map((_, i) => (prev[i] === "শুদ্ধ" || prev[i] === "অশুদ্ধ" ? prev[i] : null))
      : config.true_false.map(() => null);
  });
  const [matchDraft, setMatchDraft] = useState<Record<string, string>>(() => {
    const prev = submissions.matching?.studentAnswer;
    return prev && typeof prev === "object" && !Array.isArray(prev)
      ? { ...(prev as Record<string, string>) }
      : {};
  });
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [shuffledRight] = useState(() => {
    const arr = [...config.matching];
    if (arr.length > 1) {
      return [...arr.slice(2), ...arr.slice(0, 2)];
    }
    return arr;
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [teacherAutoOverride, setTeacherAutoOverride] = useState<string>("");
  const [fullscreen, setFullscreen] = useState(false);
  const [hideControls, setHideControls] = useState(false);
  const [fsSupported, setFsSupported] = useState(true);
  const containerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setErrorMsg(null);
    setStatusNotice(null);
    const curSub = submissions[itemSpec.key];
    setTeacherAutoOverride(
      curSub?.score !== null && curSub?.score !== undefined ? String(curSub.score) : "",
    );
  }, [safeIdx, itemSpec.key, submissions]);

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
      if (e.key === "ArrowRight") {
        onChangeSlideIdx(Math.min(slides.length - 1, safeIdx + 1));
      } else if (e.key === "ArrowLeft") {
        onChangeSlideIdx(Math.max(0, safeIdx - 1));
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        void toggleFs();
      } else if (e.key === "Escape" && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onChangeSlideIdx, safeIdx, slides.length]);

  const progressPercent = Math.round(((safeIdx + 1) / slides.length) * 100);

  const handleSubmitMcq = async () => {
    setErrorMsg(null);
    setStatusNotice(null);
    if (mcqDraft.some((x) => x === null)) {
      setErrorMsg("অনুগ্রহ করে ৫টি বহুনির্বাচনী প্রশ্নের সবগুলোর উত্তর নির্বাচন করুন।");
      return;
    }
    const auto = scoreCaMcq(mcqDraft, config.mcq, itemSpec.maxMarks);
    await onSubmitItem({
      itemOrder: 5,
      itemKey: "mcq",
      score: auto,
      autoScore: auto,
      maxMarks: itemSpec.maxMarks,
      pending: false,
      studentAnswer: mcqDraft,
    });
    setStatusNotice(
      `বহুনির্বাচনী মূল্যায়ন সম্পন্ন! প্রাপ্ত নম্বর: ${formatCaMarkBn(auto)}/${formatCaMarkBn(itemSpec.maxMarks)}`,
    );
  };

  const handleSubmitFill = async () => {
    setErrorMsg(null);
    setStatusNotice(null);
    if (fillDraft.some((x) => !x)) {
      setErrorMsg("অনুগ্রহ করে সবকটি (৫টি) শূন্যস্থান পূরণ করুন।");
      return;
    }
    const auto = scoreCaFill(fillDraft, config.fill.items, itemSpec.maxMarks);
    await onSubmitItem({
      itemOrder: 6,
      itemKey: "fill_blanks",
      score: auto,
      autoScore: auto,
      maxMarks: itemSpec.maxMarks,
      pending: false,
      studentAnswer: fillDraft,
    });
    setStatusNotice(
      `শূন্যস্থান পূরণ সম্পন্ন! প্রাপ্ত নম্বর: ${formatCaMarkBn(auto)}/${formatCaMarkBn(itemSpec.maxMarks)}`,
    );
  };

  const handleSubmitTrueFalse = async () => {
    setErrorMsg(null);
    setStatusNotice(null);
    if (tfDraft.some((x) => !x)) {
      setErrorMsg("অনুগ্রহ করে ৫টি বাক্যের সবগুলোর শুদ্ধ/অশুদ্ধ নির্বাচন করুন।");
      return;
    }
    const auto = scoreCaTrueFalse(tfDraft, config.true_false, itemSpec.maxMarks);
    await onSubmitItem({
      itemOrder: 7,
      itemKey: "true_false",
      score: auto,
      autoScore: auto,
      maxMarks: itemSpec.maxMarks,
      pending: false,
      studentAnswer: tfDraft,
    });
    setStatusNotice(
      `শুদ্ধ/অশুদ্ধ সম্পন্ন! প্রাপ্ত নম্বর: ${formatCaMarkBn(auto)}/${formatCaMarkBn(itemSpec.maxMarks)}`,
    );
  };

  const handleSubmitMatching = async () => {
    setErrorMsg(null);
    setStatusNotice(null);
    if (Object.keys(matchDraft).length < config.matching.length) {
      setErrorMsg("অনুগ্রহ করে প্রথম কলামের ৫টি বাক্যাংশেরই সঠিক মিল নির্বাচন করুন।");
      return;
    }
    const auto = scoreCaMatching(matchDraft, config.matching, itemSpec.maxMarks);
    await onSubmitItem({
      itemOrder: 8,
      itemKey: "matching",
      score: auto,
      autoScore: auto,
      maxMarks: itemSpec.maxMarks,
      pending: false,
      studentAnswer: matchDraft,
    });
    setStatusNotice(
      `মিলকরণ সম্পন্ন! প্রাপ্ত নম্বর: ${formatCaMarkBn(auto)}/${formatCaMarkBn(itemSpec.maxMarks)}`,
    );
  };

  const handleTeacherOverrideSubmit = async () => {
    setErrorMsg(null);
    setStatusNotice(null);
    const checked = clampCaMark(Number(teacherAutoOverride), itemSpec.maxMarks);
    if (!checked.ok) {
      setErrorMsg(checked.error);
      return;
    }
    await onSubmitItem({
      itemOrder: itemSpec.order,
      itemKey: itemSpec.key,
      score: checked.value,
      autoScore: sub?.autoScore ?? null,
      maxMarks: itemSpec.maxMarks,
      pending: false,
      studentAnswer: sub?.studentAnswer ?? null,
      manualOverride: true,
    });
    setStatusNotice(
      `শিক্ষক সংশোধিত নম্বর (${formatCaMarkBn(checked.value)}/${formatCaMarkBn(itemSpec.maxMarks)}) সংরক্ষিত হয়েছে ✓`,
    );
  };

  const wordBankItems = useMemo(() => {
    const used = new Set(fillDraft.filter(Boolean) as string[]);
    return config.fill.wordBank.map((w) => ({ word: w, used: used.has(w) }));
  }, [config.fill.wordBank, fillDraft]);

  const placedRightIdsSet = useMemo(() => new Set(Object.values(matchDraft)), [matchDraft]);
  const rightPairById = useMemo(
    () => new Map(config.matching.map((p) => [p.id, p])),
    [config.matching],
  );

  const isBusy = savingKey === itemSpec.key;
  const isGraded = Boolean(sub && !sub.pending && sub.score !== null);

  const speechLine =
    slide.kind === "written"
      ? `${config[slide.itemKey].workTitle}। ${config[slide.itemKey].instruction}`
      : slide.kind === "mcq_question"
        ? config.mcq[slide.questionIndex]?.question || ""
        : slide.kind === "true_false_question"
          ? config.true_false[slide.questionIndex]?.statement || ""
          : slide.kind === "fill_blanks"
            ? "উপরের শব্দভাণ্ডার থেকে সঠিক শব্দ বেছে শূন্যস্থান পূরণ করো।"
            : "প্রথম কলামের বাক্যাংশের সাথে তৃতীয় কলামের সঠিক অংশ মিলিয়ে দ্বিতীয় কলামে বসাও।";

  return (
    <section
      ref={containerRef}
      className={`space-y-4 ${
        fullscreen
          ? "flex h-screen w-screen flex-col justify-between overflow-y-auto bg-background p-3 sm:p-5"
          : ""
      }`}
    >
      {/* Top Progress Bar & Slide Index (outside the slide stage) */}
      {(!fullscreen || !hideControls) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-border bg-card px-4 py-3 shadow-sm">
          <div className="flex items-center gap-3">
            <CaIcon iconKey={itemSpec.icon} size={48} />
            <div>
              <p className="text-xs font-semibold text-muted-foreground">
                {itemSpec.componentTitle} · পূর্ণমান {formatCaMarkBn(itemSpec.maxMarks)}
              </p>
              <h3 className="font-display text-lg font-extrabold sm:text-xl">
                {itemSpec.title}
                {slide.kind === "mcq_question" && ` — প্রশ্ন ${toBn(slide.questionIndex + 1)}/৫`}
                {slide.kind === "true_false_question" &&
                  ` — বাক্য ${toBn(slide.questionIndex + 1)}/৫`}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="text-right tabular-nums">
              <p className="text-xs font-bold text-primary">
                স্লাইড {toBn(safeIdx + 1)} / {toBn(slides.length)}
              </p>
              <div className="mt-1 h-2.5 w-24 overflow-hidden rounded-full bg-muted sm:w-32">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
            {fullscreen && (
              <button
                type="button"
                onClick={() => setHideControls(true)}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-muted px-3 text-xs font-bold hover:bg-muted/80"
              >
                <EyeOff className="h-4 w-4" /> কন্ট্রোল লুকান
              </button>
            )}
            <button
              type="button"
              onClick={() => void toggleFs()}
              disabled={!fsSupported && !fullscreen}
              title="পূর্ণ স্ক্রিন (কীবোর্ড: F)"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-[#FFFBEB] px-3 text-xs font-bold text-[#0F172A] shadow-sm transition hover:bg-amber-100 disabled:opacity-50"
            >
              {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              {fullscreen ? "সাধারণ স্ক্রিন (Esc)" : "পূর্ণ স্ক্রিন (F)"}
            </button>
            {onClose && (
              <button
                type="button"
                onClick={() => {
                  if (document.fullscreenElement) {
                    void document.exitFullscreen().catch(() => {});
                  }
                  onClose();
                }}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-muted px-3 text-xs font-bold hover:bg-muted/80"
              >
                <X className="h-4 w-4" /> তালিকা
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
            className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white/90 px-3 py-1 text-xs font-bold text-[#0F172A] shadow-sm backdrop-blur"
          >
            <Eye className="h-3.5 w-3.5" /> কন্ট্রোল দেখান
          </button>
        </div>
      )}

      {/* Unified Strict 16:9 Slide Stage with Universal slide_background.png & 1cm Inner Safe Margin */}
      <div
        className={`ca-slide-stage rounded-3xl border-2 border-slate-300 shadow-pop ${
          fullscreen
            ? hideControls
              ? "max-w-[min(96vw,calc((100vh-3.5rem)*16/9))]! border-primary/50"
              : "max-w-[min(96vw,calc((100vh-7.5rem)*16/9))]! border-primary/50"
            : ""
        }`}
      >
        <div className="flex h-full w-full flex-col justify-between gap-2 overflow-hidden">
          {/* High-Contrast Slide Header Strip */}
          <div className="flex flex-none flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 px-3.5 py-2 text-[#0F172A] shadow-sm">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <CaIcon iconKey={itemSpec.icon} size={48} />
              {slide.kind === "written" ? (
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h4 className="truncate font-display text-[clamp(0.98rem,1.45vw,1.28rem)] leading-tight font-bold text-[#0F172A]">
                    {config[slide.itemKey].workTitle}
                  </h4>
                  <p className="truncate text-[clamp(0.72rem,0.92vw,0.85rem)] font-semibold text-slate-800">
                    বই/সহায়িকা: {config[slide.itemKey].bookName} · অধ্যায়: {config.chapterName},
                    নির্দিষ্ট পৃষ্ঠা নম্বর: {config[slide.itemKey].pageNumber}।
                  </p>
                  <p className="line-clamp-1 text-[clamp(0.72rem,0.9vw,0.84rem)] font-medium text-slate-700">
                    <span className="font-bold text-[#0F172A]">মূল্যায়নের ধাপ / নির্দেশনা:</span>{" "}
                    {config[slide.itemKey].instruction}
                  </p>
                </div>
              ) : (
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate text-[clamp(0.72rem,0.92vw,0.86rem)] font-semibold text-slate-700">
                    {config.className} শ্রেণি · {config.subjectName} · {config.lessonTitle}
                  </p>
                  <h4 className="truncate font-display text-[clamp(1rem,1.5vw,1.35rem)] leading-tight font-bold text-[#0F172A]">
                    {itemSpec.title} (সর্বোচ্চ নম্বর: {formatCaMarkBn(itemSpec.maxMarks)})
                  </h4>
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {sub && (
                <span
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[clamp(0.72rem,0.92vw,0.84rem)] font-bold tabular-nums ${
                    sub.pending
                      ? "border-slate-300 bg-[#FFFBEB] text-[#0F172A]"
                      : "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                  }`}
                >
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${sub.pending ? "text-amber-700" : "text-[#15803D]"}`}
                  />
                  {sub.pending
                    ? "জমা হয়েছে"
                    : `প্রাপ্ত: ${formatCaMarkBn(sub.score ?? 0)}/${formatCaMarkBn(itemSpec.maxMarks)}`}
                </span>
              )}
              <Speak text={speechLine} size="sm" />
            </div>
          </div>

          {/* Slide Body — Strictly Bounded Inside 1cm Safe Padding (Zero Scroll) */}
          <div className="min-h-0 flex-1 overflow-hidden">
            {/* ITEMS 1-4: Interactive Stage OR High-Contrast Written Task Card */}
            {slide.kind === "written" &&
              (config[slide.itemKey].interactive ? (
                <CaInteractiveStage
                  subjectName={config.subjectName}
                  itemSpec={itemSpec}
                  wCfg={config[slide.itemKey]}
                  submission={sub}
                  isBusy={isBusy}
                  onSubmitScore={async ({ score, autoScore, studentAnswer }) => {
                    setErrorMsg(null);
                    await onSubmitItem({
                      itemOrder: itemSpec.order,
                      itemKey: slide.itemKey,
                      score,
                      autoScore,
                      maxMarks: itemSpec.maxMarks,
                      pending: false,
                      studentAnswer,
                    });
                  }}
                />
              ) : (
                <div className="flex h-full min-h-0 flex-col justify-center gap-3 overflow-hidden rounded-2xl border-2 border-slate-200/95 bg-white/96 p-5 text-[#0F172A] shadow-sm">
                  <h5 className="font-display text-[clamp(1.35rem,2.4vw,2rem)] leading-tight font-bold text-[#0F172A]">
                    {config[slide.itemKey].workTitle}
                  </h5>
                  <p className="text-[clamp(1rem,1.45vw,1.28rem)] leading-snug font-semibold text-[#0F172A]">
                    {config[slide.itemKey].instruction}
                  </p>
                  {config[slide.itemKey].prompts.length > 0 && (
                    <ul className="space-y-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-[clamp(0.92rem,1.25vw,1.12rem)] font-medium text-[#0F172A]">
                      {config[slide.itemKey].prompts.slice(0, 4).map((pr, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-bold text-[#0F172A]">•</span>
                          <span>{pr}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}

            {/* ITEM 5: MCQ (5 separate slides, 2 high-contrast options per question) */}
            {slide.kind === "mcq_question" &&
              (() => {
                const qIdx = slide.questionIndex;
                const q = config.mcq[qIdx]!;
                const picked = mcqDraft[qIdx];
                const answeredCount = mcqDraft.filter((x) => x !== null).length;

                return (
                  <div className="mx-auto flex h-full min-h-0 max-w-4xl flex-col justify-between gap-2.5 overflow-hidden">
                    <div className="flex flex-none flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/96 px-3.5 py-1.5 text-[clamp(0.78rem,1vw,0.92rem)] font-bold text-[#0F172A]">
                      <span>প্রশ্ন {toBn(qIdx + 1)} / ৫ (২টি বিকল্প থেকে সঠিক উত্তর বাছাই করো)</span>
                      <span className="tabular-nums">
                        উত্তর দেওয়া হয়েছে: {toBn(answeredCount)} / ৫ টি
                      </span>
                    </div>

                    <div className="flex min-h-0 flex-1 items-center rounded-2xl border-2 border-slate-200/95 bg-white/96 p-4 shadow-sm">
                      <p className="font-display text-[clamp(1.2rem,2.1vw,1.75rem)] leading-snug font-bold text-[#0F172A]">
                        {q.question}
                      </p>
                    </div>

                    <div className="grid flex-none gap-3 sm:grid-cols-2">
                      {q.options.map((optText, optIdx) => {
                        const isSelected = picked === optIdx;
                        const isCorrect = q.correctIndex === optIdx;
                        const optLabel = optIdx === 0 ? "ক" : "খ";
                        const cardColorCls = isGraded
                          ? isSelected && isCorrect
                            ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                            : isSelected && !isCorrect
                              ? "border-[#DC2626] bg-[#FEE2E2] text-[#0F172A]"
                              : isCorrect
                                ? "border-[#16A34A] bg-[#F0FDF4] text-[#0F172A] ring-2 ring-[#22C55E]/50"
                                : "border-slate-200 bg-white/96 text-[#0F172A]"
                          : isSelected
                            ? "border-slate-900 bg-[#FFFBEB] text-[#0F172A] ring-2 ring-slate-900/25"
                            : "border-slate-200/95 bg-white/96 text-[#0F172A] hover:border-slate-400 hover:bg-[#FFFBEB]";

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              setMcqDraft((prev) => {
                                const next = [...prev];
                                next[qIdx] = optIdx as 0 | 1;
                                return next;
                              });
                            }}
                            className={`flex min-h-[60px] items-center gap-3 rounded-2xl border-2 p-3.5 text-left shadow-sm transition ${cardColorCls}`}
                          >
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-display text-[clamp(0.95rem,1.25vw,1.15rem)] font-bold ${
                                isGraded && isSelected
                                  ? "border-slate-700 bg-white text-[#0F172A]"
                                  : isSelected
                                    ? "border-slate-800 bg-[#FDE68A] text-[#0F172A]"
                                    : "border-slate-300 bg-[#FFFBEB] text-[#0F172A]"
                              }`}
                            >
                              {optLabel}
                            </span>
                            <span className="flex-1 text-[clamp(0.98rem,1.4vw,1.22rem)] font-bold">
                              {optText}
                            </span>
                            {isGraded && isSelected && isCorrect && (
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />
                            )}
                            {isGraded && isSelected && !isCorrect && (
                              <X className="h-5 w-5 shrink-0 text-[#B91C1C]" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-none flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/96 px-3.5 py-1.5">
                      <span className="text-[clamp(0.75rem,0.95vw,0.88rem)] font-semibold text-slate-700">
                        স্লাইড পরিবর্তন করলেও আপনার উত্তর সংরক্ষিত থাকবে।
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || answeredCount < config.mcq.length}
                        onClick={() => void handleSubmitMcq()}
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border-2 border-[#0284C7] bg-[#E0F2FE] px-4 py-1.5 text-[clamp(0.82rem,1.05vw,0.95rem)] font-bold text-[#0F172A] shadow-sm transition hover:bg-[#BAE6FD] disabled:opacity-45"
                      >
                        {isBusy ? "হিসাব হচ্ছে…" : "বহুনির্বাচনী উত্তর জমা দিন"}
                      </button>
                    </div>
                  </div>
                );
              })()}

            {/* ITEM 6: Fill in the blanks (Word bank + compact 2-column 5 blanks inside 16:9) */}
            {slide.kind === "fill_blanks" && (
              <div className="flex h-full min-h-0 flex-col justify-between gap-2 overflow-hidden">
                <div className="flex-none rounded-2xl border-2 border-slate-200/95 bg-white/96 p-2.5 text-[#0F172A] shadow-sm">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[clamp(0.76rem,0.98vw,0.9rem)] font-bold text-[#0F172A]">
                      শব্দভাণ্ডার (শব্দে ক্লিক করে শূন্যস্থানে বসান অথবা টেনে এনে ছাড়ুন):
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFillDraft(config.fill.items.map(() => null));
                        setSelectedWord(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-[#F8FAFC] px-2.5 py-0.5 text-[clamp(0.72rem,0.92vw,0.85rem)] font-bold text-[#0F172A] hover:bg-slate-200"
                    >
                      <RotateCcw className="h-3 w-3" /> আবার সাজান
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {wordBankItems.map(({ word, used }) => {
                      const active = selectedWord === word;
                      return (
                        <button
                          key={word}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", word);
                            setSelectedWord(word);
                          }}
                          onClick={() => setSelectedWord(active ? null : word)}
                          className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl border-2 px-3 py-1 text-[clamp(0.84rem,1.15vw,1rem)] font-bold transition ${
                            active
                              ? "border-slate-900 bg-amber-100 text-[#0F172A] ring-2 ring-slate-900/20"
                              : used
                                ? "border-slate-200 bg-slate-100 text-slate-400"
                                : "border-slate-300 bg-[#FFFBEB] text-[#0F172A] hover:border-slate-500"
                          }`}
                        >
                          <GripVertical className="h-3.5 w-3.5 opacity-60" />
                          {word}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <ol className="grid min-h-0 flex-1 grid-cols-1 content-center gap-2 sm:grid-cols-2">
                  {config.fill.items.map((row, idx) => {
                    const placed = fillDraft[idx];
                    const isRowRight = isGraded && (placed || "").trim() === row.answer.trim();
                    const isRowWrong = isGraded && !isRowRight;
                    const assignWord = (w: string) => {
                      setFillDraft((prev) => {
                        const next = prev.map((x) => (x === w ? null : x));
                        next[idx] = w;
                        return next;
                      });
                      setSelectedWord(null);
                    };

                    return (
                      <li
                        key={row.id}
                        className={`flex flex-wrap items-center gap-1.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 px-3 py-1.5 text-[clamp(0.88rem,1.2vw,1.06rem)] font-bold text-[#0F172A] shadow-sm ${
                          idx === config.fill.items.length - 1 && config.fill.items.length % 2 === 1
                            ? "sm:col-span-2"
                            : ""
                        }`}
                      >
                        <span className="flex-none font-bold text-[#0F172A]">{row.before}</span>
                        <button
                          type="button"
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            const dropped = e.dataTransfer.getData("text/plain");
                            if (dropped) assignWord(dropped);
                          }}
                          onClick={() => {
                            if (selectedWord) {
                              assignWord(selectedWord);
                            } else if (placed) {
                              setFillDraft((prev) => {
                                const next = [...prev];
                                next[idx] = null;
                                return next;
                              });
                            }
                          }}
                          className={`min-h-[34px] min-w-[96px] rounded-xl border-2 px-2.5 py-0.5 text-center text-[clamp(0.86rem,1.15vw,1.02rem)] font-bold transition ${
                            isRowRight
                              ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                              : isRowWrong
                                ? "border-[#DC2626] bg-[#FEE2E2] text-[#0F172A]"
                                : placed
                                  ? "border-slate-900 bg-[#FFFBEB] text-[#0F172A]"
                                  : selectedWord
                                    ? "border-dashed border-slate-800 bg-amber-50 text-[#0F172A]"
                                    : "border-dashed border-slate-300 bg-[#FFFFFF] text-slate-600"
                          }`}
                        >
                          {placed || "শূন্যস্থান"}
                        </button>
                        <span>{row.after}</span>
                      </li>
                    );
                  })}
                </ol>

                <div className="flex flex-none items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={isBusy || fillDraft.some((x) => !x)}
                    onClick={() => void handleSubmitFill()}
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border-2 border-[#0284C7] bg-[#E0F2FE] px-4 py-1.5 text-[clamp(0.82rem,1.05vw,0.95rem)] font-bold text-[#0F172A] shadow-sm transition hover:bg-[#BAE6FD] disabled:opacity-45"
                  >
                    {isBusy ? "সংরক্ষণ হচ্ছে…" : "শূন্যস্থান উত্তর জমা দিন"}
                  </button>
                </div>
              </div>
            )}

            {/* ITEM 7: True / False (5 separate slides, crisp white cards + black text) */}
            {slide.kind === "true_false_question" &&
              (() => {
                const qIdx = slide.questionIndex;
                const row = config.true_false[qIdx]!;
                const picked = tfDraft[qIdx];
                const answeredCount = tfDraft.filter(Boolean).length;

                return (
                  <div className="mx-auto flex h-full min-h-0 max-w-4xl flex-col justify-between gap-2.5 overflow-hidden">
                    <div className="flex flex-none flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/96 px-3.5 py-1.5 text-[clamp(0.78rem,1vw,0.92rem)] font-bold text-[#0F172A]">
                      <span>বাক্য {toBn(qIdx + 1)} / ৫</span>
                      <span className="tabular-nums">
                        নির্বাচিত হয়েছে: {toBn(answeredCount)} / ৫ টি
                      </span>
                    </div>

                    <div className="flex min-h-0 flex-1 items-center rounded-2xl border-2 border-slate-200/95 bg-white/96 p-4 shadow-sm">
                      <p className="font-display text-[clamp(1.2rem,2.1vw,1.75rem)] leading-snug font-bold text-[#0F172A]">
                        {row.statement}
                      </p>
                    </div>

                    <div className="grid flex-none grid-cols-2 gap-3.5">
                      {(["শুদ্ধ", "অশুদ্ধ"] as const).map((choice) => {
                        const isSelected = picked === choice;
                        const isCorrect = row.answer === choice;
                        const btnStyle = isGraded
                          ? isSelected && isCorrect
                            ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                            : isSelected && !isCorrect
                              ? "border-[#DC2626] bg-[#FEE2E2] text-[#0F172A]"
                              : isCorrect
                                ? "border-[#16A34A] bg-[#F0FDF4] text-[#0F172A] ring-2 ring-[#22C55E]/50"
                                : "border-slate-200 bg-white/96 text-[#0F172A]"
                          : isSelected
                            ? "border-slate-900 bg-[#FFFBEB] text-[#0F172A] ring-2 ring-slate-900/25"
                            : "border-slate-200/95 bg-white/96 text-[#0F172A] hover:border-slate-400 hover:bg-[#FFFBEB]";

                        return (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => {
                              setTfDraft((prev) => {
                                const next = [...prev];
                                next[qIdx] = choice;
                                return next;
                              });
                            }}
                            className={`flex min-h-[64px] items-center justify-center gap-3 rounded-2xl border-2 p-3.5 font-display text-[clamp(1.1rem,1.65vw,1.4rem)] font-bold shadow-sm transition ${btnStyle}`}
                          >
                            {choice === "শুদ্ধ" ? (
                              <CheckCircle2 className="h-5 w-5 text-[#15803D]" />
                            ) : (
                              <X className="h-5 w-5 text-[#B91C1C]" />
                            )}
                            <span>{choice}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-none flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/96 px-3.5 py-1.5">
                      <span className="text-[clamp(0.75rem,0.95vw,0.88rem)] font-semibold text-slate-700">
                        পরবর্তী বাক্যে গেলে আগের নির্বাচন সংরক্ষিত থাকে।
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || answeredCount < config.true_false.length}
                        onClick={() => void handleSubmitTrueFalse()}
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border-2 border-[#0284C7] bg-[#E0F2FE] px-4 py-1.5 text-[clamp(0.82rem,1.05vw,0.95rem)] font-bold text-[#0F172A] shadow-sm transition hover:bg-[#BAE6FD] disabled:opacity-45"
                      >
                        {isBusy ? "হিসাব হচ্ছে…" : "শুদ্ধ/অশুদ্ধ জমা দিন"}
                      </button>
                    </div>
                  </div>
                );
              })()}

            {/* ITEM 8: Matching (3 columns fitted cleanly inside 16:9 1cm safe frame) */}
            {slide.kind === "matching" && (
              <div className="flex h-full min-h-0 flex-col justify-between gap-1.5 overflow-hidden">
                <div className="flex flex-none flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/96 px-3 py-1 text-[clamp(0.72rem,0.92vw,0.86rem)] font-bold text-[#0F172A]">
                  <span>তৃতীয় কলামের অংশটি ক্লিক করে দ্বিতীয় কলামের সঠিক ঘরে বসান অথবা টেনে আনুন।</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMatchDraft({});
                      setSelectedRightId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-[#F8FAFC] px-2 py-0.5 text-[clamp(0.72rem,0.9vw,0.82rem)] font-bold text-[#0F172A] hover:bg-slate-200"
                  >
                    <RotateCcw className="h-3 w-3" /> সব মুছুন
                  </button>
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 md:grid-cols-3">
                  {/* Column 1: Left Phrases */}
                  <div className="flex min-h-0 flex-col justify-between gap-1.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-2 text-[#0F172A] shadow-sm">
                    <p className="border-b border-slate-200 pb-1 text-center text-[clamp(0.74rem,0.95vw,0.86rem)] font-bold text-[#0F172A]">
                      ১ম কলাম (মূল বাক্যাংশ)
                    </p>
                    <div className="flex min-h-0 flex-1 flex-col justify-between gap-1">
                      {config.matching.map((pair) => (
                        <div
                          key={pair.id}
                          className="flex min-h-[34px] flex-1 items-center rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-[clamp(0.78rem,1.02vw,0.94rem)] leading-tight font-bold text-[#0F172A]"
                        >
                          <span className="line-clamp-2">{pair.leftText}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Column 2: Target Drop/Click Column */}
                  <div className="flex min-h-0 flex-col justify-between gap-1.5 rounded-2xl border-2 border-slate-300 bg-white/96 p-2 text-[#0F172A] shadow-sm">
                    <p className="border-b border-slate-200 pb-1 text-center text-[clamp(0.74rem,0.95vw,0.86rem)] font-bold text-[#0F172A]">
                      ২য় কলাম (সঠিক উত্তর বসান)
                    </p>
                    <div className="flex min-h-0 flex-1 flex-col justify-between gap-1">
                      {config.matching.map((pair) => {
                        const assignedRightId = matchDraft[pair.id];
                        const assignedRight = assignedRightId
                          ? rightPairById.get(assignedRightId)
                          : undefined;
                        const isPairRight = isGraded && assignedRightId === pair.id;
                        const isPairWrong =
                          isGraded && Boolean(assignedRightId) && assignedRightId !== pair.id;
                        const placeRight = (rightId: string) => {
                          setMatchDraft((prev) => {
                            const next = { ...prev };
                            for (const [k, v] of Object.entries(next)) {
                              if (v === rightId) delete next[k];
                            }
                            next[pair.id] = rightId;
                            return next;
                          });
                          setSelectedRightId(null);
                        };

                        return (
                          <button
                            key={pair.id}
                            type="button"
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.preventDefault();
                              const rid = e.dataTransfer.getData("text/plain");
                              if (rid) placeRight(rid);
                            }}
                            onClick={() => {
                              if (selectedRightId) {
                                placeRight(selectedRightId);
                              } else if (assignedRightId) {
                                setMatchDraft((prev) => {
                                  const next = { ...prev };
                                  delete next[pair.id];
                                  return next;
                                });
                              }
                            }}
                            className={`flex min-h-[34px] w-full flex-1 items-center justify-between gap-1.5 rounded-xl border-2 px-2.5 py-1 text-left text-[clamp(0.78rem,1.02vw,0.94rem)] leading-tight font-bold transition ${
                              isPairRight
                                ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                                : isPairWrong
                                  ? "border-[#DC2626] bg-[#FEE2E2] text-[#0F172A]"
                                  : assignedRight
                                    ? "border-slate-900 bg-[#FFFBEB] text-[#0F172A]"
                                    : selectedRightId
                                      ? "border-dashed border-slate-800 bg-amber-50 text-[#0F172A]"
                                      : "border-dashed border-slate-300 bg-[#FFFFFF] text-slate-600"
                            }`}
                          >
                            <span className="line-clamp-2 flex-1">
                              {assignedRight ? assignedRight.rightText : "এখানে বসান…"}
                            </span>
                            {assignedRight && <X className="h-3.5 w-3.5 shrink-0 text-[#0F172A]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Column 3: Right Phrases */}
                  <div className="flex min-h-0 flex-col justify-between gap-1.5 rounded-2xl border-2 border-slate-200/95 bg-white/96 p-2 text-[#0F172A] shadow-sm">
                    <p className="border-b border-slate-200 pb-1 text-center text-[clamp(0.74rem,0.95vw,0.86rem)] font-bold text-[#0F172A]">
                      ৩য় কলাম (বাক্যাংশের বাকি অংশ)
                    </p>
                    <div className="flex min-h-0 flex-1 flex-col justify-between gap-1">
                      {shuffledRight.map((pair) => {
                        const isUsed = placedRightIdsSet.has(pair.id);
                        const isActive = selectedRightId === pair.id;
                        return (
                          <button
                            key={pair.id}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData("text/plain", pair.id);
                              setSelectedRightId(pair.id);
                            }}
                            onClick={() => setSelectedRightId(isActive ? null : pair.id)}
                            className={`flex min-h-[34px] w-full flex-1 items-center gap-1.5 rounded-xl border-2 px-2.5 py-1 text-left text-[clamp(0.78rem,1.02vw,0.94rem)] leading-tight font-bold transition ${
                              isActive
                                ? "border-slate-900 bg-amber-100 text-[#0F172A] ring-2 ring-slate-900/20"
                                : isUsed
                                  ? "border-slate-200 bg-slate-100 text-slate-400"
                                  : "border-slate-200 bg-[#FFFBEB] text-[#0F172A] hover:border-slate-400"
                            }`}
                          >
                            <GripVertical className="h-3.5 w-3.5 shrink-0 opacity-60" />
                            <span className="line-clamp-2 flex-1">{pair.rightText}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-none items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={isBusy || Object.keys(matchDraft).length < config.matching.length}
                    onClick={() => void handleSubmitMatching()}
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border-2 border-[#0284C7] bg-[#E0F2FE] px-4 py-1.5 text-[clamp(0.82rem,1.05vw,0.95rem)] font-bold text-[#0F172A] shadow-sm transition hover:bg-[#BAE6FD] disabled:opacity-45"
                  >
                    {isBusy ? "হিসাব হচ্ছে…" : "মিলকরণ জমা দিন"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Compact Staff Score Override & Inline Feedback */}
          {(viewerIsStaff && itemSpec.autoGraded) || errorMsg || statusNotice ? (
            <div className="flex flex-none flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/96 px-3 py-1 text-[clamp(0.72rem,0.9vw,0.84rem)] font-bold text-[#0F172A]">
              <div className="flex flex-wrap items-center gap-2">
                {errorMsg && <span className="text-[#B91C1C]">{errorMsg}</span>}
                {statusNotice && <span className="text-[#15803D]">{statusNotice}</span>}
                {!errorMsg && !statusNotice && viewerIsStaff && itemSpec.autoGraded && (
                  <span>শিক্ষক নম্বর সংশোধন (০ – {formatCaMarkBn(itemSpec.maxMarks)}):</span>
                )}
              </div>
              {viewerIsStaff && itemSpec.autoGraded && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={itemSpec.maxMarks}
                    step={0.5}
                    value={teacherAutoOverride}
                    onChange={(e) => setTeacherAutoOverride(e.target.value)}
                    className="h-7 w-20 rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold text-[#0F172A] tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={isBusy || teacherAutoOverride.trim() === ""}
                    onClick={() => void handleTeacherOverrideSubmit()}
                    className="h-7 rounded-lg border-2 border-slate-800 bg-[#FEF3C7] px-2.5 text-xs font-bold text-[#0F172A] hover:bg-amber-200 disabled:opacity-50"
                  >
                    আপডেট
                  </button>
                </div>
              )}
            </div>
          ) : null}

          {/* Bottom Previous / Next Navigation inside High-Contrast Bright Bar */}
          <div className="flex flex-none flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-slate-200/95 bg-white/96 px-3 py-1.5 text-[#0F172A] shadow-sm">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => onChangeSlideIdx(Math.max(0, safeIdx - 1))}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-1 text-[clamp(0.76rem,0.95vw,0.88rem)] font-bold text-[#0F172A] transition hover:bg-slate-200 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> আগের স্লাইড
            </button>

            <div className="flex flex-wrap items-center justify-center gap-1">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onChangeSlideIdx(idx)}
                  aria-label={`স্লাইড ${idx + 1}`}
                  className={`h-7 min-w-[28px] rounded-lg border-2 px-1.5 text-[clamp(0.72rem,0.9vw,0.82rem)] font-bold transition tabular-nums ${
                    idx === safeIdx
                      ? "border-slate-800 bg-[#FEF3C7] text-[#0F172A] ring-2 ring-amber-400/50"
                      : "border-slate-200 bg-[#F8FAFC] text-[#0F172A] hover:bg-slate-200"
                  }`}
                >
                  {toBn(idx + 1)}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={safeIdx === slides.length - 1}
              onClick={() => onChangeSlideIdx(Math.min(slides.length - 1, safeIdx + 1))}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border-2 border-[#0284C7] bg-[#E0F2FE] px-3 py-1 text-[clamp(0.76rem,0.95vw,0.88rem)] font-bold text-[#0F172A] shadow-sm transition hover:bg-[#BAE6FD] disabled:opacity-40"
            >
              পরের স্লাইড <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
