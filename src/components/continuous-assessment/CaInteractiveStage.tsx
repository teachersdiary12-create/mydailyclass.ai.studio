import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, RotateCcw, Sparkles, Volume2, X } from "lucide-react";
import { Stars } from "@/components/play/ui";
import { toBn } from "@/lib/assessment-data";
import {
  formatCaMarkBn,
  resolveCaWebpAsset,
  roundCaMark,
  scoreCaInteractiveChoice,
  scoreCaInteractiveSorting,
  type CaInteractiveItem,
  type CaItemSubmission,
  type CaRubricItemSpec,
  type CaWrittenItemConfig,
} from "@/lib/continuous-assessment";
import { speak } from "@/lib/speech";

export type CaInteractiveStageProps = {
  subjectName: string;
  itemSpec: CaRubricItemSpec;
  wCfg: CaWrittenItemConfig;
  submission: CaItemSubmission | undefined;
  isBusy: boolean;
  onSubmitScore: (payload: {
    score: number;
    autoScore: number;
    studentAnswer: {
      gameType: string;
      summaryText: string;
      selectedIndices?: (number | null)[];
      selectedKeys?: string[];
      builtSentences?: string[];
      oralConfirmed?: boolean;
    };
  }) => Promise<void>;
};

const DEFAULT_FALLBACK_BY_TYPE: Record<string, string> = {
  dialogue_match: "/allicon/people_icons/communication.webp",
  sentence_builder: "/allicon/people_icons/student.webp",
  tap_choice: "/allicon/infographic_shapes/puzzle_blocks.webp",
  counting_match: "/allicon/pet_icons/13_butterfly.webp",
  creative_sorting: "/allicon/slidetitle_icons/icon_excersize.webp",
};

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

function getChoiceOptionLabels(isEnglish: boolean): readonly string[] {
  return isEnglish ? ["A", "B", "C", "D"] : ["ক", "খ", "গ", "ঘ"];
}

function normalizeWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

const BRIGHT_CARD_CLS =
  "rounded-2xl border-2 border-slate-200/95 bg-white/96 text-[#0F172A] shadow-sm";

