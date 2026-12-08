import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  FileCode2,
  History,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { AdminLoginCard } from "@/components/AdminLoginCard";
import { IconLibrary } from "@/components/IconLibrary";
import { SlideDeckPlayer } from "@/components/slides/SlideDeckPlayer";
import { SlideElementsEditor } from "@/components/slides/SlideElementsEditor";
import {
  BackgroundAndIconEditor,
  ImageUploadManager,
  YouTubeEmbedEditor,
} from "@/components/slides/SlideMediaEditor";
import { supabase } from "@/integrations/supabase/client";
import { toBn } from "@/lib/assessment-data";
import { isStaff, useAuth } from "@/lib/auth";
import { CURRICULUM } from "@/lib/curriculum";
import {
  CLASS1_ENGLISH_UNIT2_SUBUNITS,
  encodeChapterUnitValue,
  filterPeriodsForUnit,
  getSubjectChapterUnits,
  isClass1EnglishUnit2,
  parseChapterUnitValue,
  resolveChapterUnit,
} from "@/lib/chapter-units";
import { loadPeriods, type Period } from "@/lib/periods";
import {
  buildRemainingSlidesAiPrompt,
  cleanLessonTitle,
  computeSlideDisplayLabels,
  createSampleDeck,
  DEFAULT_DECLARATION_TEXTBOX_STYLE,
  DEFAULT_TEACHER_BADGE,
  DEFAULT_TEACHER_BIO,
  DEFAULT_TEACHER_DISTRICT,
  DEFAULT_TEACHER_NAME,
  DEFAULT_TEACHER_PHOTO,
  DEFAULT_TEACHER_SCHOOL_SHORT,
  DEFAULT_TEACHER_TITLE,
  DEFAULT_TEACHER_WHATSAPP,
  formatTextbookPageLabel,
  getDefaultStageBackground,
  getDefaultStageIcon,
  getStagePreset,
  insertPracticeSubSlide,
  isPartialSlidesInput,
  mergeRemainingSlidesJson,
  migrateDeckToV2,
  parseDeclarationDisplay,
  renumberSlides,
  SLIDE_AI_PROMPT,
  SLIDE_STAGE_OPTIONS,
  SLIDE_STAGES_16,
  SLIDE_TEXTBOX_COLOR_PRESETS,
  sortSlidesByStageOrder,
  syncDeckWithPeriodMetadata,
  validateDeckStages,
  validateSlideDeck,
  type CombinedIntroStageId,
  type LessonSlideDeck,
  type PeriodSyncContext,
  type SlideItem,
  type SlideStage16Id,
  type SlideStageId,
  type SlideTextBoxStyle,
  type SlideTransitionType,
} from "@/lib/slide-schema";
import {
  deleteSlideRow,
  fetchAllSlideRows,
  savePeriodSlide,
  toggleSlidePublished,
  type LessonSlideRecord,
} from "@/lib/slides-db";
import { chapterLabel } from "./tool.$code";

type Search = {
  c?: number | undefined;
  s?: number | undefined;
  k?: number | undefined;
  u?: number | undefined;
  p?: number | undefined;
};

type VersionSnapshot = {
  id: string;
  savedAt: string;
  label: string;
  json: string;
};

export const Route = createFileRoute("/admin_/slides")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const c = Number(s["c"]);
    const sub = Number(s["s"]);
    const k = Number(s["k"]);
    const u = Number(s["u"]);
    const p = Number(s["p"]);
    return {
      ...(Number.isInteger(c) && c >= 0 ? { c } : {}),
      ...(Number.isInteger(sub) && sub >= 0 ? { s: sub } : {}),
      ...(Number.isInteger(k) && k >= 0 ? { k } : {}),
      ...(Number.isInteger(u) && u >= 0 ? { u } : {}),
      ...(Number.isInteger(p) && p >= 0 ? { p } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "পাঠ উপস্থাপন স্লাইড (১৫ ধাপ) — এডমিন" },
      {
        name: "description",
        content: "১৫ ধাপের পাঠ উপস্থাপন স্লাইড এডিটর, AI সহায়তা, ছবি আপলোড, ভিডিও ও ১৬:৯ প্রিভিউ।",
      },
      { property: "og:title", content: "পাঠ উপস্থাপন স্লাইড (১৫ ধাপ)" },
      {
        property: "og:description",
        content: "১৫ ধাপের পাঠ উপস্থাপন স্লাইড এডিটর, AI সহায়তা, ছবি আপলোড, ভিডিও ও ১৬:৯ প্রিভিউ।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SlidesAdminPage,
});

const sel = "w-full rounded-xl border-2 border-border bg-card p-2 text-sm font-medium";
const inp = "w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-sm";

