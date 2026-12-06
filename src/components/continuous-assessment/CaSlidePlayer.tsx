import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  GripVertical,
  RotateCcw,
  X,
} from "lucide-react";
import { CaIcon } from "@/components/continuous-assessment/CaIcon";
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

type WrittenDraftMap = Record<
  "task_1" | "task_2" | "item_3" | "item_4",
  {
    answerText: string;
    checkedPrompts: boolean[];
    manualMark: string;
    teacherNote: string;
  }
>;

function buildInitialWritten(
  config: CaLessonConfig,
  subs: Partial<Record<CaItemKey, CaItemSubmission>>,
): WrittenDraftMap {
  const mk = (k: "task_1" | "task_2" | "item_3" | "item_4") => {
    const prev = subs[k];
    const ans =
      (prev?.studentAnswer as { answerText?: string; checkedPrompts?: boolean[] } | null) ?? {};
    return {
      answerText: typeof ans.answerText === "string" ? ans.answerText : "",
      checkedPrompts: Array.isArray(ans.checkedPrompts)
        ? config[k].prompts.map((_, i) => Boolean(ans.checkedPrompts?.[i]))
        : config[k].prompts.map(() => false),
      manualMark: prev?.score !== null && prev?.score !== undefined ? String(prev.score) : "",
      teacherNote: prev?.teacherNote || "",
    };
  };
  return {
    task_1: mk("task_1"),
    task_2: mk("task_2"),
    item_3: mk("item_3"),
    item_4: mk("item_4"),
  };
}