export function CaInteractiveStage({
  subjectName,
  itemSpec,
  wCfg,
  submission,
  isBusy,
  onSubmitScore,
}: CaInteractiveStageProps) {
  const interactive = wCfg.interactive!;
  const gameType = interactive.gameType;
  const items = useMemo(() => interactive.items ?? [], [interactive.items]);
  const isEnglish =
    interactive.lang === "en-US" || (/english/i.test(subjectName) && interactive.lang !== "bn-BD");
  const lang: "bn-BD" | "en-US" = isEnglish ? "en-US" : "bn-BD";

  const [stepIdx, setStepIdx] = useState(0);
  const [selectedChoices, setSelectedChoices] = useState<(number | null)[]>(() =>
    items.map(() => null),
  );
  const [pickedTileIndices, setPickedTileIndices] = useState<number[]>([]);
  const [completedSentenceIndices, setCompletedSentenceIndices] = useState<Set<number>>(
    () => new Set(),
  );
  const [sortingSelected, setSortingSelected] = useState<Set<string>>(() => new Set());
  const [celebrating, setCelebrating] = useState(false);
  const [hintMsg, setHintMsg] = useState<string | null>(null);

  useEffect(() => {
    setStepIdx(0);
    setSelectedChoices(items.map(() => null));
    setPickedTileIndices([]);
    setCompletedSentenceIndices(new Set());
    setSortingSelected(new Set());
    setCelebrating(false);
    setHintMsg(null);
  }, [itemSpec.key, gameType, items]);

  const safeStep = items.length > 0 ? Math.max(0, Math.min(items.length - 1, stepIdx)) : 0;
  const currentItem: CaInteractiveItem | undefined = items[safeStep];
  const fallbackAsset =
    DEFAULT_FALLBACK_BY_TYPE[gameType] || "/allicon/slidetitle_icons/icon_excersize.webp";

  const stageImg = resolveCaWebpAsset(currentItem?.image || interactive.image, fallbackAsset);

  const sentenceTiles = useMemo(() => {
    if (gameType !== "sentence_builder" || !currentItem) return [];
    const baseTokens =
      currentItem.options && currentItem.options.length > 0
        ? currentItem.options
        : currentItem.correctSentence
          ? normalizeWords(currentItem.correctSentence)
          : [];
    if (baseTokens.length <= 1) return baseTokens;
    const hasSentenceChoices =
      typeof currentItem.correctIndex === "number" && !currentItem.correctSentence;
    return hasSentenceChoices
      ? baseTokens
      : deterministicShuffle(baseTokens, `${itemSpec.key}_${safeStep}_${baseTokens.join("|")}`);
  }, [gameType, currentItem, itemSpec.key, safeStep]);

  const triggerSpeak = (txt: string) => {
    const clean = txt.trim();
    if (!clean) return;
    speak(clean, lang);
  };

  const handleOneTapComplete = async (summaryLabel: string, oralConfirmed = false) => {
    setCelebrating(true);
    setHintMsg(null);
    await onSubmitScore({
      score: roundCaMark(itemSpec.maxMarks),
      autoScore: roundCaMark(itemSpec.maxMarks),
      studentAnswer: {
        gameType,
        summaryText: summaryLabel,
        oralConfirmed,
      },
    });
  };

  const handleSelectChoice = async (optIdx: number) => {
    if (!currentItem) return;
    const nextChoices = [...selectedChoices];
    nextChoices[safeStep] = optIdx;
    setSelectedChoices(nextChoices);

    const hasCorrect = typeof currentItem.correctIndex === "number";
    const isRight = !hasCorrect || optIdx === currentItem.correctIndex;

    if (isRight) {
      setCelebrating(true);
      setHintMsg(null);
      const allAnsweredOrLast =
        items.length <= 1 ||
        nextChoices.every(
          (choice, idx) =>
            choice !== null &&
            (typeof items[idx]?.correctIndex !== "number" || choice === items[idx]?.correctIndex),
        );

      if (allAnsweredOrLast) {
        const auto = scoreCaInteractiveChoice(nextChoices, items, itemSpec.maxMarks);
        await onSubmitScore({
          score: auto,
          autoScore: auto,
          studentAnswer: {
            gameType,
            summaryText: isEnglish
              ? `Completed ${items.length} interactive prompt(s)`
              : `${toBn(items.length)}টি ধাপ সম্পন্ন হয়েছে`,
            selectedIndices: nextChoices,
          },
        });
      }
    } else {
      setCelebrating(false);
      setHintMsg(
        isEnglish
          ? "Try again — tap the best matching answer!"
          : "আবার চেষ্টা করো — সঠিক উত্তরটি বেছে নাও!",
      );
    }
  };

  const handlePickTile = async (tileIdx: number) => {
    if (!currentItem || pickedTileIndices.includes(tileIdx)) return;
    const nextPicked = [...pickedTileIndices, tileIdx];
    setPickedTileIndices(nextPicked);

    const built = nextPicked
      .map((i) => sentenceTiles[i] ?? "")
      .join(" ")
      .trim();
    const target = (currentItem.correctSentence || "").trim();

    if (target) {
      const normalizedBuilt = built.replace(/\s+/g, " ");
      const normalizedTarget = target.replace(/\s+/g, " ");
      if (normalizedBuilt === normalizedTarget) {
        setCelebrating(true);
        setHintMsg(null);
        triggerSpeak(target);
        const nextDone = new Set(completedSentenceIndices);
        nextDone.add(safeStep);
        setCompletedSentenceIndices(nextDone);

        const auto =
          items.length <= 1
            ? roundCaMark(itemSpec.maxMarks)
            : roundCaMark((nextDone.size / items.length) * itemSpec.maxMarks);
        await onSubmitScore({
          score: auto,
          autoScore: auto,
          studentAnswer: {
            gameType,
            summaryText: target,
            builtSentences: [normalizedBuilt],
          },
        });
      } else if (nextPicked.length === sentenceTiles.length) {
        setCelebrating(false);
        setHintMsg(
          isEnglish
            ? "Check the word order and tap Reset to try again."
            : "শব্দের ক্রম মিলেনি — রিসেট করে আবার সাজাও।",
        );
      } else {
        setHintMsg(null);
      }
    }
  };

  const handleToggleSortItem = async (itemKey: string) => {
    const next = new Set(sortingSelected);
    if (next.has(itemKey)) next.delete(itemKey);
    else next.add(itemKey);
    setSortingSelected(next);

    const res = scoreCaInteractiveSorting(next, items, itemSpec.maxMarks);
    if (res.wrongSelectedCount > 0) {
      setCelebrating(false);
      setHintMsg(
        isEnglish
          ? "Check carefully — tap to remove any incorrect card."
          : "ভালো করে দেখো — ভুল কার্ডটিতে আবার ট্যাপ করে বাদ দাও।",
      );
      return;
    }

    setHintMsg(null);
    if (res.allValidSelected) {
      setCelebrating(true);
      await onSubmitScore({
        score: roundCaMark(itemSpec.maxMarks),
        autoScore: roundCaMark(itemSpec.maxMarks),
        studentAnswer: {
          gameType,
          summaryText: isEnglish
            ? `Sorted all ${res.validTotal} positive items`
            : `সঠিক ${toBn(res.validTotal)}টি উপাদান বাছাই সম্পন্ন`,
          selectedKeys: Array.from(next),
        },
      });
    } else {
      setCelebrating(false);
    }
  };

  const optionLabels = getChoiceOptionLabels(isEnglish);
  const earnedScore = submission && !submission.pending ? submission.score : null;

  // Empty items fallback inside strict 16:9 container
  if (items.length === 0) {
    const lineToSpeak = interactive.title || wCfg.workTitle || wCfg.instruction;
    return (
      <div
        className={`flex h-full min-h-0 flex-col items-center justify-center gap-3 overflow-hidden p-4 text-center ${BRIGHT_CARD_CLS}`}
      >
        <img
          src={stageImg}
          alt={interactive.title || wCfg.workTitle}
          className="h-20 w-20 object-contain drop-shadow-sm sm:h-24 sm:w-24"
          onError={(e) => {
            e.currentTarget.src = "/allicon/slidetitle_icons/icon_excersize.webp";
          }}
        />
        <div className="max-w-2xl space-y-1">
          <p className="font-display text-[clamp(1.35rem,2.4vw,2rem)] leading-tight font-bold text-[#0F172A]">
            {interactive.title || wCfg.workTitle}
          </p>
          <p className="line-clamp-2 text-[clamp(0.875rem,1.2vw,1.05rem)] font-semibold text-[#0F172A]">
            {wCfg.instruction}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => triggerSpeak(lineToSpeak)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border-2 border-slate-300 bg-[#FFFBEB] px-4 py-2 text-[clamp(0.875rem,1.15vw,1rem)] font-bold text-[#0F172A] shadow-sm transition hover:bg-amber-100 active:translate-y-0.5"
          >
            <Volume2 className="h-4 w-4" />
            {isEnglish ? "Listen" : "শুনুন"}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() =>
              void handleOneTapComplete(
                isEnglish ? "I said it clearly 🌟" : "আমি স্পষ্টভাবে বলেছি 🌟",
                true,
              )
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border-2 border-[#16A34A] bg-[#DCFCE7] px-5 py-2 text-[clamp(0.875rem,1.15vw,1rem)] font-bold text-[#0F172A] shadow-sm transition hover:bg-[#BBF7D0] active:translate-y-0.5 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-[#15803D]" />
            {isEnglish ? "I said it clearly 🌟" : "আমি স্পষ্টভাবে বলেছি 🌟"}
          </button>
        </div>
        {(celebrating || earnedScore !== null) && (
          <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#16A34A] bg-[#DCFCE7] px-3 py-1 text-[clamp(0.8rem,1.05vw,0.95rem)] font-bold text-[#0F172A]">
            <Stars n={3} size={17} />
            <span>
              {isEnglish
                ? `Score awarded: ${earnedScore ?? itemSpec.maxMarks}/${itemSpec.maxMarks}`
                : `পূর্ণমান অর্জিত: ${formatCaMarkBn(earnedScore ?? itemSpec.maxMarks)}/${formatCaMarkBn(itemSpec.maxMarks)}`}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col justify-between gap-2 overflow-hidden">
      {/* Compact Game Top Strip: Step Switcher + Listen + Score Celebration */}
      <div className="flex flex-none flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-slate-200/95 bg-white/96 px-3.5 py-1.5 text-[#0F172A] shadow-sm">
        <div className="flex items-center gap-2.5">
          {interactive.title && (
            <span className="truncate font-display text-[clamp(0.92rem,1.25vw,1.12rem)] font-bold text-[#0F172A]">
              {interactive.title}
            </span>
          )}
          {items.length > 1 && gameType !== "creative_sorting" && (
            <div className="flex items-center gap-1">
              {items.map((_, idx) => {
                const isDone =
                  gameType === "sentence_builder"
                    ? completedSentenceIndices.has(idx)
                    : selectedChoices[idx] !== null &&
                      (typeof items[idx]?.correctIndex !== "number" ||
                        selectedChoices[idx] === items[idx]?.correctIndex);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setStepIdx(idx);
                      setPickedTileIndices([]);
                      setHintMsg(null);
                    }}
                    className={`h-7 min-w-[28px] rounded-lg border-2 px-2 text-[clamp(0.75rem,0.95vw,0.875rem)] font-bold transition tabular-nums ${
                      idx === safeStep
                        ? "border-slate-800 bg-[#FEF3C7] text-[#0F172A] ring-2 ring-amber-400/50"
                        : isDone
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                          : "border-slate-300 bg-[#FFFFFF] text-[#0F172A] hover:bg-[#FFFBEB]"
                    }`}
                  >
                    {isEnglish ? idx + 1 : toBn(idx + 1)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {(celebrating || earnedScore !== null) && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#16A34A] bg-[#DCFCE7] px-2.5 py-0.5 text-[clamp(0.75rem,0.95vw,0.875rem)] font-bold text-[#0F172A] tabular-nums">
              <Stars n={3} size={14} />
              {formatCaMarkBn(earnedScore ?? itemSpec.maxMarks)}/{formatCaMarkBn(itemSpec.maxMarks)}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              const speakTxt =
                currentItem?.audioText ||
                currentItem?.speechText ||
                currentItem?.prompt ||
                currentItem?.question ||
                currentItem?.correctSentence ||
                interactive.title ||
                wCfg.instruction;
              triggerSpeak(speakTxt);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-300 bg-[#FFFBEB] px-3 text-[clamp(0.78rem,1vw,0.9rem)] font-bold text-[#0F172A] shadow-sm transition hover:bg-amber-100 active:translate-y-0.5"
          >
            <Volume2 className="h-3.5 w-3.5" />
            {isEnglish ? "Listen 🔊" : "শুনুন 🔊"}
          </button>
        </div>
      </div>

      {/* Main Interactive Body — Strictly sized inside 1cm safe frame with ZERO scrolling */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {/* 1. DIALOGUE MATCH (Category 1: Language) */}
        {gameType === "dialogue_match" && currentItem && (
          <div className="grid h-full min-h-0 grid-cols-1 gap-3 md:grid-cols-12">
            {/* Character / Prompt Visual Card */}
            <div
              className={`flex min-h-0 flex-col items-center justify-center gap-2 p-3 text-center md:col-span-5 ${BRIGHT_CARD_CLS}`}
            >
              <img
                src={stageImg}
                alt={currentItem.prompt || "Dialogue"}
                className="h-16 w-16 object-contain drop-shadow-sm sm:h-20 sm:w-20"
                onError={(e) => {
                  e.currentTarget.src = "/allicon/people_icons/communication.webp";
                }}
              />
              <p className="line-clamp-3 font-display text-[clamp(1.35rem,2.4vw,2rem)] leading-tight font-bold text-[#0F172A]">
                {currentItem.speechText || currentItem.prompt || currentItem.question}
              </p>
            </div>

            {/* Reply Cards */}
            <div className="flex min-h-0 flex-col justify-center gap-2 md:col-span-7">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(currentItem.options ?? []).slice(0, 4).map((opt, idx) => {
                  const picked = selectedChoices[safeStep] === idx;
                  const isCorrect =
                    typeof currentItem.correctIndex === "number"
                      ? currentItem.correctIndex === idx
                      : false;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSelectChoice(idx)}
                      className={`flex min-h-[60px] items-center gap-2.5 rounded-2xl border-2 p-3 text-left shadow-sm transition active:translate-y-0.5 ${
                        picked && isCorrect
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                          : picked
                            ? "border-[#DC2626] bg-[#FEE2E2] text-[#0F172A]"
                            : "border-slate-200/95 bg-white/96 text-[#0F172A] hover:border-slate-400 hover:bg-[#FFFBEB]"
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-display text-[clamp(0.95rem,1.25vw,1.1rem)] font-bold ${
                          picked
                            ? "border-slate-700 bg-white text-[#0F172A]"
                            : "border-slate-300 bg-[#FFFBEB] text-[#0F172A]"
                        }`}
                      >
                        {optionLabels[idx] ?? idx + 1}
                      </span>
                      <span className="line-clamp-2 flex-1 text-[clamp(0.95rem,1.35vw,1.18rem)] leading-snug font-bold">
                        {opt}
                      </span>
                      {picked && isCorrect && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />
                      )}
                      {picked && !isCorrect && <X className="h-5 w-5 shrink-0 text-[#B91C1C]" />}
                    </button>
                  );
                })}
              </div>
              {hintMsg && (
                <p className="rounded-xl border border-[#DC2626] bg-[#FEE2E2] px-3 py-1 text-center text-[clamp(0.78rem,1vw,0.9rem)] font-bold text-[#0F172A]">
                  {hintMsg}
                </p>
              )}
            </div>
          </div>
        )}

        {/* 2. SENTENCE BUILDER (Category 1: Language + 1-Tap Oral Self-Check) */}
        {gameType === "sentence_builder" && currentItem && (
          <div
            className={`flex h-full min-h-0 flex-col justify-between gap-2 p-3 ${BRIGHT_CARD_CLS}`}
          >
            {/* Prompt + Image */}
            <div className="flex items-center gap-3">
              <img
                src={stageImg}
                alt="Sentence activity"
                className="h-12 w-12 shrink-0 object-contain sm:h-14 sm:w-14"
                onError={(e) => {
                  e.currentTarget.src = "/allicon/people_icons/student.webp";
                }}
              />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-display text-[clamp(1.35rem,2.4vw,2rem)] leading-tight font-bold text-[#0F172A]">
                  {currentItem.prompt ||
                    currentItem.question ||
                    (isEnglish
                      ? "Tap the word cards to build the sentence:"
                      : "নিচের শব্দগুলোতে ট্যাপ করে সঠিক বাক্য তৈরি করো:")}
                </p>
                {currentItem.speechText && (
                  <p className="truncate text-[clamp(0.85rem,1.1vw,1rem)] font-semibold text-[#0F172A]">
                    {currentItem.speechText}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setPickedTileIndices([]);
                  setHintMsg(null);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-[#F8FAFC] px-2.5 py-1.5 text-[clamp(0.78rem,1vw,0.9rem)] font-bold text-[#0F172A] hover:bg-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {isEnglish ? "Reset" : "মুছুন"}
              </button>
            </div>

            {typeof currentItem.correctIndex === "number" && !currentItem.correctSentence ? (
              <div className="grid flex-1 grid-cols-1 items-center gap-2 sm:grid-cols-2">
                {(currentItem.options ?? []).slice(0, 4).map((opt, idx) => {
                  const picked = selectedChoices[safeStep] === idx;
                  const isRight = currentItem.correctIndex === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSelectChoice(idx)}
                      className={`flex min-h-[54px] items-center gap-2.5 rounded-2xl border-2 p-3 text-left shadow-sm transition ${
                        picked && isRight
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                          : picked
                            ? "border-[#DC2626] bg-[#FEE2E2] text-[#0F172A]"
                            : "border-slate-200 bg-[#FFFFFF] text-[#0F172A] hover:border-slate-400 hover:bg-[#FFFBEB]"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-bold ${
                          picked
                            ? "border-slate-700 bg-white text-[#0F172A]"
                            : "border-slate-300 bg-[#FFFBEB] text-[#0F172A]"
                        }`}
                      >
                        {optionLabels[idx] ?? idx + 1}
                      </span>
                      <span className="line-clamp-2 flex-1 text-[clamp(0.95rem,1.3vw,1.15rem)] font-bold">
                        {opt}
                      </span>
                      {picked && isRight && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />
                      )}
                      {picked && !isRight && <X className="h-5 w-5 shrink-0 text-[#B91C1C]" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col justify-center gap-2">
                <div className="flex min-h-[48px] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-[#F8FAFC] px-3 py-1.5">
                  {pickedTileIndices.length === 0 ? (
                    <span className="text-[clamp(0.85rem,1.15vw,1rem)] font-bold text-slate-600">
                      {isEnglish
                        ? "Tap words below in the right order…"
                        : "নিচের শব্দে ট্যাপ করে এখানে বাক্য সাজাও…"}
                    </span>
                  ) : (
                    pickedTileIndices.map((tileIdx, orderIdx) => (
                      <button
                        key={`${tileIdx}-${orderIdx}`}
                        type="button"
                        onClick={() =>
                          setPickedTileIndices((prev) => prev.filter((_, i) => i !== orderIdx))
                        }
                        className="rounded-xl border-2 border-slate-800 bg-white px-3 py-1 font-display text-[clamp(0.95rem,1.35vw,1.18rem)] font-bold text-[#0F172A] shadow-sm"
                      >
                        {sentenceTiles[tileIdx]}
                      </button>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {sentenceTiles.map((token, idx) => {
                    const used = pickedTileIndices.includes(idx);
                    return (
                      <button
                        key={`${token}-${idx}`}
                        type="button"
                        disabled={used || isBusy}
                        onClick={() => void handlePickTile(idx)}
                        className={`min-h-[40px] rounded-xl border-2 px-3.5 py-1 font-display text-[clamp(0.95rem,1.35vw,1.18rem)] font-bold transition ${
                          used
                            ? "border-slate-200 bg-slate-100 text-slate-400"
                            : "border-slate-300 bg-[#FFFBEB] text-[#0F172A] shadow-sm hover:border-slate-500 active:translate-y-0.5"
                        }`}
                      >
                        {token}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* One-tap Oral Self-Check Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-1.5">
              <span className="text-[clamp(0.78rem,1vw,0.9rem)] font-bold text-[#B91C1C]">
                {hintMsg || ""}
              </span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  void handleOneTapComplete(
                    currentItem.correctSentence ||
                      (isEnglish ? "I said it clearly 🌟" : "আমি স্পষ্টভাবে বলেছি 🌟"),
                    true,
                  )
                }
                className="inline-flex min-h-[38px] items-center gap-2 rounded-2xl border-2 border-[#16A34A] bg-[#DCFCE7] px-4 py-1 text-[clamp(0.82rem,1.1vw,0.98rem)] font-bold text-[#0F172A] shadow-sm transition hover:bg-[#BBF7D0] active:translate-y-0.5 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4 text-[#15803D]" />
                {isEnglish ? "I said it clearly 🌟" : "আমি স্পষ্টভাবে বলেছি 🌟"}
              </button>
            </div>
          </div>
        )}

        {/* 3. TAP CHOICE & COUNTING MATCH (Category 2: Mathematics) */}
        {(gameType === "tap_choice" || gameType === "counting_match") && currentItem && (
          <div
            className={`flex h-full min-h-0 flex-col justify-between gap-2 p-3 ${BRIGHT_CARD_CLS}`}
          >
            {/* Visual Question + Object Counting Area */}
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 text-center">
              <p className="line-clamp-2 font-display text-[clamp(1.35rem,2.4vw,2rem)] leading-tight font-bold text-[#0F172A]">
                {currentItem.question || currentItem.prompt || interactive.title}
              </p>

              {gameType === "counting_match" && typeof currentItem.count === "number" ? (
                <div className="flex max-h-[110px] flex-wrap items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-slate-200 bg-[#F8FAFC] px-4 py-2">
                  {Array.from({ length: Math.min(20, currentItem.count) }).map((_, i) => (
                    <img
                      key={i}
                      src={resolveCaWebpAsset(
                        currentItem.objectImage || currentItem.image || interactive.image,
                        "/allicon/pet_icons/13_butterfly.webp",
                      )}
                      alt=""
                      className="h-9 w-9 object-contain sm:h-11 sm:w-11"
                      onError={(e) => {
                        e.currentTarget.src = "/allicon/pet_icons/13_butterfly.webp";
                      }}
                    />
                  ))}
                </div>
              ) : (
                (currentItem.image || currentItem.objectImage || interactive.image) && (
                  <img
                    src={resolveCaWebpAsset(
                      currentItem.image || currentItem.objectImage || interactive.image,
                      "/allicon/infographic_shapes/puzzle_blocks.webp",
                    )}
                    alt={currentItem.question || "Visual prompt"}
                    className="h-20 w-auto max-w-[200px] object-contain sm:h-24"
                    onError={(e) => {
                      e.currentTarget.src = "/allicon/infographic_shapes/puzzle_blocks.webp";
                    }}
                  />
                )
              )}
            </div>

            {/* Large Touch-Friendly Number / Answer Cards */}
            <div className="space-y-1.5">
              <div
                className={`grid gap-2.5 ${
                  (currentItem.options?.length ?? 0) <= 2
                    ? "grid-cols-2"
                    : (currentItem.options?.length ?? 0) === 3
                      ? "grid-cols-3"
                      : "grid-cols-2 sm:grid-cols-4"
                }`}
              >
                {(currentItem.options ?? []).slice(0, 4).map((opt, idx) => {
                  const picked = selectedChoices[safeStep] === idx;
                  const isRight =
                    typeof currentItem.correctIndex === "number" &&
                    currentItem.correctIndex === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSelectChoice(idx)}
                      className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 font-display text-[clamp(1.05rem,1.6vw,1.35rem)] font-bold shadow-sm transition active:translate-y-0.5 ${
                        picked && isRight
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                          : picked
                            ? "border-[#DC2626] bg-[#FEE2E2] text-[#0F172A]"
                            : "border-slate-300 bg-[#FFFBEB] text-[#0F172A] hover:border-slate-500 hover:bg-white"
                      }`}
                    >
                      <span>{opt}</span>
                      {picked && isRight && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />
                      )}
                      {picked && !isRight && <X className="h-5 w-5 shrink-0 text-[#B91C1C]" />}
                    </button>
                  );
                })}
              </div>
              {hintMsg && (
                <p className="rounded-xl border border-[#DC2626] bg-[#FEE2E2] px-3 py-1 text-center text-[clamp(0.78rem,1vw,0.9rem)] font-bold text-[#0F172A]">
                  {hintMsg}
                </p>
              )}
            </div>
          </div>
        )}

        {/* 4. CREATIVE SORTING (Category 3: Science, Health, GK, Arts — Zero teacher grading) */}
        {gameType === "creative_sorting" && (
          <div
            className={`flex h-full min-h-0 flex-col justify-between gap-2 p-3 ${BRIGHT_CARD_CLS}`}
          >
            {(() => {
              const sortState = scoreCaInteractiveSorting(
                sortingSelected,
                items,
                itemSpec.maxMarks,
              );
              const colsClass =
                items.length <= 3
                  ? "grid-cols-3"
                  : items.length === 4
                    ? "grid-cols-2 sm:grid-cols-4"
                    : "grid-cols-3 sm:grid-cols-3";
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-[clamp(1.1rem,1.85vw,1.5rem)] leading-tight font-bold text-[#0F172A]">
                      {isEnglish
                        ? "Tap all positive / correct items below:"
                        : "সঠিক / ইতিবাচক সবগুলো ছবিতে ট্যাপ করে বাছাই করো:"}
                    </span>
                    <span className="rounded-xl border border-slate-300 bg-[#FFFBEB] px-2.5 py-0.5 text-[clamp(0.8rem,1vw,0.92rem)] font-bold text-[#0F172A] tabular-nums">
                      {isEnglish
                        ? `Selected: ${sortState.validSelected} / ${sortState.validTotal}`
                        : `সঠিক বাছাই: ${toBn(sortState.validSelected)} / ${toBn(sortState.validTotal)}টি`}
                    </span>
                  </div>

                  <div className={`grid min-h-0 flex-1 items-stretch gap-2.5 ${colsClass}`}>
                    {items.slice(0, 6).map((item, idx) => {
                      const itemKey = item.id || String(idx);
                      const chosen = sortingSelected.has(itemKey);
                      const isPositive = item.isCorrect !== false;
                      const cardImg = resolveCaWebpAsset(
                        item.icon || item.image || item.objectImage,
                        "/allicon/slidetitle_icons/icon_excersize.webp",
                      );
                      return (
                        <button
                          key={itemKey}
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleSortItem(itemKey)}
                          className={`flex min-h-0 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-2.5 text-center shadow-sm transition active:translate-y-0.5 ${
                            chosen && isPositive
                              ? "border-[#16A34A] bg-[#DCFCE7] text-[#0F172A]"
                              : chosen && !isPositive
                                ? "border-[#DC2626] bg-[#FEE2E2] text-[#0F172A]"
                                : "border-slate-200 bg-[#FFFFFF] text-[#0F172A] hover:border-slate-400 hover:bg-[#FFFBEB]"
                          }`}
                        >
                          <img
                            src={cardImg}
                            alt={item.label || ""}
                            className="h-11 w-11 object-contain sm:h-13 sm:w-13"
                            onError={(e) => {
                              e.currentTarget.src = "/allicon/slidetitle_icons/icon_excersize.webp";
                            }}
                          />
                          <span className="line-clamp-2 text-[clamp(0.88rem,1.2vw,1.08rem)] leading-tight font-bold">
                            {item.label || item.prompt || `আইটেম ${toBn(idx + 1)}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex min-h-[24px] items-center justify-center text-[clamp(0.8rem,1.05vw,0.95rem)] font-bold">
                    {sortState.allValidSelected ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#16A34A] bg-[#DCFCE7] px-3 py-0.5 text-[#0F172A]">
                        <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
                        {isEnglish
                          ? `Awesome! Full ${itemSpec.maxMarks} marks awarded automatically!`
                          : `চমৎকার! স্বয়ংক্রিয়ভাবে পূর্ণমান ${formatCaMarkBn(itemSpec.maxMarks)} নম্বর অর্জিত হয়েছে!`}
                      </span>
                    ) : hintMsg ? (
                      <span className="rounded-xl border border-[#DC2626] bg-[#FEE2E2] px-3 py-0.5 text-[#0F172A]">
                        {hintMsg}
                      </span>
                    ) : null}
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