function SlidesAdminPage() {
  const search = Route.useSearch();
  const { user, roles, loading, signOut } = useAuth();

  const [c, setC] = useState(search.c ?? 0);
  const [s, setS] = useState(search.s ?? 0);
  const [k, setK] = useState(search.k ?? 0);
  const [u, setU] = useState<number | undefined>(search.u);
  const [pIdx, setPIdx] = useState(search.p ?? 0);

  const [periods, setPeriods] = useState<Period[]>([]);
  const [text, setText] = useState("");
  const [published, setPublished] = useState(true);
  const [tab, setTab] = useState<"form" | "code">("form");
  const [slideSubTab, setSlideSubTab] = useState<
    "basic" | "content" | "activity" | "animations" | "images" | "video" | "background"
  >("basic");
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [newStageToAdd, setNewStageToAdd] = useState<SlideStage16Id | CombinedIntroStageId>(
    "practice",
  );
  const [showPreview, setShowPreview] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [overflowMsg, setOverflowMsg] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; lines: string[] } | null>(null);
  const [rows, setRows] = useState<LessonSlideRecord[]>([]);
  const [rowsLoaded, setRowsLoaded] = useState(false);
  const [periodsLoadedKey, setPeriodsLoadedKey] = useState("");
  const [showPreparedPrompt, setShowPreparedPrompt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [teacherFullName, setTeacherFullName] = useState<string>("");
  const [historyList, setHistoryList] = useState<VersionSnapshot[]>([]);
  const codeTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastSyncedSelectionRef = useRef<string>("");
  const hydratedFromDbKeyRef = useRef<string>("");
  const hasManualEditRef = useRef(false);

  const activeUnit = resolveChapterUnit(c, s, k, u);
  const subjectUnits = useMemo(() => getSubjectChapterUnits(c, s), [c, s]);
  const chapterKey = `${activeUnit.c}/${activeUnit.s}/${activeUnit.k}`;
  const historyStorageKey = `slides_history_${chapterKey}_${pIdx}`;

  useEffect(() => {
    if (search.c !== undefined) setC(search.c);
    if (search.s !== undefined) setS(search.s);
    if (search.k !== undefined) setK(search.k);
    if (search.u !== undefined) setU(search.u);
    if (search.p !== undefined) setPIdx(search.p);
  }, [search.c, search.s, search.k, search.u, search.p]);

  useEffect(() => {
    let cancelled = false;
    loadPeriods(chapterKey).then((list) => {
      if (cancelled) return;
      setPeriods(list);
      setPeriodsLoadedKey(chapterKey);
    });
    return () => {
      cancelled = true;
    };
  }, [chapterKey]);

  useEffect(() => {
    if (!user?.id) return;
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.full_name) setTeacherFullName(data.full_name);
      });
  }, [user?.id]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(historyStorageKey);
      setHistoryList(raw ? (JSON.parse(raw) as VersionSnapshot[]) : []);
    } catch {
      setHistoryList([]);
    }
  }, [historyStorageKey]);

  const recordHistorySnapshot = useCallback(
    (label: string, jsonText: string) => {
      if (!jsonText.trim()) return;
      try {
        const entry: VersionSnapshot = {
          id: Date.now().toString(36),
          savedAt: new Date().toLocaleTimeString("bn-BD", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          label,
          json: jsonText,
        };
        setHistoryList((prev) => {
          const next = [entry, ...prev].slice(0, 8);
          localStorage.setItem(historyStorageKey, JSON.stringify(next));
          return next;
        });
      } catch {
        // ignore storage quota errors
      }
    },
    [historyStorageKey],
  );

  const loadRows = useCallback(async () => {
    const data = await fetchAllSlideRows();
    setRows(data);
    setRowsLoaded(true);
  }, []);

  useEffect(() => {
    if (isStaff(roles)) loadRows();
  }, [roles, loadRows]);

  const cls = CURRICULUM[activeUnit.c];
  const subj = cls?.subjects[activeUnit.s];
  const chapterName = activeUnit.title;

  const displayPeriods: Period[] = useMemo(() => {
    if (periods.length > 0) return periods;
    return [1, 2, 3, 4, 5].map((n) => ({
      label: `পিরিয়ড ${toBn(n)}`,
      title: chapterName || `পাঠ ${toBn(n)}`,
      tb: "",
      tg: "",
    }));
  }, [periods, chapterName]);

  const unitIndexedPeriods = useMemo(
    () => filterPeriodsForUnit(displayPeriods, activeUnit),
    [displayPeriods, activeUnit],
  );

  useEffect(() => {
    if (unitIndexedPeriods.length === 0) return;
    const valid = unitIndexedPeriods.some((x) => x.originalIndex === pIdx);
    if (!valid) setPIdx(unitIndexedPeriods[0]!.originalIndex);
  }, [unitIndexedPeriods, pIdx]);

  const currentPeriod = displayPeriods[pIdx] ?? unitIndexedPeriods[0]?.period ?? displayPeriods[0];

  const existingRow = useMemo(
    () => rows.find((r) => r.chapter_key === chapterKey && r.period_index === pIdx),
    [rows, chapterKey, pIdx],
  );

  const effectiveTeacherName =
    teacherFullName &&
    !/md\.?\s*mostafa\s*kamal/i.test(teacherFullName) &&
    teacherFullName !== "শ্রেণি শিক্ষক"
      ? teacherFullName
      : undefined;

  const periodSyncContext = useMemo<PeriodSyncContext>(
    () => ({
      className: cls?.name ?? "প্রথম",
      subjectName: subj?.name ?? "আমার বাংলা বই",
      chapterName,
      periodLabel: currentPeriod?.label ?? `পিরিয়ড ${toBn(pIdx + 1)}`,
      periodTitle: currentPeriod?.title ?? chapterName,
      teacherName: effectiveTeacherName,
      tb: currentPeriod?.tb || undefined,
      tg: currentPeriod?.tg || undefined,
      outcomes: currentPeriod?.outcomes || undefined,
      materials: currentPeriod?.materials || undefined,
      methods: currentPeriod?.methods || undefined,
      steps: currentPeriod?.steps || undefined,
    }),
    [
      cls?.name,
      subj?.name,
      chapterName,
      currentPeriod?.label,
      currentPeriod?.title,
      currentPeriod?.tb,
      currentPeriod?.tg,
      currentPeriod?.outcomes,
      currentPeriod?.materials,
      currentPeriod?.methods,
      currentPeriod?.steps,
      pIdx,
      effectiveTeacherName,
    ],
  );

  const preparedRemainingPrompt = useMemo(
    () => buildRemainingSlidesAiPrompt(periodSyncContext),
    [periodSyncContext],
  );

  // Automatically load saved deck OR sync default Slides 1-5 whenever Class/Subject/Chapter/Period changes
  useEffect(() => {
    if (loading || !isStaff(roles)) return;
    if (periodsLoadedKey !== chapterKey) return;

    const selectionKey = `${chapterKey}::${pIdx}`;
    const selectionChanged = lastSyncedSelectionRef.current !== selectionKey;

    if (selectionChanged) {
      lastSyncedSelectionRef.current = selectionKey;
      hasManualEditRef.current = false;

      if (existingRow) {
        hydratedFromDbKeyRef.current = selectionKey;
        setText(
          existingRow.deck ? JSON.stringify(existingRow.deck, null, 2) : existingRow.slide_url,
        );
        setPublished(existingRow.published);
        setActiveSlideIdx(0);
        setMsg(null);
      } else {
        hydratedFromDbKeyRef.current = "";
        const syncedStarter = syncDeckWithPeriodMetadata(null, periodSyncContext);
        setText(JSON.stringify(syncedStarter, null, 2));
        setPublished(true);
        setActiveSlideIdx(0);
        setMsg(null);
      }
      return;
    }

    if (
      rowsLoaded &&
      existingRow &&
      hydratedFromDbKeyRef.current !== selectionKey &&
      !hasManualEditRef.current
    ) {
      hydratedFromDbKeyRef.current = selectionKey;
      setText(existingRow.deck ? JSON.stringify(existingRow.deck, null, 2) : existingRow.slide_url);
      setPublished(existingRow.published);
      setActiveSlideIdx(0);
    }
  }, [
    loading,
    roles,
    periodsLoadedKey,
    chapterKey,
    pIdx,
    existingRow,
    rowsLoaded,
    periodSyncContext,
  ]);

  const parsedValidation = useMemo(() => {
    if (!text.trim()) return null;
    return validateSlideDeck(text);
  }, [text]);

  const previewDeck: LessonSlideDeck | null = parsedValidation?.ok ? parsedValidation.deck : null;

  const slideDisplayLabels = useMemo(
    () => (previewDeck ? computeSlideDisplayLabels(previewDeck.slides) : []),
    [previewDeck],
  );

  const stageCoverage = useMemo(
    () => (previewDeck ? validateDeckStages(previewDeck) : null),
    [previewDeck],
  );

  if (loading) return <main className="p-10" />;
  if (!user) {
    return (
      <main className="mx-auto max-w-md space-y-4 px-4 py-8">
        <Link to="/" className="inline-block text-sm font-bold text-primary underline">
          ← হোমে ফিরুন
        </Link>
        <AdminLoginCard redirectPath="/admin/slides" />
      </main>
    );
  }
  if (!isStaff(roles)) {
    return (
      <main className="mx-auto max-w-md space-y-4 px-4 py-10 text-center">
        <div className="card-play space-y-4 p-6">
          <p className="text-lg font-bold">এই পাতা শুধু এডমিন/শিক্ষকের জন্য।</p>
          <p className="text-sm text-muted-foreground">বর্তমানে লগইন করা: {user.email}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => signOut()}
              className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-pop-primary"
            >
              🔐 এডমিন অ্যাকাউন্ট দিয়ে লগইন করুন
            </button>
            <Link to="/" className="rounded-full bg-muted px-4 py-2 text-sm font-bold">
              হোম
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const updateDeck = (nextDeck: LessonSlideDeck) => {
    hasManualEditRef.current = true;
    setText(JSON.stringify(nextDeck, null, 2));
  };

  const syncSlides1To5Now = () => {
    const synced = syncDeckWithPeriodMetadata(previewDeck, periodSyncContext);
    updateDeck(synced);
    setShowPreview(true);
    setMsg({
      ok: true,
      lines: [
        "শ্রেণি, বিষয়, অধ্যায় ও পিরিয়ডের মেটাডাটা অনুযায়ী স্লাইড ১–৫ (শুভেচ্ছা, শিক্ষক ও পাঠ পরিচিতি, পাঠ ঘোষণা) সফলভাবে সিঙ্ক হয়েছে ✓",
      ],
    });
  };

  const loadSample = () => {
    const deck = createSampleDeck(periodSyncContext);
    updateDeck(deck);
    setActiveSlideIdx(0);
    setMsg({
      ok: true,
      lines: [
        "১৫ ধাপ ও ১৬:৯ ওয়াইডস্ক্রিন কাঠামোর (v2) পূর্ণাঙ্গ নমুনা স্লাইড লোড হয়েছে! প্রয়োজনমতো পরিবর্তন ও ছবি/ভিডিও যুক্ত করুন।",
      ],
    });
    setShowPreview(true);
  };

  const generateFullDeckWithAi = async () => {
    setAiBusy(true);
    setMsg(null);
    try {
      const baseDeck = syncDeckWithPeriodMetadata(previewDeck, periodSyncContext);
      const outcomesSlide = baseDeck.slides.find((sl) => sl.stage === "outcomes");
      const res = await fetch("/api/slides/ai-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "full_deck",
          className: periodSyncContext.className,
          subjectName: periodSyncContext.subjectName,
          chapterName,
          periodLabel: periodSyncContext.periodLabel,
          lessonTitle:
            cleanLessonTitle(currentPeriod?.title) || baseDeck.periodTitle || chapterName,
          textbookPage: formatTextbookPageLabel(currentPeriod?.tb) || currentPeriod?.tb,
          textbookGuide: currentPeriod?.tg,
          outcomes: outcomesSlide?.outcomes ?? [],
        }),
      });

      const out = (await res.json()) as {
        ok?: boolean;
        error?: string;
        data?: Array<Partial<SlideItem> & { stage?: string }>;
      };

      if (!res.ok || !out.ok || !Array.isArray(out.data)) {
        setMsg({
          ok: false,
          lines: [out.error || "Gemini AI দিয়ে পাঠ তৈরি করা যায়নি।"],
        });
        return;
      }

      if (text.trim()) recordHistorySnapshot("AI তৈরির আগে", text);

      const generatedByStage = new Map<string, Partial<SlideItem>>();
      for (const item of out.data) {
        if (item.stage) generatedByStage.set(item.stage, item);
      }

      const mergedSlides = baseDeck.slides.map((sl) => {
        if (
          sl.stage === "greeting" ||
          sl.stage === "teacher_intro" ||
          sl.stage === "intro" ||
          sl.stage === "thank_you"
        ) {
          return sl;
        }
        const gen = generatedByStage.get(sl.stage);
        if (!gen) return sl;
        if (sl.stage === "declaration") {
          return {
            ...sl,
            subtitle: gen.subtitle || sl.subtitle,
            body: sl.body || gen.body,
            speechText: sl.speechText || gen.speechText,
          };
        }
        return {
          ...sl,
          title: gen.title || sl.title,
          subtitle: gen.subtitle || sl.subtitle,
          body: gen.body ?? sl.body,
          speechText: gen.speechText || sl.speechText,
          ...(gen.outcomes?.length ? { outcomes: gen.outcomes } : {}),
          ...(gen.visuals?.length ? { visuals: gen.visuals } : {}),
          ...(gen.questions?.length ? { questions: gen.questions } : {}),
          ...(gen.readingLines?.length ? { readingLines: gen.readingLines } : {}),
          ...(gen.groups?.length ? { groups: gen.groups } : {}),
          ...(gen.evaluationPrompt ? { evaluationPrompt: gen.evaluationPrompt } : {}),
          ...(gen.evaluationOptions?.length ? { evaluationOptions: gen.evaluationOptions } : {}),
          ...(gen.homework ? { homework: gen.homework } : {}),
          ...(gen.videoSearchHint ? { videoSearchHint: gen.videoSearchHint } : {}),
        };
      });

      updateDeck({ ...baseDeck, slides: mergedSlides });
      setActiveSlideIdx(0);
      setShowPreview(true);
      setMsg({
        ok: true,
        lines: [
          "✨ স্লাইড ১, ২ ও ৫-এর মেটাডাটা সিঙ্ক রেখে Gemini AI দিয়ে বাকি ধাপগুলোর (শিখনফল, আবেগ সৃষ্টি ও অনুশীলন ৩–১৪) নির্দেশনা সফলভাবে তৈরি হয়েছে!",
        ],
      });
    } catch {
      setMsg({
        ok: false,
        lines: ["AI সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।"],
      });
    } finally {
      setAiBusy(false);
    }
  };

  const generateSingleStageWithAi = async (slideIdx: number) => {
    if (!previewDeck) return;
    const target = previewDeck.slides[slideIdx];
    if (!target) return;
    setAiBusy(true);
    setMsg(null);
    try {
      const outcomesSlide = previewDeck.slides.find((sl) => sl.stage === "outcomes");
      const res = await fetch("/api/slides/ai-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: target.stage === "warmup" ? "warmup" : "stage",
          stage: target.stage,
          className: cls?.name ?? previewDeck.className,
          subjectName: subj?.name ?? previewDeck.subjectName,
          chapterName,
          periodLabel: currentPeriod?.label ?? previewDeck.periodLabel,
          lessonTitle: currentPeriod?.title ?? previewDeck.periodTitle ?? chapterName,
          textbookPage: currentPeriod?.tb,
          outcomes: outcomesSlide?.outcomes ?? [],
        }),
      });
      const out = (await res.json()) as {
        ok?: boolean;
        error?: string;
        data?: Partial<SlideItem>;
      };
      if (!res.ok || !out.ok || !out.data) {
        setMsg({
          ok: false,
          lines: [out.error || "এই ধাপের জন্য AI কনটেন্ট তৈরি করা যায়নি।"],
        });
        return;
      }

      const gen = out.data;
      updateSlideInDeck(slideIdx, {
        title: gen.title || target.title,
        subtitle: gen.subtitle || target.subtitle,
        body: gen.body ?? target.body,
        speechText: gen.speechText || target.speechText,
        ...(gen.outcomes?.length ? { outcomes: gen.outcomes } : {}),
        ...(gen.visuals?.length ? { visuals: gen.visuals } : {}),
        ...(gen.questions?.length ? { questions: gen.questions } : {}),
        ...(gen.readingLines?.length ? { readingLines: gen.readingLines } : {}),
        ...(gen.groups?.length ? { groups: gen.groups } : {}),
        ...(gen.evaluationPrompt ? { evaluationPrompt: gen.evaluationPrompt } : {}),
        ...(gen.evaluationOptions?.length ? { evaluationOptions: gen.evaluationOptions } : {}),
        ...(gen.homework ? { homework: gen.homework } : {}),
        ...(gen.videoSearchHint ? { videoSearchHint: gen.videoSearchHint } : {}),
      });
      setMsg({
        ok: true,
        lines: [`✨ AI দিয়ে “${target.stageLabel}” স্লাইডটি আপডেট করা হয়েছে ✓`],
      });
    } catch {
      setMsg({
        ok: false,
        lines: ["AI সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।"],
      });
    } finally {
      setAiBusy(false);
    }
  };

  const loadExistingIntoEditor = (row: LessonSlideRecord) => {
    if (row.deck) {
      setText(JSON.stringify(row.deck, null, 2));
    } else {
      setText(row.slide_url);
    }
    setActiveSlideIdx(0);
    setPublished(row.published);
    setMsg({ ok: true, lines: ["সংরক্ষিত স্লাইড কোড এডিটরে লোড করা হয়েছে।"] });
    setShowPreview(true);
  };

  const applyMigrationToV2 = () => {
    if (!previewDeck) return;
    recordHistorySnapshot("v1 ব্যাকআপ", text);
    const migrated = migrateDeckToV2(previewDeck);
    updateDeck(migrated);
    setActiveSlideIdx(0);
    setMsg({
      ok: true,
      lines: [
        `সফলভাবে v2 (১৫ ধাপ) কাঠামোতে রূপান্তরিত হয়েছে ✓ — মোট ${toBn(migrated.slides.length)}টি স্লাইড। আগের সব তথ্য অক্ষুণ্ণ রয়েছে।`,
      ],
    });
  };

  const sortDeckBy16Stages = () => {
    if (!previewDeck) return;
    recordHistorySnapshot("ক্রম পরিবর্তনের আগে", text);
    const sorted = {
      ...previewDeck,
      slides: sortSlidesByStageOrder(previewDeck.slides),
    };
    updateDeck(sorted);
    setActiveSlideIdx(0);
    setMsg({ ok: true, lines: ["সব স্লাইড নির্ধারিত ১৫ ধাপের ক্রমে সাজানো ও পুনঃনম্বর করা হয়েছে ✓"] });
  };

  const checkCode = () => {
    const v = validateSlideDeck(text);
    if (v.ok) {
      const cov = validateDeckStages(v.deck);
      const totalStages = SLIDE_STAGES_16.length;
      const extraLines = [
        `কোড সঠিক ✓ — সংস্করণ v${toBn(v.deck.version)} · মোট ${toBn(v.deck.slides.length)}টি স্লাইড · কভারেজ ${toBn(totalStages - cov.missingStages.length)}/${toBn(totalStages)} ধাপ।`,
      ];
      if (cov.missingMandatory.length > 0) {
        extraLines.push(
          `⚠️ সতর্কতা: বাধ্যতামূলক ধাপ অনুপস্থিত — ${cov.missingMandatory.map((m) => m.stageLabel).join(", ")}`,
        );
      }
      setMsg({ ok: true, lines: extraLines });
      setShowPreview(true);
    } else {
      setMsg({ ok: false, lines: v.errors });
    }
    return v;
  };

  const formatJson = () => {
    const v = validateSlideDeck(text);
    if (v.ok) {
      updateDeck(v.deck);
      setMsg({ ok: true, lines: ["JSON সুন্দরভাবে ফরম্যাট করা হয়েছে ✓"] });
    } else {
      setMsg({ ok: false, lines: v.errors });
    }
  };

  const saveWithPublishFlag = async (publishState: boolean) => {
    const v = checkCode();
    if (!v.ok) return;
    const cov = validateDeckStages(v.deck);
    if (publishState && cov.missingMandatory.length > 0) {
      setMsg({
        ok: false,
        lines: [
          `প্রকাশ করার আগে বাধ্যতামূলক ধাপ যুক্ত করুন: ${cov.missingMandatory.map((m) => m.stageLabel).join(", ")}। চাইলে এখন 'খসড়া (Draft) সংরক্ষণ' করতে পারেন।`,
        ],
      });
      return;
    }

    setPublished(publishState);
    setBusy(true);
    recordHistorySnapshot(
      publishState ? "প্রকাশিত সংস্করণ" : "খসড়া সংস্করণ",
      JSON.stringify(v.deck, null, 2),
    );

    const { error } = await savePeriodSlide({
      chapterKey,
      periodIndex: pIdx,
      deck: v.deck,
      published: publishState,
      uploadedBy: user.id ?? null,
    });
    setBusy(false);
    if (error) {
      setMsg({ ok: false, lines: ["সংরক্ষণ হয়নি: " + error] });
    } else {
      setMsg({
        ok: true,
        lines: [
          publishState
            ? "স্লাইড সফলভাবে সংরক্ষণ ও প্রকাশিত হয়েছে! 🎉 এখন শিক্ষার্থী ও শিক্ষকরা ১৬:৯ প্লেয়ারে দেখতে পারবেন।"
            : "স্লাইড খসড়া (Draft) হিসেবে নিরাপদভাবে সংরক্ষিত হয়েছে।",
        ],
      });
      loadRows();
    }
  };

  const updateSlideInDeck = (slideIdx: number, patch: Partial<SlideItem>) => {
    if (!previewDeck) return;
    const nextSlides = previewDeck.slides.map((sl, i) =>
      i === slideIdx ? { ...sl, ...patch } : sl,
    );
    updateDeck({ ...previewDeck, slides: nextSlides });
  };

  const addSlideForStage = (stageId: SlideStage16Id | CombinedIntroStageId) => {
    const baseDeck: LessonSlideDeck =
      previewDeck ??
      createSampleDeck({
        className: cls?.name ?? "প্রথম",
        subjectName: subj?.name ?? "আমার বাংলা বই",
        chapterName,
        periodLabel: currentPeriod?.label ?? `পিরিয়ড ${toBn(pIdx + 1)}`,
        periodTitle: currentPeriod?.title ?? chapterName,
        teacherName: effectiveTeacherName,
        tb: currentPeriod?.tb || "২৬ পৃষ্ঠা",
      });

    const preset = getStagePreset(stageId);
    const introSeed: Partial<SlideItem> =
      stageId === "intro" || stageId === "teacher_intro"
        ? {
            teacherPhotoUrl: DEFAULT_TEACHER_PHOTO,
            teacherName: effectiveTeacherName || DEFAULT_TEACHER_NAME,
            teacherTitle: baseDeck.lessonMetadata?.teacherTitle || "সহকারী শিক্ষক",
            schoolName:
              baseDeck.lessonMetadata?.schoolName || "শিকড়ী সরকারি প্রাথমিক বিদ্যালয়, সাতক্ষীরা",
            teacherBio: DEFAULT_TEACHER_BIO,
            className: baseDeck.className || cls?.name,
            subjectName: baseDeck.subjectName || subj?.name,
            chapterName: baseDeck.chapterName || chapterName,
            periodLabel: baseDeck.periodLabel || currentPeriod?.label,
            textbookPage: currentPeriod?.tb || undefined,
          }
        : {};
    const declSeed: Partial<SlideItem> =
      stageId === "declaration"
        ? {
            title: "আজকের পাঠ ঘোষণা",
            subtitle: "চলো সবাই মিলে আনন্দের সাথে আজকের পাঠটি শিখি!",
            body: (currentPeriod?.title || "ছোটো - বড় তুলনা।").trim(),
            textBoxStyle: { ...DEFAULT_DECLARATION_TEXTBOX_STYLE, fontSize: 34 },
            speechText: `পাঠ শিরোনাম: ${currentPeriod?.title || "ছোটো - বড় তুলনা।"} চলো সবাই মিলে আনন্দের সাথে আজকের পাঠটি শিখি!`,
          }
        : {};
    const newSlide: SlideItem = {
      slideNumber: baseDeck.slides.length + 1,
      stepNumber: preset.stepNumber,
      stage: preset.stage,
      stageLabel: preset.stageLabel,
      emoji: preset.emoji,
      stageIcon: getDefaultStageIcon(preset.stage),
      title: preset.defaultTitle,
      body: "",
      speechText: preset.defaultTitle,
      background: getDefaultStageBackground(preset.stage, subj?.name),
      media: { images: [], video: null },
      ...introSeed,
      ...declSeed,
    };

    const nextSlides = renumberSlides([...baseDeck.slides, newSlide]);
    updateDeck({ ...baseDeck, slides: nextSlides });
    setActiveSlideIdx(nextSlides.length - 1);
    if (stageId === "intro" || stageId === "teacher_intro") setSlideSubTab("content");
    setMsg({ ok: true, lines: [`নতুন স্লাইড (${preset.stageLabel}) যুক্ত হয়েছে।`] });
  };

  const addPracticeSubSlide = () => {
    const baseDeck: LessonSlideDeck =
      previewDeck ??
      createSampleDeck({
        className: cls?.name ?? "প্রথম",
        subjectName: subj?.name ?? "আমার বাংলা বই",
        chapterName,
        periodLabel: currentPeriod?.label ?? `পিরিয়ড ${toBn(pIdx + 1)}`,
        periodTitle: currentPeriod?.title ?? chapterName,
        teacherName: effectiveTeacherName,
        tb: currentPeriod?.tb || "২৬ পৃষ্ঠা",
      });
    const { deck: updated, insertedIndex } = insertPracticeSubSlide(baseDeck);
    const nextLabels = computeSlideDisplayLabels(updated.slides);
    updateDeck(updated);
    setActiveSlideIdx(insertedIndex);
    setSlideSubTab("basic");
    setMsg({
      ok: true,
      lines: [
        `স্লাইড ৮-এর অধীনে নতুন অনুশীলন স্লাইড (${nextLabels[insertedIndex] ?? "৮.২"}) যুক্ত হয়েছে ✓`,
      ],
    });
  };

  const duplicateSlide = (idx: number) => {
    if (!previewDeck) return;
    const src = previewDeck.slides[idx];
    if (!src) return;
    const copy: SlideItem = {
      ...src,
      title: `${src.title} (কপি)`,
    };
    const nextSlides = [
      ...previewDeck.slides.slice(0, idx + 1),
      copy,
      ...previewDeck.slides.slice(idx + 1),
    ];
    const renumbered = renumberSlides(nextSlides);
    updateDeck({ ...previewDeck, slides: renumbered });
    setActiveSlideIdx(idx + 1);
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    if (!previewDeck) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= previewDeck.slides.length) return;
    const nextSlides = [...previewDeck.slides];
    const [moved] = nextSlides.splice(idx, 1);
    if (!moved) return;
    nextSlides.splice(targetIdx, 0, moved);
    updateDeck({ ...previewDeck, slides: renumberSlides(nextSlides) });
    setActiveSlideIdx(targetIdx);
  };

  const deleteSlideAt = (idx: number) => {
    if (!previewDeck || previewDeck.slides.length <= 1) {
      setMsg({ ok: false, lines: ["কমপক্ষে ১টি স্লাইড থাকতে হবে।"] });
      return;
    }
    const nextSlides = renumberSlides(previewDeck.slides.filter((_, i) => i !== idx));
    updateDeck({ ...previewDeck, slides: nextSlides });
    setActiveSlideIdx(Math.max(0, Math.min(idx, nextSlides.length - 1)));
  };

  const copyPrompt = () => {
    const ctxHeader = `শ্রেণি: ${cls?.name ?? ""}\nবিষয়: ${subj?.name ?? ""}\nঅধ্যায়: ${chapterName}\nপিরিয়ড: ${currentPeriod?.label ?? ""} — ${cleanLessonTitle(currentPeriod?.title)}\nপাঠ্যবই পৃষ্ঠা: ${formatTextbookPageLabel(currentPeriod?.tb) || currentPeriod?.tb || "নির্দিষ্ট পৃষ্ঠা"}\n\n`;
    void navigator.clipboard.writeText(ctxHeader + SLIDE_AI_PROMPT);
    setMsg({ ok: true, lines: ["এই পিরিয়ডের তথ্যসহ পূর্ণাঙ্গ ১৫-ধাপের AI প্রম্পট কপি হয়েছে ✓"] });
  };

  const copyRemainingSlidesPrompt = () => {
    void navigator.clipboard.writeText(preparedRemainingPrompt);
    setMsg({
      ok: true,
      lines: [
        "স্লাইড ১, ২ ও ৫-এর সিঙ্ককৃত তথ্যসহ বাকি স্লাইড (৩–৪ ও ৬–১৪) বিল্ড করার AI প্রম্পট কপি হয়েছে ✓ — যেকোনো AI থেকে প্রাপ্ত JSON নিচে পেস্ট বা ফাইল আপলোড করুন।",
      ],
    });
  };

  const openSupportedCodeInput = () => {
    setTab("code");
    requestAnimationFrame(() => {
      codeTextareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      codeTextareaRef.current?.focus();
    });
  };

  const copySupportedSampleJson = () => {
    const deck = createSampleDeck(periodSyncContext);
    void navigator.clipboard.writeText(JSON.stringify(deck, null, 2));
    setMsg({
      ok: true,
      lines: [
        "এই পিরিয়ডের সাপোর্টেড ১৫-ধাপের পূর্ণাঙ্গ JSON কোড কপি হয়েছে ✓ — চাইলে এডিট করে পেস্ট করতে পারেন।",
      ],
    });
  };

  const mergeRemainingCodeIntoDeck = (rawJsonInput?: string, sourceLabel?: string) => {
    const payload = rawJsonInput ?? text;
    const baseDeck = syncDeckWithPeriodMetadata(previewDeck, periodSyncContext);
    const merged = mergeRemainingSlidesJson(payload, baseDeck, { preserveSyncedDefaults: true });
    if (!merged.ok) {
      setMsg({ ok: false, lines: merged.errors });
      return false;
    }
    if (text.trim()) recordHistorySnapshot("বাকি স্লাইড মার্জের আগে", text);
    updateDeck(merged.deck);
    setActiveSlideIdx(0);
    setShowPreview(true);
    setMsg({
      ok: true,
      lines: [
        `${sourceLabel ? `“${sourceLabel}” থেকে ` : ""}বাকি ${toBn(merged.mergedCount)}টি স্লাইড বর্তমান পিরিয়ডের স্লাইড ১–৫-এর সাথে সফলভাবে মার্জ ও সিঙ্ক হয়েছে ✓ — মোট ${toBn(merged.deck.slides.length)}টি স্লাইড।`,
      ],
    });
    return true;
  };

  const handleJsonFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      hasManualEditRef.current = true;
      setTab("code");
      if (isPartialSlidesInput(content)) {
        mergeRemainingCodeIntoDeck(content, file.name);
        return;
      }
      setText(content);
      const v = validateSlideDeck(content);
      if (v.ok) {
        const synced = syncDeckWithPeriodMetadata(v.deck, periodSyncContext);
        updateDeck(synced);
        setActiveSlideIdx(0);
        setShowPreview(true);
        setMsg({
          ok: true,
          lines: [
            `“${file.name}” সফলভাবে লোড, যাচাই ও বর্তমান পিরিয়ডের সাথে সিঙ্ক হয়েছে ✓ — মোট ${toBn(synced.slides.length)}টি স্লাইড।`,
          ],
        });
      } else {
        setMsg({ ok: false, lines: v.errors });
      }
    } catch {
      setMsg({ ok: false, lines: ["JSON ফাইলটি পড়া যায়নি।"] });
    } finally {
      e.target.value = "";
    }
  };

  const validateAndOpenVisual = () => {
    if (isPartialSlidesInput(text)) {
      if (mergeRemainingCodeIntoDeck(text)) {
        setTab("form");
      }
      return;
    }
    const v = checkCode();
    if (v.ok) {
      setActiveSlideIdx(0);
      setTab("form");
    }
  };

  const safeSlideIdx = previewDeck
    ? Math.min(activeSlideIdx, Math.max(0, previewDeck.slides.length - 1))
    : 0;
  const activeSlide = previewDeck?.slides[safeSlideIdx];
  const classNumber = Math.min(5, Math.max(1, c + 1));
  const lessonSlug = `ch-${k + 1}-p-${pIdx + 1}`;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/admin" className="text-primary underline">
            ← এডমিন
          </Link>
          <h1 className="text-2xl font-extrabold sm:text-3xl">
            পাঠ উপস্থাপন স্লাইড এডিটর (১৫ ধাপ · ১৬:৯)
          </h1>
        </div>
        <Link
          to="/slides"
          search={{
            c: activeUnit.c,
            s: activeUnit.s,
            k: activeUnit.k,
            ...(activeUnit.u !== undefined ? { u: activeUnit.u } : {}),
            p: pIdx,
          }}
          className="rounded-full bg-secondary px-4 py-1.5 text-sm font-bold text-secondary-foreground shadow-pop"
        >
          🎞️ প্লেয়ার পাতা দেখুন
        </Link>
      </div>

      {/* Step 1: Class / Subject / Chapter / Period Selector */}
      <section className="card-play space-y-4 p-5">
        <h2 className="font-display text-xl font-bold">১. শ্রেণি, বিষয়, অধ্যায় ও পিরিয়ড নির্বাচন</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-sm font-semibold">
            <span>শ্রেণি</span>
            <select
              className={sel}
              value={c}
              onChange={(e) => {
                setC(+e.target.value);
                setS(0);
                setK(0);
                setU(undefined);
                setPIdx(0);
              }}
            >
              {CURRICULUM.map((x, i) => (
                <option key={i} value={i}>
                  {x.name} শ্রেণি
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold">
            <span>বিষয়</span>
            <select
              className={sel}
              value={s}
              onChange={(e) => {
                setS(+e.target.value);
                setK(0);
                setU(undefined);
                setPIdx(0);
              }}
            >
              {cls?.subjects.map((x, i) => (
                <option key={i} value={i}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold">
            <span>অধ্যায় / ইউনিট</span>
            <select
              className={sel}
              value={encodeChapterUnitValue(activeUnit.k, activeUnit.u)}
              onChange={(e) => {
                const parsed = parseChapterUnitValue(e.target.value);
                setK(parsed.k);
                setU(parsed.u);
                setPIdx(0);
              }}
            >
              {subjectUnits.map((un) => {
                const val = encodeChapterUnitValue(un.k, un.u);
                return (
                  <option key={val} value={val}>
                    {un.title}
                  </option>
                );
              })}
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold">
            <span>বিদ্যমান পিরিয়ড</span>
            <select className={sel} value={pIdx} onChange={(e) => setPIdx(+e.target.value)}>
              {unitIndexedPeriods.map(({ period: pr, originalIndex }) => {
                const saved = rows.some(
                  (r) => r.chapter_key === chapterKey && r.period_index === originalIndex,
                );
                return (
                  <option key={originalIndex} value={originalIndex}>
                    {pr.label} — {pr.title.slice(0, 32)} {saved ? "✓" : ""}
                  </option>
                );
              })}
            </select>
          </label>
        </div>

        {currentPeriod && (
          <div className="space-y-3 rounded-xl bg-muted/60 p-3.5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="font-bold">
                  {currentPeriod.label}:{" "}
                  {cleanLessonTitle(currentPeriod.title) || currentPeriod.title}
                </p>
                {(currentPeriod.tb || currentPeriod.tg) && (
                  <p className="text-xs text-muted-foreground">
                    {[
                      formatTextbookPageLabel(currentPeriod.tb) &&
                        `📘 পাঠ্যবই: ${formatTextbookPageLabel(currentPeriod.tb)}`,
                      currentPeriod.tg && `📗 শিক্ষক সহায়িকা: ${currentPeriod.tg}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {historyList.length > 0 && (
                  <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs">
                    <History className="h-3.5 w-3.5 text-primary" />
                    <select
                      aria-label="সংস্করণ ইতিহাস পুনরুদ্ধার"
                      defaultValue=""
                      onChange={(e) => {
                        const snap = historyList.find((h) => h.id === e.target.value);
                        if (snap) {
                          hasManualEditRef.current = true;
                          setText(snap.json);
                          setMsg({
                            ok: true,
                            lines: [
                              `ইতিহাস থেকে “${snap.label} (${snap.savedAt})” পুনরুদ্ধার করা হয়েছে।`,
                            ],
                          });
                        }
                        e.target.value = "";
                      }}
                      className="bg-transparent text-xs font-bold focus:outline-none"
                    >
                      <option value="">ইতিহাস ({toBn(historyList.length)})…</option>
                      {historyList.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.savedAt} — {h.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {existingRow && (
                  <button
                    type="button"
                    onClick={() => loadExistingIntoEditor(existingRow)}
                    className="rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary"
                  >
                    সংরক্ষিত স্লাইড এডিটরে আনুন ↺
                  </button>
                )}
              </div>
            </div>

            {/* Slides 1-5 Metadata Sync Overview */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5 text-[11px] font-bold">
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-900">
                ✓ ১. শুভেচ্ছা (ডিফল্ট সিঙ্ক)
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-900">
                ✓ ২. শিক্ষক ও পাঠ পরিচিতি (মেটাডাটা সিঙ্ক)
              </span>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">
                ৩. শিখনফল (ডিফল্ট · AI/JSON-এ পাঠভিত্তিক)
              </span>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">
                ৪. আবেগ সৃষ্টি (ডিফল্ট · AI/JSON-এ পাঠভিত্তিক)
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-900">
                ✓ ৫. পাঠ ঘোষণা (মেটাডাটা থেকে সিঙ্ক)
              </span>
            </div>
          </div>
        )}

        {/* Master Prompt Card for PPTX/PDF to Remaining Slides (6-14) */}
        <div className="space-y-3 rounded-2xl border-2 border-primary/30 bg-primary/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-display text-base font-extrabold text-primary">
                📌 জেনারেটিভ AI মাস্টার প্রম্পট (PPTX/PDF থেকে বাকি স্লাইড ৬–১৪ তৈরির জন্য)
              </p>
              <p className="text-xs text-muted-foreground">
                স্লাইড ১–৫ মেটাডাটা থেকে স্বয়ংক্রিয়ভাবে সিঙ্ক হয়। এই প্রম্পট কপি করে আপনার পিরিয়ডের
                PPTX/PDF নোটসহ যেকোনো AI-কে দিলে কেবল স্লাইড ৬–১৪ (অনুশীলন, কাজ, একক/জোড়ায়/দলীয় কাজ,
                মূল্যায়ন, বাড়ির কাজ) কোডিং করে দেবে।
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyRemainingSlidesPrompt}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground shadow-pop-primary"
              >
                <Copy className="h-4 w-4" /> 📋 মাস্টার প্রম্পট কপি করুন
              </button>
              <button
                type="button"
                onClick={() => setShowPreparedPrompt((prev) => !prev)}
                className="rounded-full border border-border bg-background px-3 py-2 text-xs font-bold text-foreground hover:border-primary"
              >
                {showPreparedPrompt ? "প্রম্পট লুকান ▲" : "👁️ প্রম্পট প্রিভিউ ▼"}
              </button>
            </div>
          </div>

          {showPreparedPrompt && (
            <pre className="max-h-64 overflow-auto rounded-xl border border-border bg-background p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground">
              {preparedRemainingPrompt}
            </pre>
          )}
        </div>
      </section>

      {/* Step 2: 16-Stage Editor & JSON Input */}
      <section className="card-play space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">
            ২. ১৫ ধাপ স্লাইড এডিটর, AI সহায়তা, ছবি আপলোড ও ভিডিও
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                if (!previewDeck && !text.trim()) loadSample();
                setTab("form");
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-bold ${
                tab === "form"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              🧩 ভিজ্যুয়াল ১৫-ধাপ এডিটর
            </button>
            <button
              type="button"
              onClick={() => setTab("code")}
              className={`rounded-full px-4 py-1.5 text-sm font-bold ${
                tab === "code"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              💻 JSON কোড
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={syncSlides1To5Now}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-emerald-500/40 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 sm:text-sm"
          >
            🔄 স্লাইড ১–৫ মেটাডাটা সিঙ্ক
          </button>
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => void generateFullDeckWithAi()}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground shadow-pop-primary disabled:opacity-60 sm:text-sm"
          >
            <Sparkles className="h-4 w-4" />
            {aiBusy ? "AI তৈরি করছে…" : "✨ AI দিয়ে পুরো পাঠ তৈরি"}
          </button>
          <button
            type="button"
            onClick={copyRemainingSlidesPrompt}
            className="rounded-full bg-secondary px-4 py-2 text-xs font-bold text-secondary-foreground shadow-pop sm:text-sm"
          >
            📋 বাকি স্লাইডের AI প্রম্পট কপি
          </button>
          <button
            type="button"
            onClick={() => setShowPreparedPrompt((prev) => !prev)}
            className="rounded-full border border-border bg-background px-3.5 py-2 text-xs font-bold text-foreground hover:border-primary sm:text-sm"
          >
            {showPreparedPrompt ? "প্রম্পট লুকান ▲" : "👁️ প্রস্তুত AI প্রম্পট দেখুন ▼"}
          </button>
          <button
            type="button"
            onClick={openSupportedCodeInput}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-primary/40 bg-primary/10 px-4 py-2 text-xs font-bold text-primary transition hover:bg-primary/20 sm:text-sm"
          >
            <FileCode2 className="h-4 w-4" /> 📥 বাকি/পূর্ণাঙ্গ JSON ইনপুট
          </button>
          <button
            type="button"
            onClick={loadSample}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-bold text-accent-foreground shadow-pop sm:text-sm"
          >
            <Sparkles className="h-4 w-4" /> ডিফল্ট টেমপ্লেট রিসেট
          </button>
          {previewDeck &&
            (previewDeck.version === 1 || (stageCoverage?.missingStages.length ?? 0) > 0) && (
              <button
                type="button"
                onClick={applyMigrationToV2}
                className="rounded-full bg-primary/15 px-4 py-2 text-xs font-bold text-primary sm:text-sm"
              >
                🔄 v2 (১৫ ধাপ)-এ রূপান্তর (Migrate)
              </button>
            )}
          {previewDeck && (stageCoverage?.orderWarnings.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={sortDeckBy16Stages}
              className="rounded-full bg-secondary px-4 py-2 text-xs font-bold text-secondary-foreground sm:text-sm"
            >
              ↕️ ১৫ ধাপের ক্রমে সাজান
            </button>
          )}
          <button
            type="button"
            onClick={copyPrompt}
            className="rounded-full bg-muted px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted/80 sm:text-sm"
          >
            📋 ১৫-ধাপ পূর্ণ প্রম্পট কপি
          </button>
        </div>

        {/* Collapsible Period-Synced AI Prompt Preview Box */}
        {showPreparedPrompt && (
          <div className="space-y-2 rounded-2xl border-2 border-primary/30 bg-primary/5 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-primary sm:text-sm">
                  🤖 বাকি স্লাইড (৩–৪ ও ৬–১৪) বিল্ড করার প্রস্তুতকৃত AI প্রম্পট
                </p>
                <p className="text-[11px] text-muted-foreground">
                  বর্তমান শ্রেণি, বিষয়, অধ্যায় ও পিরিয়ড সিঙ্ক করা আছে — কপি করে যেকোনো AI থেকে পাওয়া
                  JSON নিচে পেস্ট বা ফাইল আপলোড করলেই স্লাইড ১–৫-এর সাথে মার্জ হয়ে যাবে।
                </p>
              </div>
              <button
                type="button"
                onClick={copyRemainingSlidesPrompt}
                className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground"
              >
                <Copy className="h-3.5 w-3.5" /> প্রম্পট কপি করুন
              </button>
            </div>
            <pre className="max-h-56 overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-foreground">
              {preparedRemainingPrompt}
            </pre>
          </div>
        )}

        {/* 15-Stage Pedagogical Coverage Checklist */}
        {previewDeck && stageCoverage && (
          <div className="space-y-2 rounded-2xl border-2 border-border bg-muted/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold">
                ১৫টি পাঠদান ধাপের অবস্থা:{" "}
                {toBn(SLIDE_STAGES_16.length - stageCoverage.missingStages.length)} /{" "}
                {toBn(SLIDE_STAGES_16.length)}টি উপস্থিত
                {previewDeck.version === 1 && " (পুরোনো v1 ডেক)"}
              </p>
              {stageCoverage.missingMandatory.length > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-0.5 text-[11px] font-bold text-destructive">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  বাধ্যতামূলক অনুপস্থিত:{" "}
                  {stageCoverage.missingMandatory.map((m) => m.stageLabel).join(", ")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  <CheckCircle2 className="h-3.5 w-3.5" /> প্রকাশের জন্য প্রস্তুত
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {SLIDE_STAGES_16.map((st) => {
                const present = stageCoverage.presentStages.includes(st.stage);
                return (
                  <button
                    key={st.stage}
                    type="button"
                    title={
                      present ? `${st.stageLabel} যুক্ত আছে` : `${st.stageLabel} যুক্ত করতে চাপ দিন`
                    }
                    onClick={() => {
                      if (present) {
                        const firstIdx = previewDeck.slides.findIndex(
                          (sl) =>
                            sl.stage === st.stage ||
                            (st.stage === "teacher_intro" && sl.stage === "intro"),
                        );
                        if (firstIdx >= 0) {
                          setActiveSlideIdx(firstIdx);
                          setTab("form");
                        }
                      } else {
                        addSlideForStage(st.stage);
                        setTab("form");
                      }
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      present
                        ? "bg-primary/15 text-primary hover:bg-primary/25"
                        : st.required
                          ? "border border-destructive/50 bg-destructive/10 text-destructive"
                          : "border border-border bg-background text-muted-foreground hover:border-primary"
                    }`}
                  >
                    {present ? "✓" : "+"} {toBn(st.stepNumber)}. {st.stageLabel}
                    {st.required && !present ? " *" : ""}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === "code" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-primary/25 bg-primary/5 p-3">
              <div className="space-y-0.5">
                <p className="text-xs font-extrabold text-primary sm:text-sm">
                  বাকি স্লাইড অথবা পূর্ণাঙ্গ স্লাইডের JSON কোড ইনপুট করুন (v1 / v2 / v3)
                </p>
                <p className="text-xs text-muted-foreground">
                  বাকি স্লাইডের আংশিক JSON (`&#123; "slides": [...] &#125;` বা `[...]`) পেস্ট বা
                  `.json` ফাইল আপলোড করলেই বর্তমান পিরিয়ডের স্লাইড ১–৫-এর সাথে স্বয়ংক্রিয়ভাবে মার্জ ও
                  সিঙ্ক হয়ে যাবে।
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-border bg-card px-3 py-1.5 text-xs font-bold hover:border-primary">
                  <Upload className="h-3.5 w-3.5" />
                  <span>.json ফাইল আপলোড</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleJsonFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={copySupportedSampleJson}
                  className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-secondary-foreground"
                >
                  <Copy className="h-3.5 w-3.5" /> সাপোর্টেড নমুনা কোড কপি
                </button>
              </div>
            </div>
            <textarea
              ref={codeTextareaRef}
              value={text}
              onChange={(e) => {
                hasManualEditRef.current = true;
                setText(e.target.value);
              }}
              rows={18}
              placeholder='এখানে বাকি স্লাইডের JSON ({ "slides": [...] } / [...]) অথবা পূর্ণাঙ্গ ১৫ ধাপের JSON কোড পেস্ট করুন, কিংবা উপরে ".json ফাইল আপলোড" করুন…'
              className="w-full rounded-xl border-2 border-border bg-background p-3 font-mono text-xs leading-relaxed focus:border-primary focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={validateAndOpenVisual}
                disabled={!text.trim()}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> কোড যাচাই ও ভিজ্যুয়াল এডিটরে খুলুন
              </button>
              <button
                type="button"
                onClick={() => {
                  if (mergeRemainingCodeIntoDeck(text)) {
                    setTab("form");
                  }
                }}
                disabled={!text.trim()}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/40 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
              >
                🧩 বাকি স্লাইড মার্জ করুন (১–৫ সিঙ্ক রেখে)
              </button>
              <button
                type="button"
                onClick={formatJson}
                disabled={!text.trim()}
                className="rounded-full bg-muted px-3 py-1.5 text-xs font-bold disabled:opacity-50"
              >
                ফরম্যাট করুন
              </button>
              <button
                type="button"
                onClick={() => {
                  hasManualEditRef.current = true;
                  setText("");
                  setMsg(null);
                }}
                disabled={!text.trim()}
                className="rounded-full bg-destructive/10 px-3 py-1.5 text-xs font-bold text-destructive disabled:opacity-50"
              >
                কোড মুছে ফেলুন
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {!previewDeck ? (
              <div className="space-y-2 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
                <p className="font-bold">ভিজ্যুয়াল এডিটর ব্যবহার করতে বৈধ JSON কোড প্রয়োজন।</p>
                <button
                  type="button"
                  onClick={loadSample}
                  className="rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground"
                >
                  নমুনা ১৫ স্লাইড তৈরি করুন
                </button>
              </div>
            ) : (
              <>
                {/* Slide selector pills + Add Practice 8.x + Add Any Stage */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-muted/20 p-3">
                  <div className="flex flex-wrap gap-1.5">
                    {previewDeck.slides.map((sl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveSlideIdx(idx)}
                        className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                          idx === safeSlideIdx
                            ? "bg-primary text-primary-foreground shadow-pop"
                            : sl.stage === "practice"
                              ? "border border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100"
                              : "bg-background text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {slideDisplayLabels[idx] ?? toBn(idx + 1)}. {sl.emoji}{" "}
                        {sl.stageLabel.slice(0, 14)}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={addPracticeSubSlide}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white shadow-xs hover:bg-amber-600"
                    >
                      <Plus className="h-3.5 w-3.5" /> অনুশীলন স্লাইড যুক্ত করুন (৮.x)
                    </button>
                    <select
                      aria-label="নতুন স্লাইডের ধাপ"
                      value={newStageToAdd}
                      onChange={(e) =>
                        setNewStageToAdd(e.target.value as SlideStage16Id | CombinedIntroStageId)
                      }
                      className="rounded-full border border-border bg-background px-3 py-1 text-xs font-bold"
                    >
                      {SLIDE_STAGE_OPTIONS.map((st) => (
                        <option key={st.stage} value={st.stage}>
                          {toBn(st.stepNumber)}. {st.stageLabel}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => addSlideForStage(newStageToAdd)}
                      className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground"
                    >
                      <Plus className="h-3.5 w-3.5" /> স্লাইড যোগ
                    </button>
                  </div>
                </div>

                {activeSlide && (
                  <div className="space-y-4 rounded-2xl border-2 border-border bg-muted/15 p-4">
                    {/* Active Slide Header & Order Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                      <div>
                        <p className="font-display text-lg font-extrabold text-primary">
                          স্লাইড {slideDisplayLabels[safeSlideIdx] ?? toBn(activeSlide.slideNumber)}{" "}
                          — {activeSlide.stageLabel}
                        </p>
                        <span className="text-xs text-muted-foreground">
                          ধাপ {toBn(getStagePreset(activeSlide.stage).stepNumber)} /{" "}
                          {toBn(SLIDE_STAGES_16.length)} · মোট স্লাইড{" "}
                          {toBn(previewDeck.slides.length)}টি
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeSlide.stage !== "greeting" &&
                          activeSlide.stage !== "teacher_intro" &&
                          activeSlide.stage !== "intro" &&
                          activeSlide.stage !== "thank_you" && (
                            <button
                              type="button"
                              disabled={aiBusy}
                              onClick={() => void generateSingleStageWithAi(safeSlideIdx)}
                              className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground disabled:opacity-50"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              {aiBusy ? "তৈরি হচ্ছে…" : "AI দিয়ে এই ধাপ পূরণ"}
                            </button>
                          )}
                        <button
                          type="button"
                          disabled={safeSlideIdx === 0}
                          onClick={() => moveSlide(safeSlideIdx, -1)}
                          className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-bold disabled:opacity-40"
                        >
                          <ArrowUp className="h-3.5 w-3.5" /> আগে নিন
                        </button>
                        <button
                          type="button"
                          disabled={safeSlideIdx === previewDeck.slides.length - 1}
                          onClick={() => moveSlide(safeSlideIdx, 1)}
                          className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-bold disabled:opacity-40"
                        >
                          <ArrowDown className="h-3.5 w-3.5" /> পরে নিন
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateSlide(safeSlideIdx)}
                          className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-bold"
                        >
                          <Copy className="h-3.5 w-3.5" /> ডুপ্লিকেট
                        </button>
                        <button
                          type="button"
                          disabled={previewDeck.slides.length <= 1}
                          onClick={() => deleteSlideAt(safeSlideIdx)}
                          className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-1 text-xs font-bold text-destructive disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> মুছুন
                        </button>
                      </div>
                    </div>

                    {/* Slide Sub-Tabs */}
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: "basic", label: "১. মৌলিক তথ্য" },
                          { id: "content", label: "২. মূল লেখা ও পরিচিতি" },
                          { id: "activity", label: "৩. শিখন কার্যক্রম" },
                          {
                            id: "animations",
                            label: `৪. অ্যানিমেশন ও ট্রিগার (${toBn(activeSlide.elements?.length ?? 0)})`,
                          },
                          {
                            id: "images",
                            label: `৫. ছবি আপলোড (${toBn(activeSlide.media?.images?.length ?? 0)})`,
                          },
                          {
                            id: "video",
                            label: activeSlide.media?.video
                              ? "৬. YouTube ভিডিও ✓"
                              : "৬. YouTube ভিডিও",
                          },
                          {
                            id: "background",
                            label: "৭. ব্যাকগ্রাউন্ড ও আইকন",
                          },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSlideSubTab(t.id)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                            slideSubTab === t.id
                              ? "bg-primary text-primary-foreground"
                              : "bg-card text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {/* Sub-Tab 1: Basic Info */}
                    {slideSubTab === "basic" && (
                      <div className="space-y-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="space-y-1 text-xs font-bold">
                            <span>পাঠদান ধাপ (Stage)</span>
                            <select
                              className={inp}
                              value={activeSlide.stage}
                              onChange={(e) => {
                                const nextStage = e.target.value as SlideStageId;
                                const preset = getStagePreset(nextStage);
                                const prevDefaultIcon = getDefaultStageIcon(activeSlide.stage);
                                const shouldUpdateIcon =
                                  !activeSlide.stageIcon ||
                                  activeSlide.stageIcon === prevDefaultIcon;
                                const shouldUpdateBg =
                                  !activeSlide.background || activeSlide.background.mode === "auto";
                                updateSlideInDeck(safeSlideIdx, {
                                  stage: nextStage,
                                  stepNumber: preset.stepNumber,
                                  stageLabel: preset.stageLabel,
                                  emoji: activeSlide.emoji || preset.emoji,
                                  ...(shouldUpdateIcon
                                    ? { stageIcon: getDefaultStageIcon(nextStage) }
                                    : {}),
                                  ...(shouldUpdateBg
                                    ? {
                                        background: getDefaultStageBackground(
                                          nextStage,
                                          subj?.name,
                                        ),
                                      }
                                    : {}),
                                });
                              }}
                            >
                              {SLIDE_STAGE_OPTIONS.map((st) => (
                                <option key={st.stage} value={st.stage}>
                                  {toBn(st.stepNumber)}. {st.stageLabel}
                                </option>
                              ))}
                              {!SLIDE_STAGE_OPTIONS.some(
                                (st) => st.stage === activeSlide.stage,
                              ) && (
                                <option value={activeSlide.stage}>
                                  পুরোনো ধাপ: {activeSlide.stageLabel}
                                </option>
                              )}
                            </select>
                          </label>
                          <label className="space-y-1 text-xs font-bold">
                            <span>ইমোজি</span>
                            <input
                              className={inp}
                              value={activeSlide.emoji ?? ""}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  emoji: e.target.value || undefined,
                                })
                              }
                            />
                          </label>
                          <label className="space-y-1 text-xs font-bold">
                            <span>শিরোনাম (Title)</span>
                            <input
                              className={inp}
                              value={activeSlide.title}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, { title: e.target.value })
                              }
                            />
                          </label>
                          <label className="space-y-1 text-xs font-bold">
                            <span>উপ-শিরোনাম (Subtitle)</span>
                            <input
                              className={inp}
                              value={activeSlide.subtitle ?? ""}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  subtitle: e.target.value || undefined,
                                })
                              }
                            />
                          </label>
                          <label className="space-y-1 text-xs font-bold">
                            <span>স্লাইড ট্রানজিশন (Transition)</span>
                            <select
                              className={inp}
                              value={activeSlide.transition ?? "fade"}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  transition: e.target.value as SlideTransitionType,
                                })
                              }
                            >
                              <option value="fade">Fade (মসৃণ পরিবর্তন)</option>
                              <option value="slide">Slide (পাশ থেকে)</option>
                              <option value="zoom">Zoom (বড় হয়ে আসা)</option>
                            </select>
                          </label>
                          <label className="space-y-1 text-xs font-bold">
                            <span>বাংলা অডিও URL (ঐচ্ছিক MP3)</span>
                            <input
                              className={inp}
                              placeholder="/audio/slide_1.mp3 বা https://..."
                              value={activeSlide.audioUrl ?? ""}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  audioUrl: e.target.value || undefined,
                                })
                              }
                            />
                          </label>
                        </div>

                        <label className="inline-flex items-center gap-2 text-xs font-bold">
                          <input
                            type="checkbox"
                            checked={Boolean(activeSlide.autoPlayAudio)}
                            onChange={(e) =>
                              updateSlideInDeck(safeSlideIdx, {
                                autoPlayAudio: e.target.checked,
                              })
                            }
                            className="h-4 w-4 accent-primary"
                          />
                          <span>এই স্লাইডে এলে অডিও স্বয়ংক্রিয়ভাবে বাজবে</span>
                        </label>

                        <div className="space-y-1 text-xs font-bold">
                          <div className="flex items-center justify-between gap-2">
                            <span>প্রাথমিক ছবির লিংক / আইকন পাথ (ঐচ্ছিক Legacy imageUrl)</span>
                            <button
                              type="button"
                              onClick={() => setShowIconPicker((v) => !v)}
                              className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground"
                            >
                              {showIconPicker ? "আইকন বাছাই বন্ধ করুন" : "🎨 আইকন বাছাই করুন"}
                            </button>
                          </div>
                          <input
                            className={inp}
                            placeholder="/allicon/... বা /uploads/lessons/..."
                            value={activeSlide.imageUrl ?? ""}
                            onChange={(e) =>
                              updateSlideInDeck(safeSlideIdx, {
                                imageUrl: e.target.value || undefined,
                              })
                            }
                          />
                        </div>

                        {showIconPicker && (
                          <div className="rounded-2xl border-2 border-primary/30 bg-background p-3">
                            <IconLibrary
                              compact
                              onSelectIcon={(icon) => {
                                updateSlideInDeck(safeSlideIdx, { imageUrl: icon.imagePath });
                                setShowIconPicker(false);
                              }}
                            />
                          </div>
                        )}

                        {activeSlide.stage === "intro" && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs">
                            <span className="font-bold">
                              🪪 বাম পাশে শিক্ষক পরিচিতি ও ডান পাশে পাঠ পরিচিতি লিখতে পরের ট্যাবে যান।
                            </span>
                            <button
                              type="button"
                              onClick={() => setSlideSubTab("content")}
                              className="rounded-full bg-primary px-3 py-1 font-bold text-primary-foreground"
                            >
                              বাম-ডান পরিচিতি লিখুন →
                            </button>
                          </div>
                        )}
                        {activeSlide.stage === "declaration" && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/50 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                            <span className="font-bold">
                              📢 পাঠ ঘোষণার বড় ফন্ট, কালার ব্যাকগ্রাউন্ড ও অ্যাডজাস্টেবল বক্স পরের ট্যাবে
                              সাজান।
                            </span>
                            <button
                              type="button"
                              onClick={() => setSlideSubTab("content")}
                              className="rounded-full bg-amber-600 px-3 py-1 font-bold text-white"
                            >
                              বড় রঙিন বক্স সাজান →
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Sub-Tab 2: Body, Speech & Intro Metadata */}
                    {slideSubTab === "content" && (
                      <div className="space-y-3">
                        {activeSlide.stage === "intro" && (
                          <div className="grid gap-4 md:grid-cols-2">
                            {/* Left Column: Teacher Intro */}
                            <div className="space-y-2.5 rounded-2xl border-2 border-sky/50 bg-sky/10 p-3.5">
                              <p className="font-display text-sm font-extrabold text-primary">
                                👩‍🏫 বাম পাশে — শিক্ষক পরিচিতি
                              </p>
                              <label className="block space-y-1 text-xs font-bold">
                                <span>শিক্ষকের নাম</span>
                                <input
                                  className={inp}
                                  value={activeSlide.teacherName ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      teacherName: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="block space-y-1 text-xs font-bold">
                                <span>পদবি</span>
                                <input
                                  className={inp}
                                  value={activeSlide.teacherTitle ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      teacherTitle: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="block space-y-1 text-xs font-bold">
                                <span>বিদ্যালয়ের নাম</span>
                                <input
                                  className={inp}
                                  value={activeSlide.schoolName ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      schoolName: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="block space-y-1 text-xs font-bold">
                                <span>শিক্ষক পরিচিতি / সংক্ষিপ্ত বার্তা</span>
                                <textarea
                                  rows={2}
                                  className={inp}
                                  value={activeSlide.teacherBio ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      teacherBio: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                            </div>

                            {/* Right Column: Lesson Intro */}
                            <div className="space-y-2.5 rounded-2xl border-2 border-primary/40 bg-primary/5 p-3.5">
                              <p className="font-display text-sm font-extrabold text-primary">
                                📚 ডান পাশে — পাঠ পরিচিতি
                              </p>
                              <div className="grid gap-2.5 sm:grid-cols-2">
                                <label className="space-y-1 text-xs font-bold">
                                  <span>শ্রেণি</span>
                                  <input
                                    className={inp}
                                    value={activeSlide.className ?? ""}
                                    onChange={(e) =>
                                      updateSlideInDeck(safeSlideIdx, {
                                        className: e.target.value || undefined,
                                      })
                                    }
                                  />
                                </label>
                                <label className="space-y-1 text-xs font-bold">
                                  <span>বিষয়</span>
                                  <input
                                    className={inp}
                                    value={activeSlide.subjectName ?? ""}
                                    onChange={(e) =>
                                      updateSlideInDeck(safeSlideIdx, {
                                        subjectName: e.target.value || undefined,
                                      })
                                    }
                                  />
                                </label>
                              </div>
                              <label className="block space-y-1 text-xs font-bold">
                                <span>অধ্যায় / পাঠ</span>
                                <input
                                  className={inp}
                                  value={activeSlide.chapterName ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      chapterName: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <div className="grid gap-2.5 sm:grid-cols-2">
                                <label className="space-y-1 text-xs font-bold">
                                  <span>পিরিয়ড</span>
                                  <input
                                    className={inp}
                                    value={activeSlide.periodLabel ?? ""}
                                    onChange={(e) =>
                                      updateSlideInDeck(safeSlideIdx, {
                                        periodLabel: e.target.value || undefined,
                                      })
                                    }
                                  />
                                </label>
                                <label className="space-y-1 text-xs font-bold">
                                  <span>পাঠ্যবই পৃষ্ঠা</span>
                                  <input
                                    className={inp}
                                    placeholder="যেমন: ২৬ পৃষ্ঠা"
                                    value={activeSlide.textbookPage ?? ""}
                                    onChange={(e) =>
                                      updateSlideInDeck(safeSlideIdx, {
                                        textbookPage: e.target.value || undefined,
                                      })
                                    }
                                  />
                                </label>
                              </div>
                              <label className="block space-y-1 text-xs font-bold">
                                <span>পাঠের সারসংক্ষেপ</span>
                                <textarea
                                  rows={2}
                                  className={inp}
                                  value={activeSlide.lessonSummary ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      lessonSummary: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                            </div>
                          </div>
                        )}

                        <label className="block space-y-1 text-xs font-bold">
                          <span>
                            {activeSlide.stage === "declaration"
                              ? "মূল পাঠ শিরোনাম (যেমন: ছোটো - বড় তুলনা।)"
                              : "মূল বিবরণ / বার্তা (Body)"}
                          </span>
                          <textarea
                            rows={activeSlide.stage === "declaration" ? 2 : 3}
                            className={inp}
                            placeholder={
                              activeSlide.stage === "declaration" ? "ছোটো - বড় তুলনা।" : undefined
                            }
                            value={activeSlide.body ?? ""}
                            onChange={(e) =>
                              updateSlideInDeck(safeSlideIdx, {
                                body: e.target.value || undefined,
                              })
                            }
                          />
                        </label>

                        {activeSlide.stage === "declaration" && (
                          <label className="block space-y-1 text-xs font-bold">
                            <span>নিচের ছোট ফন্টের বার্তা (Subtitle)</span>
                            <input
                              className={inp}
                              placeholder="চলো সবাই মিলে আনন্দের সাথে আজকের পাঠটি শিখি!"
                              value={activeSlide.subtitle ?? ""}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  subtitle: e.target.value || undefined,
                                })
                              }
                            />
                          </label>
                        )}

                        {/* Adjustable Colored Text Box Controls (Default active for declaration, toggleable on other stages) */}
                        {activeSlide.stage !== "greeting" &&
                          activeSlide.stage !== "thank_you" &&
                          activeSlide.stage !== "intro" &&
                          activeSlide.stage !== "teacher_intro" &&
                          activeSlide.stage !== "lesson_intro" &&
                          (() => {
                            const boxEnabled =
                              activeSlide.stage === "declaration" ||
                              Boolean(activeSlide.textBoxStyle);
                            const currentBox: SlideTextBoxStyle =
                              activeSlide.textBoxStyle ?? DEFAULT_DECLARATION_TEXTBOX_STYLE;
                            const updateBox = (patch: Partial<SlideTextBoxStyle>) => {
                              updateSlideInDeck(safeSlideIdx, {
                                textBoxStyle: { ...currentBox, ...patch },
                              });
                            };

                            if (!boxEnabled) {
                              return (
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2">
                                  <span className="text-xs font-semibold text-muted-foreground">
                                    চাইলে এই লেখাটি বড় ফন্ট ও রঙিন অ্যাডজাস্টেবল বক্সে দেখাতে পারেন।
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSlideInDeck(safeSlideIdx, {
                                        textBoxStyle: { ...DEFAULT_DECLARATION_TEXTBOX_STYLE },
                                      })
                                    }
                                    className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground"
                                  >
                                    🎨 বড় ও রঙিন টেক্সট বক্স চালু করুন
                                  </button>
                                </div>
                              );
                            }

                            return (
                              <div className="space-y-3 rounded-2xl border-2 border-primary/30 bg-card p-3.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="font-display text-xs font-extrabold text-primary sm:text-sm">
                                    🎨 বড় ফন্ট ও রঙিন অ্যাডজাস্টেবল টেক্সট বক্স সেটিংস
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSlideInDeck(safeSlideIdx, {
                                          textBoxStyle: { ...DEFAULT_DECLARATION_TEXTBOX_STYLE },
                                        })
                                      }
                                      className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-bold"
                                    >
                                      ডিফল্ট স্টাইল
                                    </button>
                                    {activeSlide.stage !== "declaration" && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateSlideInDeck(safeSlideIdx, {
                                            textBoxStyle: undefined,
                                          })
                                        }
                                        className="rounded-full bg-destructive/15 px-2.5 py-1 text-[11px] font-bold text-destructive"
                                      >
                                        সাধারণ টেক্সটে ফিরুন
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {/* Color Presets */}
                                <div className="space-y-1">
                                  <span className="text-[11px] font-bold text-muted-foreground">
                                    কালার ব্যাকগ্রাউন্ড প্রিসেট:
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {SLIDE_TEXTBOX_COLOR_PRESETS.map((p) => {
                                      const isSelected =
                                        (currentBox.backgroundColor || "#fef3c7").toLowerCase() ===
                                        p.backgroundColor.toLowerCase();
                                      return (
                                        <button
                                          key={p.id}
                                          type="button"
                                          onClick={() =>
                                            updateBox({
                                              backgroundColor: p.backgroundColor,
                                              textColor: p.textColor,
                                              borderColor: p.borderColor,
                                            })
                                          }
                                          style={{
                                            backgroundColor: p.backgroundColor,
                                            color: p.textColor,
                                            borderColor: p.borderColor,
                                          }}
                                          className={`rounded-full border-2 px-3 py-1 text-[11px] font-extrabold transition ${
                                            isSelected ? "ring-2 ring-primary ring-offset-1" : ""
                                          }`}
                                        >
                                          {p.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Custom Colors + Sliders */}
                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                  <div className="grid grid-cols-3 gap-2">
                                    <label className="space-y-1 text-[11px] font-bold">
                                      <span>ব্যাকগ্রাউন্ড</span>
                                      <input
                                        type="color"
                                        value={currentBox.backgroundColor || "#fef3c7"}
                                        onChange={(e) =>
                                          updateBox({ backgroundColor: e.target.value })
                                        }
                                        className="h-8 w-full cursor-pointer rounded-lg border border-border bg-background p-0.5"
                                      />
                                    </label>
                                    <label className="space-y-1 text-[11px] font-bold">
                                      <span>লেখার রঙ</span>
                                      <input
                                        type="color"
                                        value={currentBox.textColor || "#78350f"}
                                        onChange={(e) => updateBox({ textColor: e.target.value })}
                                        className="h-8 w-full cursor-pointer rounded-lg border border-border bg-background p-0.5"
                                      />
                                    </label>
                                    <label className="space-y-1 text-[11px] font-bold">
                                      <span>বর্ডার রঙ</span>
                                      <input
                                        type="color"
                                        value={currentBox.borderColor || "#f59e0b"}
                                        onChange={(e) => updateBox({ borderColor: e.target.value })}
                                        className="h-8 w-full cursor-pointer rounded-lg border border-border bg-background p-0.5"
                                      />
                                    </label>
                                  </div>

                                  <label className="space-y-1 text-[11px] font-bold">
                                    <span>ফন্ট সাইজ ({toBn(currentBox.fontSize ?? 30)} px)</span>
                                    <input
                                      type="range"
                                      min={18}
                                      max={56}
                                      step={2}
                                      value={currentBox.fontSize ?? 30}
                                      onChange={(e) =>
                                        updateBox({ fontSize: Number(e.target.value) })
                                      }
                                      className="w-full accent-primary"
                                    />
                                  </label>

                                  <label className="space-y-1 text-[11px] font-bold">
                                    <span>
                                      বক্সের প্রস্থ ({toBn(currentBox.widthPercent ?? 100)}%)
                                    </span>
                                    <input
                                      type="range"
                                      min={50}
                                      max={100}
                                      step={5}
                                      value={currentBox.widthPercent ?? 100}
                                      onChange={(e) =>
                                        updateBox({ widthPercent: Number(e.target.value) })
                                      }
                                      className="w-full accent-primary"
                                    />
                                  </label>

                                  <label className="space-y-1 text-[11px] font-bold">
                                    <span>
                                      বক্সের প্যাডিং ({toBn(currentBox.paddingPx ?? 26)} px)
                                    </span>
                                    <input
                                      type="range"
                                      min={12}
                                      max={48}
                                      step={2}
                                      value={currentBox.paddingPx ?? 26}
                                      onChange={(e) =>
                                        updateBox({ paddingPx: Number(e.target.value) })
                                      }
                                      className="w-full accent-primary"
                                    />
                                  </label>

                                  <label className="space-y-1 text-[11px] font-bold">
                                    <span>লেখার অবস্থান</span>
                                    <select
                                      className={inp}
                                      value={currentBox.textAlign ?? "center"}
                                      onChange={(e) =>
                                        updateBox({
                                          textAlign: e.target.value as "left" | "center" | "right",
                                        })
                                      }
                                    >
                                      <option value="left">বাম</option>
                                      <option value="center">মাঝখান</option>
                                      <option value="right">ডান</option>
                                    </select>
                                  </label>

                                  <label className="space-y-1 text-[11px] font-bold">
                                    <span>অক্ষরের পুরুত্ব</span>
                                    <select
                                      className={inp}
                                      value={currentBox.fontWeight ?? "extrabold"}
                                      onChange={(e) =>
                                        updateBox({
                                          fontWeight: e.target.value as
                                            "normal" | "bold" | "extrabold",
                                        })
                                      }
                                    >
                                      <option value="normal">সাধারণ</option>
                                      <option value="bold">বোল্ড</option>
                                      <option value="extrabold">অতি বোল্ড (Extra)</option>
                                    </select>
                                  </label>
                                </div>

                                {/* Live Preview of the Adjustable Colored Text Box */}
                                <div className="space-y-2 rounded-xl bg-muted/30 p-3">
                                  <span className="block text-[11px] font-bold text-muted-foreground">
                                    বক্সের তাৎক্ষণিক প্রিভিউ:
                                  </span>
                                  {activeSlide.stage === "declaration" && (
                                    <div className="flex justify-center">
                                      <div className="inline-flex items-center justify-center rounded-xl border-2 border-primary/50 bg-card px-4 py-1.5 text-center font-display text-sm font-extrabold text-primary shadow-sm">
                                        {
                                          parseDeclarationDisplay(
                                            activeSlide,
                                            previewDeck ?? undefined,
                                          ).labelBox
                                        }
                                      </div>
                                    </div>
                                  )}
                                  <div className="flex w-full justify-center">
                                    <div
                                      className="rounded-3xl border-3 shadow-sm transition-all"
                                      style={{
                                        backgroundColor: currentBox.backgroundColor || "#fef3c7",
                                        color: currentBox.textColor || "#78350f",
                                        borderColor: currentBox.borderColor || "#f59e0b",
                                        fontSize: `${currentBox.fontSize ?? 30}px`,
                                        lineHeight: 1.45,
                                        width: `${currentBox.widthPercent ?? 100}%`,
                                        padding: `${currentBox.paddingPx ?? 26}px`,
                                        textAlign: currentBox.textAlign ?? "center",
                                        fontWeight:
                                          currentBox.fontWeight === "normal"
                                            ? 500
                                            : currentBox.fontWeight === "bold"
                                              ? 700
                                              : 800,
                                      }}
                                    >
                                      {activeSlide.stage === "declaration"
                                        ? parseDeclarationDisplay(
                                            activeSlide,
                                            previewDeck ?? undefined,
                                          ).lessonTitle
                                        : activeSlide.body || "এখানে আপনার মূল বার্তা দেখাবে।"}
                                    </div>
                                  </div>
                                  {activeSlide.stage === "declaration" && (
                                    <p className="text-center text-xs font-semibold text-muted-foreground">
                                      {
                                        parseDeclarationDisplay(
                                          activeSlide,
                                          previewDeck ?? undefined,
                                        ).encouragement
                                      }
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                        <label className="block space-y-1 text-xs font-bold">
                          <span>কণ্ঠস্বরে পড়া হবে (Speech Text)</span>
                          <input
                            className={inp}
                            value={activeSlide.speechText ?? ""}
                            onChange={(e) =>
                              updateSlideInDeck(safeSlideIdx, {
                                speechText: e.target.value || undefined,
                              })
                            }
                          />
                        </label>

                        {(activeSlide.stage === "teacher_intro" ||
                          activeSlide.stage === "intro") && (
                          <div className="space-y-3 rounded-2xl border-2 border-sky-300 bg-sky-50/60 p-3.5">
                            <p className="font-display text-sm font-extrabold text-[#001B5E]">
                              👩‍🏫 স্লাইড ২ — পরিচিতি (বামে: স্থির শিক্ষক প্রোফাইল · ডানে: সার্ভার থেকে পাঠ
                              তথ্য)
                            </p>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              <label className="space-y-1 text-xs font-bold">
                                <span>শিক্ষকের ছবি (Photo URL)</span>
                                <input
                                  className={inp}
                                  placeholder={DEFAULT_TEACHER_PHOTO}
                                  value={activeSlide.teacherPhotoUrl ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      teacherPhotoUrl: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="space-y-1 text-xs font-bold">
                                <span>শিক্ষকের নাম (ডিফল্ট: {DEFAULT_TEACHER_NAME})</span>
                                <input
                                  className={inp}
                                  placeholder={DEFAULT_TEACHER_NAME}
                                  value={activeSlide.teacherName ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      teacherName: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="space-y-1 text-xs font-bold">
                                <span>পদবি (ডিফল্ট: {DEFAULT_TEACHER_TITLE})</span>
                                <input
                                  className={inp}
                                  placeholder={DEFAULT_TEACHER_TITLE}
                                  value={activeSlide.teacherTitle ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      teacherTitle: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="space-y-1 text-xs font-bold">
                                <span>বিদ্যালয় (ডিফল্ট: {DEFAULT_TEACHER_SCHOOL_SHORT})</span>
                                <input
                                  className={inp}
                                  placeholder={DEFAULT_TEACHER_SCHOOL_SHORT}
                                  value={activeSlide.schoolName ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      schoolName: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="space-y-1 text-xs font-bold">
                                <span>ব্যাচ/সম্মাননা (ডিফল্ট: {DEFAULT_TEACHER_BADGE})</span>
                                <input
                                  className={inp}
                                  placeholder={DEFAULT_TEACHER_BADGE}
                                  value={activeSlide.teacherBadge ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      teacherBadge: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="space-y-1 text-xs font-bold">
                                <span>জেলা/ঠিকানা</span>
                                <input
                                  className={inp}
                                  placeholder={DEFAULT_TEACHER_DISTRICT}
                                  value={activeSlide.teacherDistrict ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      teacherDistrict: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="space-y-1 text-xs font-bold">
                                <span>WhatsApp নম্বর</span>
                                <input
                                  className={inp}
                                  placeholder={DEFAULT_TEACHER_WHATSAPP}
                                  value={activeSlide.teacherPhone ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      teacherPhone: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="space-y-1 text-xs font-bold">
                                <span>পাঠ্যবই পৃষ্ঠা</span>
                                <input
                                  className={inp}
                                  placeholder="২৬ পৃষ্ঠা"
                                  value={activeSlide.textbookPage ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      textbookPage: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                              <label className="space-y-1 text-xs font-bold">
                                <span>পাঠ শিরোনাম / সারসংক্ষেপ</span>
                                <input
                                  className={inp}
                                  placeholder="আজকের পাঠ শিরোনাম"
                                  value={activeSlide.lessonSummary ?? ""}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      lessonSummary: e.target.value || undefined,
                                    })
                                  }
                                />
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Sub-Tab 3: Dynamic Activity Fields for All 16 Stages + Legacy */}
                    {slideSubTab === "activity" && (
                      <div className="space-y-3">
                        {activeSlide.stage === "outcomes" && (
                          <label className="block space-y-1 text-xs font-bold">
                            <span>শিখনফল তালিকা (প্রতি লাইনে একটি)</span>
                            <textarea
                              rows={4}
                              className={inp}
                              value={(activeSlide.outcomes ?? []).join("\n")}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  outcomes: e.target.value
                                    .split("\n")
                                    .map((x) => x.trim())
                                    .filter(Boolean),
                                })
                              }
                            />
                          </label>
                        )}

                        {activeSlide.stage === "declaration" && (
                          <label className="block space-y-1 text-xs font-bold">
                            <span>মূল আলোচ্য বর্ণ / প্রতীক (যেমন: ক)</span>
                            <input
                              className={inp}
                              value={activeSlide.focusSymbol ?? ""}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  focusSymbol: e.target.value || undefined,
                                })
                              }
                            />
                          </label>
                        )}

                        {(activeSlide.stage === "warmup" ||
                          activeSlide.stage === "practice_question" ||
                          activeSlide.stage === "individual_work") && (
                          <label className="block space-y-1 text-xs font-bold">
                            <span>প্রশ্ন / নির্দেশনা তালিকা (প্রতি লাইনে একটি)</span>
                            <textarea
                              rows={4}
                              className={inp}
                              value={(activeSlide.questions ?? []).join("\n")}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  questions: e.target.value
                                    .split("\n")
                                    .map((x) => x.trim())
                                    .filter(Boolean),
                                })
                              }
                            />
                          </label>
                        )}

                        {(activeSlide.stage === "practice_task" ||
                          activeSlide.stage === "textbook_open") && (
                          <label className="block space-y-1 text-xs font-bold">
                            <span>পাঠ্যবইয়ের পৃষ্ঠা নম্বর (যেমন: ২৬ পৃষ্ঠা)</span>
                            <input
                              className={inp}
                              value={activeSlide.textbookPage ?? ""}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  textbookPage: e.target.value || undefined,
                                })
                              }
                            />
                          </label>
                        )}

                        {(activeSlide.stage === "practice" ||
                          activeSlide.stage === "loud_reading") && (
                          <label className="block space-y-1 text-xs font-bold">
                            <span>সরব পাঠের বাক্যসমূহ (প্রতি লাইনে একটি)</span>
                            <textarea
                              rows={4}
                              className={inp}
                              value={(activeSlide.readingLines ?? []).join("\n")}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  readingLines: e.target.value
                                    .split("\n")
                                    .map((x) => x.trim())
                                    .filter(Boolean),
                                })
                              }
                            />
                          </label>
                        )}

                        {(activeSlide.stage === "practice" ||
                          activeSlide.stage === "individual_work" ||
                          activeSlide.stage === "letter_writing" ||
                          activeSlide.stage === "evaluation") && (
                          <div className="grid gap-3 sm:grid-cols-2">
                            <label className="space-y-1 text-xs font-bold">
                              <span>হাতে-কলমে লেখা অনুশীলন বর্ণ (Trace Target)</span>
                              <input
                                className={inp}
                                value={activeSlide.traceTarget ?? ""}
                                onChange={(e) =>
                                  updateSlideInDeck(safeSlideIdx, {
                                    traceTarget: e.target.value || undefined,
                                  })
                                }
                              />
                            </label>
                            {(activeSlide.stage === "practice" ||
                              activeSlide.stage === "letter_writing") && (
                              <label className="space-y-1 text-xs font-bold">
                                <span>লেখার ধাপসমূহ (প্রতি লাইনে একটি)</span>
                                <textarea
                                  rows={3}
                                  className={inp}
                                  value={(activeSlide.strokeSteps ?? []).join("\n")}
                                  onChange={(e) =>
                                    updateSlideInDeck(safeSlideIdx, {
                                      strokeSteps: e.target.value
                                        .split("\n")
                                        .map((x) => x.trim())
                                        .filter(Boolean),
                                    })
                                  }
                                />
                              </label>
                            )}
                          </div>
                        )}

                        {activeSlide.stage === "group_work" && (
                          <div className="grid gap-3 sm:grid-cols-2">
                            <label className="space-y-1 text-xs font-bold">
                              <span>খুঁজে বের করার বর্ণ (Target Char)</span>
                              <input
                                className={inp}
                                value={activeSlide.targetChar ?? ""}
                                onChange={(e) =>
                                  updateSlideInDeck(safeSlideIdx, {
                                    targetChar: e.target.value || undefined,
                                  })
                                }
                              />
                            </label>
                            <label className="space-y-1 text-xs font-bold">
                              <span>এলোমেলো বর্ণসমূহ (কমা দিয়ে আলাদা করুন)</span>
                              <input
                                className={inp}
                                value={(activeSlide.gridChars ?? []).join(", ")}
                                onChange={(e) =>
                                  updateSlideInDeck(safeSlideIdx, {
                                    gridChars: e.target.value
                                      .split(",")
                                      .map((x) => x.trim())
                                      .filter(Boolean),
                                  })
                                }
                              />
                            </label>
                          </div>
                        )}

                        {activeSlide.stage === "evaluation" && (
                          <div className="space-y-2">
                            <label className="block space-y-1 text-xs font-bold">
                              <span>মূল্যায়ন প্রশ্ন</span>
                              <input
                                className={inp}
                                value={activeSlide.evaluationPrompt ?? ""}
                                onChange={(e) =>
                                  updateSlideInDeck(safeSlideIdx, {
                                    evaluationPrompt: e.target.value || undefined,
                                  })
                                }
                              />
                            </label>
                          </div>
                        )}

                        {activeSlide.stage === "homework" && (
                          <label className="block space-y-1 text-xs font-bold">
                            <span>বাড়ির কাজ</span>
                            <textarea
                              rows={3}
                              className={inp}
                              value={activeSlide.homework ?? ""}
                              onChange={(e) =>
                                updateSlideInDeck(safeSlideIdx, {
                                  homework: e.target.value || undefined,
                                })
                              }
                            />
                          </label>
                        )}

                        {(activeSlide.stage === "pair_work" ||
                          activeSlide.stage === "group_presentation" ||
                          activeSlide.stage === "greeting" ||
                          activeSlide.stage === "thank_you") && (
                          <p className="rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground">
                            এই ধাপের মূল লেখা ও কণ্ঠস্বর বার্তা “২. মূল লেখা ও পরিচিতি” ট্যাবে এবং
                            ছবি/ভিডিও “৪. ছবি আপলোড” ও “৫. YouTube ভিডিও” ট্যাবে সম্পাদনা করুন।
                          </p>
                        )}
                      </div>
                    )}

                    {/* Sub-Tab 4: Framer Motion Animations & Shape Triggers */}
                    {slideSubTab === "animations" && (
                      <SlideElementsEditor
                        elements={activeSlide.elements ?? []}
                        onChange={(nextElements) =>
                          updateSlideInDeck(safeSlideIdx, {
                            elements: nextElements.length > 0 ? nextElements : undefined,
                          })
                        }
                        onShowPreview={() => setShowPreview(true)}
                      />
                    )}

                    {/* Sub-Tab 5: Direct GitHub Image Upload Manager */}
                    {slideSubTab === "images" && (
                      <ImageUploadManager
                        images={activeSlide.media?.images ?? []}
                        onChange={(nextImages) =>
                          updateSlideInDeck(safeSlideIdx, {
                            media: {
                              images: nextImages,
                              video: activeSlide.media?.video ?? null,
                            },
                          })
                        }
                        onSetAsBackground={(src) => {
                          updateSlideInDeck(safeSlideIdx, {
                            background: {
                              mode: "image",
                              src,
                              fit: "cover",
                              overlayOpacity: activeSlide.background?.overlayOpacity ?? 0.82,
                            },
                          });
                          setSlideSubTab("background");
                        }}
                        classNumber={classNumber}
                        lessonSlug={lessonSlug}
                        slideNumber={activeSlide.slideNumber}
                        chapterKey={chapterKey}
                        periodIndex={pIdx}
                      />
                    )}

                    {/* Sub-Tab 6: Safe YouTube Embed Editor */}
                    {slideSubTab === "video" && (
                      <YouTubeEmbedEditor
                        video={activeSlide.media?.video ?? null}
                        onChange={(nextVideo) =>
                          updateSlideInDeck(safeSlideIdx, {
                            media: {
                              images: activeSlide.media?.images ?? [],
                              video: nextVideo,
                            },
                          })
                        }
                      />
                    )}

                    {/* Sub-Tab 7: Slide Type Background & Stage Icon */}
                    {slideSubTab === "background" && (
                      <BackgroundAndIconEditor
                        stage={activeSlide.stage}
                        subjectName={subj?.name || previewDeck.subjectName}
                        stageIcon={activeSlide.stageIcon}
                        background={activeSlide.background}
                        classNumber={classNumber}
                        lessonSlug={lessonSlug}
                        slideNumber={activeSlide.slideNumber}
                        onChangeStageIcon={(iconPath) =>
                          updateSlideInDeck(safeSlideIdx, { stageIcon: iconPath })
                        }
                        onChangeBackground={(bg) =>
                          updateSlideInDeck(safeSlideIdx, { background: bg })
                        }
                        onApplyBackgroundToAll={(bg) => {
                          const nextSlides = previewDeck.slides.map((sl) => ({
                            ...sl,
                            background: bg,
                          }));
                          updateDeck({
                            ...previewDeck,
                            defaultBackground: bg,
                            slides: nextSlides,
                          });
                        }}
                      />
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Validation, Preview, Draft & Publish Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>অবস্থা:</span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-bold ${
                published ? "bg-primary/15 text-primary" : "bg-muted text-foreground"
              }`}
            >
              {published ? "প্রকাশিত মোড" : "খসড়া (Draft) মোড"}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={checkCode}
              className="rounded-full bg-muted px-4 py-2 text-xs font-bold sm:text-sm"
            >
              🔍 পরীক্ষা ও প্রিভিউ
            </button>
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              disabled={!previewDeck}
              className="rounded-full bg-sky px-4 py-2 text-xs font-bold text-sky-foreground shadow-pop disabled:opacity-40 sm:text-sm"
            >
              {showPreview ? "প্রিভিউ লুকান" : "👁️ ১৬:৯ লাইভ প্রিভিউ"}
            </button>
            <button
              type="button"
              disabled={busy || !text.trim()}
              onClick={() => void saveWithPublishFlag(false)}
              className="rounded-full border-2 border-border bg-card px-4 py-2 text-xs font-bold disabled:opacity-50 sm:text-sm"
            >
              📝 খসড়া সংরক্ষণ
            </button>
            <button
              type="button"
              disabled={busy || !text.trim()}
              onClick={() => void saveWithPublishFlag(true)}
              className="rounded-full bg-primary px-5 py-2 text-xs font-bold text-primary-foreground shadow-pop-primary disabled:opacity-50 sm:text-sm"
            >
              {busy ? "সংরক্ষণ হচ্ছে…" : "🚀 প্রকাশ ও সংরক্ষণ করুন"}
            </button>
          </div>
        </div>

        {msg && (
          <div
            className={`space-y-2 rounded-xl p-3 text-sm ${
              msg.ok ? "bg-primary/10 text-foreground" : "bg-destructive/10 text-destructive"
            }`}
          >
            <ul className="space-y-1">
              {msg.lines.map((l, i) => (
                <li key={i} className="font-semibold">
                  {l}
                </li>
              ))}
            </ul>
            {msg.ok && existingRow && (
              <Link
                to="/slides"
                search={{ c, s, k, p: pIdx }}
                className="inline-block rounded-full bg-primary px-4 py-1 text-xs font-bold text-primary-foreground"
              >
                🎞️ সংরক্ষিত পাঠ উপস্থাপন চালু করুন ▶
              </Link>
            )}
          </div>
        )}
      </section>

      {/* Step 3: 16:9 Interactive Live Preview */}
      {showPreview && previewDeck && (
        <section className="card-play space-y-3 border-primary/50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-extrabold text-primary">
              👁️ ১৬:৯ ওয়াইডস্ক্রিন লাইভ প্রিভিউ ({toBn(previewDeck.slides.length)}টি স্লাইড)
            </h2>
            <span className="text-xs font-semibold text-muted-foreground">
              কীবোর্ডের ← / → বোতামে স্লাইড এবং F বোতামে পূর্ণ স্ক্রিন (Fullscreen) চালু হবে
            </span>
          </div>

          {overflowMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-amber-100 p-2.5 text-xs font-bold text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{overflowMsg}</span>
            </div>
          )}

          <SlideDeckPlayer
            deck={previewDeck}
            compact
            serverContext={{
              className: cls?.name,
              subjectName: subj?.name,
              chapterName,
              periodLabel: currentPeriod?.label,
              periodTitle: currentPeriod?.title,
              textbookPage: currentPeriod?.tb,
            }}
            onUpdateDeck={(nextDeck) => updateDeck(nextDeck)}
            onOverflowWarning={(hasOverflow) =>
              setOverflowMsg(
                hasOverflow
                  ? "সতর্কতা: বর্তমান স্লাইডের কনটেন্ট ১৬:৯ ফ্রেমের তুলনায় কিছুটা বেশি হয়েছে — অনুগ্রহ করে লেখা বা ছবির আকার কিছুটা সংক্ষিপ্ত করুন।"
                  : null,
              )
            }
          />
        </section>
      )}

      {/* 15 Pedagogical Stages Reference, PPTX Python Converter & AI Prompt */}
      <details className="card-play p-5">
        <summary className="cursor-pointer font-bold">
          ১৫ ধাপের পাঠ উপস্থাপন কাঠামো, PPTX কনভার্টার ও AI প্রম্পট
        </summary>
        <div className="mt-3 space-y-3">
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs space-y-1">
            <p className="font-bold text-primary">
              🐍 PowerPoint (.pptx) থেকে স্বয়ংক্রিয় JSON রূপান্তর (scripts/pptx_to_slides_json.py):
            </p>
            <code className="block rounded-lg bg-background p-2 font-mono text-[11px]">
              python scripts/pptx_to_slides_json.py lesson.pptx -o lesson_slides.json --assets-dir
              public/uploads/pptx/lesson --scaffold-16
            </code>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {SLIDE_STAGES_16.map((p) => (
              <div
                key={p.stage}
                className="rounded-xl border border-border bg-muted/40 p-2.5 text-xs"
              >
                <span className="font-bold">ধাপ {toBn(p.stepNumber)}:</span> {p.emoji}{" "}
                {p.stageLabel}
                {p.required && <span className="ml-1 text-destructive">(বাধ্যতামূলক)</span>}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={copyPrompt}
            className="rounded-full bg-secondary px-4 py-1.5 text-sm font-semibold text-secondary-foreground"
          >
            প্রম্পট কপি করুন
          </button>
          <pre className="whitespace-pre-wrap rounded-xl bg-muted/50 p-3 text-xs">
            {SLIDE_AI_PROMPT}
          </pre>
        </div>
      </details>

      {/* Step 4: Saved Slides Management List */}
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">সংরক্ষিত পাঠ উপস্থাপন ({toBn(rows.length)})</h2>
        {!rows.length && <p className="text-muted-foreground">এখনো কোনো পিরিয়ডে স্লাইড যুক্ত হয়নি।</p>}
        <div className="space-y-2">
          {rows.map((r) => {
            const L = chapterLabel(r.chapter_key);
            const [rc, rs, rk] = r.chapter_key.split("/").map(Number);
            const rowU =
              rc !== undefined &&
              rs !== undefined &&
              rk !== undefined &&
              isClass1EnglishUnit2(rc, rs, rk)
                ? (() => {
                    const idx = CLASS1_ENGLISH_UNIT2_SUBUNITS.findIndex(
                      (su) =>
                        r.period_index >= su.periodRange[0] && r.period_index <= su.periodRange[1],
                    );
                    return idx >= 0 ? idx : 0;
                  })()
                : undefined;
            const slideCount = r.deck?.slides.length;
            const isConfirming = confirmDeleteId === r.id;
            return (
              <div key={r.id} className="card-play flex flex-wrap items-center gap-2 p-3">
                <div className="min-w-[200px] flex-1">
                  <p className="font-bold">
                    {r.deck?.periodLabel || `পিরিয়ড ${toBn(r.period_index + 1)}`} — {L.chapter}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {L.cls} শ্রেণি · {L.subject}
                    {slideCount ? ` · ${toBn(slideCount)}টি স্লাইড` : ""}
                    {r.deck ? ` · v${toBn(r.deck.version)}` : ""}
                  </p>
                </div>
                <Link
                  to="/slides"
                  search={{
                    c: rc,
                    s: rs,
                    k: rk,
                    ...(rowU !== undefined ? { u: rowU } : {}),
                    p: r.period_index,
                  }}
                  className="rounded-full bg-muted px-3 py-1 text-xs font-bold"
                >
                  দেখুন
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    if (rc !== undefined) setC(rc);
                    if (rs !== undefined) setS(rs);
                    if (rk !== undefined) setK(rk);
                    setU(rowU);
                    setPIdx(r.period_index);
                    loadExistingIntoEditor(r);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="rounded-full bg-muted px-3 py-1 text-xs font-bold"
                >
                  সম্পাদনা
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await toggleSlidePublished(r.id, !r.published);
                    loadRows();
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    r.published
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {r.published ? "প্রকাশিত" : "লুকানো"}
                </button>
                {isConfirming ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteSlideRow(r.id);
                        setConfirmDeleteId(null);
                        loadRows();
                      }}
                      className="rounded-full bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground"
                    >
                      নিশ্চিত মুছুন
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold"
                    >
                      বাতিল
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(r.id)}
                    className="rounded-full bg-destructive/15 px-3 py-1 text-xs font-bold text-destructive"
                  >
                    মুছুন
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