export function CaSlidePlayer({
  rubric,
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
  const [writtenDrafts, setWrittenDrafts] = useState<WrittenDraftMap>(() =>
    buildInitialWritten(config, submissions),
  );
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
    // Deterministic alternating order that separates pairs without SSR hydration mismatch
    const arr = [...config.matching];
    if (arr.length > 1) {
      const rotated = [...arr.slice(2), ...arr.slice(0, 2)];
      return rotated;
    }
    return arr;
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [teacherAutoOverride, setTeacherAutoOverride] = useState<string>("");

  // Sync teacher override input when changing slide or receiving updated submission
  useEffect(() => {
    setErrorMsg(null);
    setStatusNotice(null);
    const curSub = submissions[itemSpec.key];
    setTeacherAutoOverride(
      curSub?.score !== null && curSub?.score !== undefined ? String(curSub.score) : "",
    );
  }, [safeIdx, itemSpec.key, submissions]);

  const progressPercent = Math.round(((safeIdx + 1) / slides.length) * 100);

  const handleSaveWritten = async (k: "task_1" | "task_2" | "item_3" | "item_4") => {
    setErrorMsg(null);
    setStatusNotice(null);
    const draft = writtenDrafts[k];
    let finalScore: number | null = null;
    let pending = true;

    if (viewerIsStaff && draft.manualMark.trim() !== "") {
      const checked = clampCaMark(Number(draft.manualMark), itemSpec.maxMarks);
      if (!checked.ok) {
        setErrorMsg(checked.error);
        return;
      }
      finalScore = checked.value;
      pending = false;
    } else if (!draft.answerText.trim() && !draft.checkedPrompts.some(Boolean)) {
      setErrorMsg("অনুগ্রহ করে শিক্ষার্থীর কাজের বিবরণ লিখুন বা চেকলিস্ট নির্বাচন করুন।");
      return;
    }

    await onSubmitItem({
      itemOrder: itemSpec.order,
      itemKey: k,
      score: finalScore,
      autoScore: null,
      maxMarks: itemSpec.maxMarks,
      pending,
      studentAnswer: {
        answerText: draft.answerText.trim(),
        checkedPrompts: draft.checkedPrompts,
      },
      manualOverride: viewerIsStaff && finalScore !== null,
      ...(draft.teacherNote.trim() ? { teacherNote: draft.teacherNote.trim() } : {}),
    });
    setStatusNotice(
      pending
        ? "কাজটি সংরক্ষিত হয়েছে এবং শিক্ষকের মূল্যায়নের জন্য জমা হয়েছে ✓"
        : `প্রাপ্ত নম্বর (${formatCaMarkBn(finalScore!)}/${formatCaMarkBn(itemSpec.maxMarks)}) সংরক্ষিত হয়েছে ✓`,
    );
  };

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
    <section className="space-y-4">
      {/* Top Progress Bar & Slide Index */}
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
              {slide.kind === "true_false_question" && ` — বাক্য ${toBn(slide.questionIndex + 1)}/৫`}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right tabular-nums">
            <p className="text-xs font-bold text-primary">
              স্লাইড {toBn(safeIdx + 1)} / {toBn(slides.length)}
            </p>
            <div className="mt-1 h-2.5 w-28 overflow-hidden rounded-full bg-muted sm:w-36">
              <div
                className="h-full rounded-full bg-primary transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-muted px-3 text-xs font-bold hover:bg-muted/80"
            >
              <X className="h-4 w-4" /> তালিকা
            </button>
          )}
        </div>
      </div>

      {/* 16:9 Interactive Slide Stage */}
      <div className="relative mx-auto w-full max-w-[1280px] overflow-hidden rounded-3xl border-3 border-primary/40 bg-card shadow-pop md:aspect-video">
        <div className="flex h-full min-h-[420px] flex-col justify-between gap-4 overflow-y-auto bg-gradient-to-b from-card via-card to-muted/25 p-5 sm:p-7">
          {/* Slide Top Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-3">
              <CaIcon iconKey={itemSpec.icon} size={64} />
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-muted-foreground">
                  {config.className} শ্রেণি · {config.subjectName} · {config.lessonTitle}
                </p>
                <h4 className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
                  {itemSpec.title} (সর্বোচ্চ নম্বর: {formatCaMarkBn(itemSpec.maxMarks)})
                </h4>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {sub && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-primary/10 px-3 py-1.5 text-xs font-extrabold text-primary tabular-nums">
                  <CheckCircle2 className="h-4 w-4" />
                  {sub.pending
                    ? "জমা হয়েছে (শিক্ষক নম্বর দেবেন)"
                    : `প্রাপ্ত: ${formatCaMarkBn(sub.score ?? 0)}/${formatCaMarkBn(itemSpec.maxMarks)}`}
                </span>
              )}
              <Speak text={speechLine} />
            </div>
          </div>

          {/* Slide Body by Item Type */}
          <div className="my-auto space-y-4">
            {/* ITEMS 1-4: Written / Classwork / Language Comprehension */}
            {slide.kind === "written" &&
              (() => {
                const k = slide.itemKey;
                const wCfg = config[k];
                const draft = writtenDrafts[k];
                const updateW = (patch: Partial<WrittenDraftMap[typeof k]>) => {
                  setWrittenDrafts((prev) => ({
                    ...prev,
                    [k]: { ...prev[k], ...patch },
                  }));
                };

                return (
                  <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr] items-start">
                    <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4">
                      <div className="space-y-1 text-sm">
                        <p className="font-extrabold text-primary">{wCfg.workTitle}</p>
                        <p className="text-xs font-semibold text-muted-foreground">
                          বই/সহায়িকা: {wCfg.bookName} · অধ্যায়: {config.chapterName}
                        </p>
                        <p className="text-xs font-bold text-foreground">
                          নির্দিষ্ট পৃষ্ঠা নম্বর: {wCfg.pageNumber}
                        </p>
                      </div>
                      <p className="rounded-xl bg-card p-3 text-sm font-medium leading-relaxed text-foreground">
                        {wCfg.instruction}
                      </p>
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-muted-foreground">
                          মূল্যায়নের ধাপ / নির্দেশনা:
                        </p>
                        {wCfg.prompts.map((pr, idx) => (
                          <label
                            key={idx}
                            className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-card p-2.5 text-sm font-medium hover:border-primary/50"
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(draft.checkedPrompts[idx])}
                              onChange={(e) => {
                                const next = [...draft.checkedPrompts];
                                next[idx] = e.target.checked;
                                updateW({ checkedPrompts: next });
                              }}
                              className="mt-0.5 h-4 w-4 accent-primary"
                            />
                            <span>{pr}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
                      <label className="block space-y-1.5 text-sm font-bold">
                        <span>শিক্ষার্থীর উত্তর / কাজের সারসংক্ষেপ:</span>
                        <textarea
                          rows={4}
                          value={draft.answerText}
                          onChange={(e) => updateW({ answerText: e.target.value })}
                          placeholder="শিক্ষার্থী এখানে উত্তর লিখবে অথবা শিক্ষক কাজের পর্যবেক্ষণ লিখবেন…"
                          className="w-full rounded-xl border-2 border-border bg-background p-3 text-sm font-medium focus:border-primary focus:outline-none"
                        />
                      </label>

                      {viewerIsStaff && (
                        <div className="grid gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 sm:grid-cols-2">
                          <label className="space-y-1 text-xs font-bold">
                            <span>শিক্ষকের নম্বর (০ – {formatCaMarkBn(itemSpec.maxMarks)})</span>
                            <input
                              type="number"
                              min={0}
                              max={itemSpec.maxMarks}
                              step={0.5}
                              value={draft.manualMark}
                              onChange={(e) => updateW({ manualMark: e.target.value })}
                              placeholder={`সর্বোচ্চ ${itemSpec.maxMarks}`}
                              className="w-full rounded-lg border-2 border-border bg-background px-3 py-2 text-sm font-bold tabular-nums"
                            />
                          </label>
                          <label className="space-y-1 text-xs font-bold">
                            <span>শিক্ষকের মন্তব্য (ঐচ্ছিক)</span>
                            <input
                              type="text"
                              value={draft.teacherNote}
                              onChange={(e) => updateW({ teacherNote: e.target.value })}
                              placeholder="ভালো করেছে / আরও অনুশীলন প্রয়োজন"
                              className="w-full rounded-lg border-2 border-border bg-background px-3 py-2 text-xs font-medium"
                            />
                          </label>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSaveWritten(k)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-extrabold text-primary-foreground shadow-pop-primary transition hover:opacity-95 disabled:opacity-50"
                        >
                          <ClipboardCheck className="h-4 w-4" />
                          {isBusy
                            ? "সংরক্ষণ হচ্ছে…"
                            : viewerIsStaff && draft.manualMark.trim() !== ""
                              ? "নম্বরসহ সংরক্ষণ করুন"
                              : "কাজ জমা দিন"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

            {/* ITEM 5: MCQ (5 separate slides, 2 options per question) */}
            {slide.kind === "mcq_question" &&
              (() => {
                const qIdx = slide.questionIndex;
                const q = config.mcq[qIdx]!;
                const picked = mcqDraft[qIdx];
                const answeredCount = mcqDraft.filter((x) => x !== null).length;

                return (
                  <div className="mx-auto max-w-3xl space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-muted-foreground">
                      <span>প্রশ্ন {toBn(qIdx + 1)} / ৫ (২টি বিকল্প থেকে সঠিক উত্তর বাছাই করো)</span>
                      <span>উত্তর দেওয়া হয়েছে: {toBn(answeredCount)} / ৫ টি</span>
                    </div>

                    <div className="rounded-2xl border-2 border-primary/35 bg-muted/20 p-5">
                      <p className="font-display text-xl font-extrabold leading-snug text-foreground sm:text-2xl">
                        {q.question}
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      {q.options.map((optText, optIdx) => {
                        const isSelected = picked === optIdx;
                        const optLabel = optIdx === 0 ? "ক" : "খ";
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
                            className={`flex min-h-[72px] items-center gap-3 rounded-2xl border-3 p-4 text-left transition ${
                              isSelected
                                ? "border-primary bg-primary/15 ring-4 ring-primary/25"
                                : "border-border bg-card hover:border-primary/50"
                            }`}
                          >
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-lg font-extrabold ${
                                isSelected
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-muted text-foreground"
                              }`}
                            >
                              {optLabel}
                            </span>
                            <span className="flex-1 text-base font-bold sm:text-lg">{optText}</span>
                            {isSelected && (
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="text-xs font-semibold text-muted-foreground">
                        স্লাইড পরিবর্তন করলেও আপনার উত্তর সংরক্ষিত থাকবে।
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || answeredCount < config.mcq.length}
                        onClick={() => void handleSubmitMcq()}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-extrabold text-primary-foreground shadow-pop-primary disabled:opacity-45"
                      >
                        {isBusy ? "হিসাব হচ্ছে…" : "বহুনির্বাচনী উত্তর জমা দিন"}
                      </button>
                    </div>
                  </div>
                );
              })()}

            {/* ITEM 6: Fill in the blanks (1 slide: word bank at top + 5 blanks below, click & drag-drop) */}
            {slide.kind === "fill_blanks" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-border bg-muted/30 p-3.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-primary">
                      শব্দভাণ্ডার (শব্দে ক্লিক করে শূন্যস্থানে বসান অথবা টেনে এনে ছাড়ুন):
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFillDraft(config.fill.items.map(() => null));
                        setSelectedWord(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1 text-xs font-bold text-muted-foreground hover:text-foreground"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> আবার সাজান
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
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
                          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 px-4 py-1.5 text-sm font-extrabold transition ${
                            active
                              ? "border-primary bg-primary text-primary-foreground ring-2 ring-primary/30"
                              : used
                                ? "border-border bg-muted text-muted-foreground opacity-60"
                                : "border-border bg-card text-foreground hover:border-primary"
                          }`}
                        >
                          <GripVertical className="h-3.5 w-3.5 opacity-60" />
                          {word}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <ol className="space-y-2.5">
                  {config.fill.items.map((row, idx) => {
                    const placed = fillDraft[idx];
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
                        className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-base font-semibold sm:text-lg"
                      >
                        <span className="flex-none font-extrabold text-primary">{row.before}</span>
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
                          className={`min-h-[40px] min-w-[120px] rounded-xl border-2 border-dashed px-3 py-1 text-center font-extrabold transition ${
                            placed
                              ? "border-primary bg-primary/15 text-primary"
                              : selectedWord
                                ? "border-primary/70 bg-accent/25 text-foreground"
                                : "border-border bg-muted/40 text-muted-foreground"
                          }`}
                        >
                          {placed || "শূন্যস্থান"}
                        </button>
                        <span>{row.after}</span>
                      </li>
                    );
                  })}
                </ol>

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={isBusy || fillDraft.some((x) => !x)}
                    onClick={() => void handleSubmitFill()}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-extrabold text-primary-foreground shadow-pop-primary disabled:opacity-45"
                  >
                    {isBusy ? "সংরক্ষণ হচ্ছে…" : "শূন্যস্থান উত্তর জমা দিন"}
                  </button>
                </div>
              </div>
            )}

            {/* ITEM 7: True / False (5 separate slides) */}
            {slide.kind === "true_false_question" &&
              (() => {
                const qIdx = slide.questionIndex;
                const row = config.true_false[qIdx]!;
                const picked = tfDraft[qIdx];
                const answeredCount = tfDraft.filter(Boolean).length;

                return (
                  <div className="mx-auto max-w-3xl space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-muted-foreground">
                      <span>বাক্য {toBn(qIdx + 1)} / ৫</span>
                      <span>নির্বাচিত হয়েছে: {toBn(answeredCount)} / ৫ টি</span>
                    </div>

                    <div className="rounded-2xl border-2 border-primary/35 bg-muted/20 p-5">
                      <p className="font-display text-xl font-extrabold leading-relaxed text-foreground sm:text-2xl">
                        {row.statement}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {(["শুদ্ধ", "অশুদ্ধ"] as const).map((choice) => {
                        const isSelected = picked === choice;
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
                            className={`flex min-h-[76px] items-center justify-center gap-3 rounded-2xl border-3 p-4 font-display text-xl font-extrabold transition ${
                              isSelected
                                ? choice === "শুদ্ধ"
                                  ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-4 ring-emerald-500/25"
                                  : "border-rose-600 bg-rose-50 text-rose-900 ring-4 ring-rose-500/25"
                                : "border-border bg-card hover:border-primary/50"
                            }`}
                          >
                            {choice === "শুদ্ধ" ? (
                              <CheckCircle2 className="h-6 w-6 text-emerald-700" />
                            ) : (
                              <X className="h-6 w-6 text-rose-700" />
                            )}
                            <span>{choice}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="text-xs font-semibold text-muted-foreground">
                        পরবর্তী বাক্যে গেলে আগের নির্বাচন সংরক্ষিত থাকে।
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || answeredCount < config.true_false.length}
                        onClick={() => void handleSubmitTrueFalse()}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-extrabold text-primary-foreground shadow-pop-primary disabled:opacity-45"
                      >
                        {isBusy ? "হিসাব হচ্ছে…" : "শুদ্ধ/অশুদ্ধ জমা দিন"}
                      </button>
                    </div>
                  </div>
                );
              })()}

            {/* ITEM 8: Matching (1 slide, 3 columns: Column 1 Left phrases, Column 2 Empty target, Column 3 Right phrases) */}
            {slide.kind === "matching" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-muted-foreground">
                  <span>
                    তৃতীয় কলামের অংশটি ক্লিক করে দ্বিতীয় কলামের সঠিক ঘরে বসান অথবা টেনে (Drag & Drop)
                    আনুন।
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMatchDraft({});
                      setSelectedRightId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 text-xs font-bold hover:text-foreground"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> সব মুছুন
                  </button>
                </div>

                {/* 3-Column Header + Rows */}
                <div className="grid gap-3 md:grid-cols-3">
                  {/* Column 1 Header + 5 Left Phrases */}
                  <div className="space-y-2.5 rounded-2xl border border-border bg-muted/25 p-3">
                    <p className="border-b border-border pb-1.5 text-center text-xs font-extrabold text-primary">
                      ১ম কলাম (মূল বাক্যাংশ)
                    </p>
                    {config.matching.map((pair) => (
                      <div
                        key={pair.id}
                        className="flex min-h-[54px] items-center rounded-xl border border-border bg-card px-3 py-2 text-sm font-bold"
                      >
                        {pair.leftText}
                      </div>
                    ))}
                  </div>

                  {/* Column 2: Empty Target Drop/Click Column */}
                  <div className="space-y-2.5 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 p-3">
                    <p className="border-b border-primary/25 pb-1.5 text-center text-xs font-extrabold text-primary">
                      ২য় কলাম (সঠিক উত্তর এখানে বসান)
                    </p>
                    {config.matching.map((pair) => {
                      const assignedRightId = matchDraft[pair.id];
                      const assignedRight = assignedRightId
                        ? rightPairById.get(assignedRightId)
                        : undefined;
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
                          className={`flex min-h-[54px] w-full items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-sm font-bold transition ${
                            assignedRight
                              ? "border-primary bg-card text-foreground shadow-sm"
                              : selectedRightId
                                ? "border-primary border-dashed bg-accent/25 text-foreground"
                                : "border-dashed border-border bg-card/60 text-muted-foreground"
                          }`}
                        >
                          <span className="flex-1">
                            {assignedRight ? assignedRight.rightText : "এখানে বসান…"}
                          </span>
                          {assignedRight && (
                            <X className="h-4 w-4 shrink-0 text-muted-foreground" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Column 3: Right Column Phrases */}
                  <div className="space-y-2.5 rounded-2xl border border-border bg-muted/25 p-3">
                    <p className="border-b border-border pb-1.5 text-center text-xs font-extrabold text-secondary-foreground">
                      ৩য় কলাম (বাক্যাংশের বাকি অংশ)
                    </p>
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
                          className={`flex min-h-[54px] w-full items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-sm font-bold transition ${
                            isActive
                              ? "border-primary bg-primary text-primary-foreground ring-2 ring-primary/30"
                              : isUsed
                                ? "border-border bg-muted text-muted-foreground opacity-55"
                                : "border-border bg-card text-foreground hover:border-primary"
                          }`}
                        >
                          <GripVertical className="h-4 w-4 shrink-0 opacity-60" />
                          <span className="flex-1">{pair.rightText}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={isBusy || Object.keys(matchDraft).length < config.matching.length}
                    onClick={() => void handleSubmitMatching()}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-extrabold text-primary-foreground shadow-pop-primary disabled:opacity-45"
                  >
                    {isBusy ? "হিসাব হচ্ছে…" : "মিলকরণ জমা দিন"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Teacher Score Correction Bar on Auto-Graded Items */}
          {viewerIsStaff && itemSpec.autoGraded && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-2.5">
              <p className="text-xs font-bold text-foreground">
                শিক্ষক নম্বর সংশোধন / ম্যানুয়াল নম্বর (০ – {formatCaMarkBn(itemSpec.maxMarks)}):
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={itemSpec.maxMarks}
                  step={0.5}
                  value={teacherAutoOverride}
                  onChange={(e) => setTeacherAutoOverride(e.target.value)}
                  className="w-28 rounded-xl border-2 border-border bg-card px-3 py-1.5 text-sm font-bold tabular-nums"
                />
                <button
                  type="button"
                  disabled={isBusy || teacherAutoOverride.trim() === ""}
                  onClick={() => void handleTeacherOverrideSubmit()}
                  className="min-h-[40px] rounded-xl bg-secondary px-4 py-1.5 text-xs font-extrabold text-secondary-foreground shadow-sm disabled:opacity-50"
                >
                  নম্বর আপডেট করুন
                </button>
              </div>
            </div>
          )}

          {/* Error / Success Feedback */}
          {errorMsg && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm font-bold text-destructive">
              {errorMsg}
            </div>
          )}
          {statusNotice && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-900">
              {statusNotice}
            </div>
          )}

          {/* Bottom Previous / Next Navigation inside 16:9 Canvas */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => onChangeSlideIdx(Math.max(0, safeIdx - 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-border bg-card px-4 py-2 text-sm font-extrabold shadow-pop transition disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> আগের স্লাইড
            </button>

            <div className="flex flex-wrap items-center justify-center gap-1">
              {slides.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onChangeSlideIdx(idx)}
                  aria-label={`স্লাইড ${idx + 1}`}
                  className={`h-8 min-w-[32px] rounded-lg px-2 text-xs font-bold transition tabular-nums ${
                    idx === safeIdx
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-primary px-4 py-2 text-sm font-extrabold text-primary-foreground shadow-pop-primary transition disabled:opacity-40"
            >
              পরের স্লাইড <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
