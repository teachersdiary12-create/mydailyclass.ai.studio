import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Play, SlidersHorizontal } from "lucide-react";
import { UserBar } from "@/components/UserBar";
import { CaIcon } from "@/components/continuous-assessment/CaIcon";
import { CaSlidePlayer } from "@/components/continuous-assessment/CaSlidePlayer";
import { CaTeacherEditor } from "@/components/continuous-assessment/CaTeacherEditor";
import { useAuth, isStaff } from "@/lib/auth";
import { toBn } from "@/lib/assessment-data";
import {
  buildCaSlideSequence,
  buildDefaultCaConfig,
  computeCaSummary,
  formatCaMarkBn,
  resolveCaRubricScheme,
  type CaComponentId,
  type CaItemKey,
  type CaItemSubmission,
  type CaLessonConfig,
} from "@/lib/continuous-assessment";
import {
  fetchCaConfig,
  fetchCaStudentProfiles,
  readCaSubmissions,
  saveCaConfig,
  saveCaItemSubmission,
  type StudentProfileOption,
} from "@/lib/continuous-assessment-db";
import { CURRICULUM } from "@/lib/curriculum";
import { loadPeriods, type Period } from "@/lib/periods";

type CaSearch = {
  c?: number | undefined;
  s?: number | undefined;
  k?: number | undefined;
  p?: number | undefined;
  item?: CaItemKey | undefined;
  tab?: "assess" | "teacher" | undefined;
};

const VALID_ITEMS = new Set<CaItemKey>([
  "task_1",
  "task_2",
  "item_3",
  "item_4",
  "mcq",
  "fill_blanks",
  "true_false",
  "matching",
]);

export const Route = createFileRoute("/continuous-assessment")({
  validateSearch: (raw: Record<string, unknown>): CaSearch => {
    const c = Number(raw["c"]);
    const s = Number(raw["s"]);
    const k = Number(raw["k"]);
    const p = Number(raw["p"]);
    const item =
      typeof raw["item"] === "string" && VALID_ITEMS.has(raw["item"] as CaItemKey)
        ? (raw["item"] as CaItemKey)
        : undefined;
    const tab =
      raw["tab"] === "teacher" ? "teacher" : raw["tab"] === "assess" ? "assess" : undefined;
    return {
      ...(Number.isInteger(c) && c >= 0 ? { c } : {}),
      ...(Number.isInteger(s) && s >= 0 ? { s } : {}),
      ...(Number.isInteger(k) && k >= 0 ? { k } : {}),
      ...(Number.isInteger(p) && p >= 0 ? { p } : {}),
      ...(item ? { item } : {}),
      ...(tab ? { tab } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "ধারাবাহিক মূল্যায়ন — শ্রেণি ও বিষয়ভিত্তিক মূল্যায়ন" },
      {
        name: "description",
        content:
          "প্রথম থেকে পঞ্চম শ্রেণির পাঠভিত্তিক ধারাবাহিক মূল্যায়ন: কাজ-০১, কাজ-০২, শ্রেণিকাজ, ভাষাদক্ষতা ও ক্লাস টেস্ট।",
      },
      { property: "og:title", content: "ধারাবাহিক মূল্যায়ন — শ্রেণি ও বিষয়ভিত্তিক মূল্যায়ন" },
      {
        property: "og:description",
        content:
          "প্রথম থেকে পঞ্চম শ্রেণির পাঠভিত্তিক ধারাবাহিক মূল্যায়ন: ৩০ ও ৫০ নম্বর কাঠামো এবং ১৬:৯ স্লাইড কার্যক্রম।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContinuousAssessmentPage,
});

const SELECT_CLS =
  "w-full rounded-xl border-2 border-border bg-card px-3 py-2 text-sm font-bold text-foreground focus:border-primary focus:outline-none";

const COMPONENT_SURFACE: Record<CaComponentId, { ring: string; badge: string; bar: string }> = {
  textbook_work: {
    ring: "border-emerald-500/50 bg-emerald-50/75",
    badge: "bg-emerald-700 text-white",
    bar: "bg-emerald-600",
  },
  classwork: {
    ring: "border-sky-500/50 bg-sky-50/75",
    badge: "bg-sky-700 text-white",
    bar: "bg-sky-600",
  },
  language: {
    ring: "border-amber-500/50 bg-amber-50/75",
    badge: "bg-amber-700 text-white",
    bar: "bg-amber-600",
  },
  class_test: {
    ring: "border-rose-500/50 bg-rose-50/75",
    badge: "bg-rose-700 text-white",
    bar: "bg-rose-600",
  },
};

function ContinuousAssessmentPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { user, roles } = useAuth();
  const viewerIsStaff = isStaff(roles);

  // Bounded curriculum indexes
  const cIdx = Math.min(CURRICULUM.length - 1, Math.max(0, search.c ?? 0));
  const cls = CURRICULUM[cIdx] ?? CURRICULUM[0]!;
  const sIdx = Math.min(cls.subjects.length - 1, Math.max(0, search.s ?? 0));
  const subj = cls.subjects[sIdx] ?? cls.subjects[0]!;
  const kIdx = Math.min(subj.chapters.length - 1, Math.max(0, search.k ?? 0));
  const chapterName = subj.chapters[kIdx] ?? subj.chapters[0]!;

  const [periods, setPeriods] = useState<Period[]>([]);
  const [periodsLoaded, setPeriodsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setPeriodsLoaded(false);
    loadPeriods(`${cIdx}/${sIdx}/${kIdx}`).then((list) => {
      if (cancelled) return;
      setPeriods(list);
      setPeriodsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [cIdx, sIdx, kIdx]);

  const pIdx = periods.length > 0 ? Math.min(periods.length - 1, Math.max(0, search.p ?? 0)) : 0;
  const activePeriod = periods[pIdx];
  const rubric = useMemo(() => resolveCaRubricScheme(cls.name, subj.name), [cls.name, subj.name]);

  const defaultConfig = useMemo(
    () =>
      buildDefaultCaConfig({
        className: cls.name,
        subjectName: subj.name,
        chapterName,
        period: activePeriod,
        chapterKey: `${cIdx}/${sIdx}/${kIdx}`,
      }),
    [cls.name, subj.name, chapterName, activePeriod, cIdx, sIdx, kIdx],
  );

  const [savedConfig, setSavedConfig] = useState<CaLessonConfig | null>(null);
  const effectiveConfig = savedConfig ?? defaultConfig;

  const [academicYear, setAcademicYear] = useState("2026");
  const [students, setStudents] = useState<StudentProfileOption[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [submissions, setSubmissions] = useState<Partial<Record<CaItemKey, CaItemSubmission>>>({});
  const [savingKey, setSavingKey] = useState<CaItemKey | null>(null);
  const [selectedCompId, setSelectedCompId] = useState<CaComponentId | "all">("all");
  const [activeSlideIdx, setActiveSlideIdx] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"assess" | "teacher">(search.tab ?? "assess");

  useEffect(() => {
    if (search.tab) setActiveTab(search.tab);
  }, [search.tab]);

  // Fetch student profiles for staff selection
  useEffect(() => {
    if (!viewerIsStaff) {
      setStudents([]);
      setSelectedStudentId("");
      return;
    }
    fetchCaStudentProfiles().then(setStudents);
  }, [viewerIsStaff]);

  // Load saved lesson assessment config when lesson changes
  useEffect(() => {
    let cancelled = false;
    setSavedConfig(null);
    fetchCaConfig(cIdx, sIdx, kIdx, pIdx, defaultConfig).then((cfg) => {
      if (!cancelled) setSavedConfig(cfg);
    });
    return () => {
      cancelled = true;
    };
  }, [cIdx, sIdx, kIdx, pIdx, defaultConfig]);

  const refreshSubmissions = useCallback(async () => {
    const map = await readCaSubmissions({
      c: cIdx,
      s: sIdx,
      k: kIdx,
      p: pIdx,
      academicYear,
      rubric,
      targetStudentId: viewerIsStaff && selectedStudentId ? selectedStudentId : null,
      viewerIsStaff,
    });
    setSubmissions(map);
  }, [cIdx, sIdx, kIdx, pIdx, academicYear, rubric, viewerIsStaff, selectedStudentId]);

  useEffect(() => {
    void refreshSubmissions();
  }, [refreshSubmissions]);

  const slides = useMemo(
    () => buildCaSlideSequence(rubric, effectiveConfig),
    [rubric, effectiveConfig],
  );

  // Jump straight to item if ?item=... was provided in URL
  useEffect(() => {
    if (!search.item) return;
    const idx = slides.findIndex((sl) => sl.itemKey === search.item);
    if (idx >= 0) setActiveSlideIdx(idx);
  }, [search.item, slides]);

  const summary = useMemo(() => computeCaSummary(rubric, submissions), [rubric, submissions]);

  const updateRouteParams = (patch: Partial<CaSearch>) => {
    setActiveSlideIdx(null);
    void navigate({
      search: (prev) => ({ ...prev, ...patch }),
    });
  };

  const handleOpenItemSlide = (itemKey: CaItemKey) => {
    const idx = slides.findIndex((sl) => sl.itemKey === itemKey);
    setActiveSlideIdx(idx >= 0 ? idx : 0);
  };

  const handleSubmitItem = async (payload: {
    itemOrder: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
    itemKey: CaItemKey;
    score: number | null;
    autoScore: number | null;
    maxMarks: number;
    pending: boolean;
    studentAnswer: unknown;
    manualOverride?: boolean;
    teacherNote?: string;
  }) => {
    setSavingKey(payload.itemKey);
    const res = await saveCaItemSubmission({
      c: cIdx,
      s: sIdx,
      k: kIdx,
      p: pIdx,
      className: cls.name,
      subjectName: subj.name,
      chapterName,
      lessonTitle: effectiveConfig.lessonTitle,
      academicYear,
      rubricSchemeId: rubric.id,
      itemOrder: payload.itemOrder,
      itemKey: payload.itemKey,
      score: payload.score,
      autoScore: payload.autoScore,
      maxMarks: payload.maxMarks,
      pending: payload.pending,
      studentAnswer: payload.studentAnswer,
      ...(payload.manualOverride !== undefined ? { manualOverride: payload.manualOverride } : {}),
      ...(payload.teacherNote !== undefined ? { teacherNote: payload.teacherNote } : {}),
      targetStudentId: viewerIsStaff && selectedStudentId ? selectedStudentId : null,
      viewerIsStaff,
    });
    setSavingKey(null);
    setSubmissions((prev) => ({
      ...prev,
      [payload.itemKey]: res.submission,
    }));
  };

  const handleSaveLessonConfig = async (next: CaLessonConfig) => {
    const res = await saveCaConfig({
      c: cIdx,
      s: sIdx,
      k: kIdx,
      p: pIdx,
      config: next,
      userId: user?.id ?? null,
    });
    if (res.ok) {
      setSavedConfig(next);
    }
    return res;
  };

  const selectedStudentObj = students.find((st) => st.id === selectedStudentId);
  const studentDisplayName = selectedStudentObj
    ? selectedStudentObj.full_name || selectedStudentObj.email
    : user?.email || "অনুশীলন শিক্ষার্থী (অতিথি)";

  const visibleItems =
    selectedCompId === "all"
      ? rubric.items
      : rubric.items.filter((it) => it.componentId === selectedCompId);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      <UserBar />

      {/* Top Breadcrumb & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap items-center gap-2 text-sm font-bold">
          <Link to="/" search={{}} className="rounded-xl bg-card px-3 py-1.5 shadow-pop">
            ← সব শ্রেণি
          </Link>
          <span className="text-muted-foreground">›</span>
          <Link
            to="/"
            search={{ c: cIdx, s: sIdx, k: kIdx }}
            className="rounded-xl bg-card px-3 py-1.5 shadow-pop"
          >
            {cls.name} · {subj.name}
          </Link>
          <span className="text-muted-foreground">›</span>
          <span className="rounded-xl bg-primary px-3 py-1.5 text-primary-foreground shadow-pop">
            ধারাবাহিক মূল্যায়ন
          </span>
        </nav>

        <div className="flex items-center gap-2 rounded-2xl border-2 border-border bg-card p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("assess")}
            className={`rounded-xl px-4 py-1.5 text-xs font-extrabold transition sm:text-sm ${
              activeTab === "assess"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            মূল্যায়ন কার্ড ও স্লাইড
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveSlideIdx(null);
              setActiveTab("teacher");
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-extrabold transition sm:text-sm ${
              activeTab === "teacher"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> শিক্ষক নিয়ন্ত্রণ
          </button>
        </div>
      </div>

      {/* Page Title */}
      <header className="space-y-1">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          শ্রেণি ও বিষয়ভিত্তিক ধারাবাহিক মূল্যায়ন
        </h1>
        <p className="text-sm font-semibold text-muted-foreground">
          শ্রেণি ও বিষয় নির্বাচন করলে স্বয়ংক্রিয়ভাবে ৩০ বা ৫০ নম্বরের সঠিক মূল্যায়ন কাঠামো ও পাঠ্যবইয়ের পৃষ্ঠা
          নির্ধারিত হয়।
        </p>
      </header>

      {/* Curriculum & Lesson Selection Controls */}
      <section className="card-play space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs font-extrabold text-muted-foreground">
            <span>শ্রেণি</span>
            <select
              className={SELECT_CLS}
              value={cIdx}
              onChange={(e) =>
                updateRouteParams({ c: Number(e.target.value), s: 0, k: 0, p: 0, item: undefined })
              }
            >
              {CURRICULUM.map((c, idx) => (
                <option key={c.name} value={idx}>
                  {c.name} শ্রেণি
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-extrabold text-muted-foreground">
            <span>বিষয়</span>
            <select
              className={SELECT_CLS}
              value={sIdx}
              onChange={(e) =>
                updateRouteParams({
                  c: cIdx,
                  s: Number(e.target.value),
                  k: 0,
                  p: 0,
                  item: undefined,
                })
              }
            >
              {cls.subjects.map((sub, idx) => (
                <option key={sub.name} value={idx}>
                  {sub.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-extrabold text-muted-foreground">
            <span>অধ্যায় / ইউনিট</span>
            <select
              className={SELECT_CLS}
              value={kIdx}
              onChange={(e) =>
                updateRouteParams({
                  c: cIdx,
                  s: sIdx,
                  k: Number(e.target.value),
                  p: 0,
                  item: undefined,
                })
              }
            >
              {subj.chapters.map((ch, idx) => (
                <option key={idx} value={idx}>
                  {ch}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-extrabold text-muted-foreground">
            <span>পাঠ / পিরিয়ড</span>
            <select
              className={SELECT_CLS}
              value={pIdx}
              disabled={!periodsLoaded || periods.length === 0}
              onChange={(e) =>
                updateRouteParams({
                  c: cIdx,
                  s: sIdx,
                  k: kIdx,
                  p: Number(e.target.value),
                  item: undefined,
                })
              }
            >
              {periods.length === 0 ? (
                <option value={0}>সাধারণ মূল্যায়ন</option>
              ) : (
                periods.map((pd, idx) => (
                  <option key={idx} value={idx}>
                    {pd.label} — {pd.title}
                  </option>
                ))
              )}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-primary">
              {activePeriod ? `${activePeriod.label}: ${activePeriod.title}` : chapterName}
            </span>
            {activePeriod?.tb && (
              <span className="rounded-lg bg-muted px-2.5 py-1 text-foreground">
                পাঠ্যবই পৃষ্ঠা: {activePeriod.tb}
              </span>
            )}
            {activePeriod?.tg && (
              <span className="rounded-lg bg-muted px-2.5 py-1 text-foreground">
                শিক্ষক সহায়িকা: {activePeriod.tg}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs font-bold">
              <span className="text-muted-foreground">শিক্ষাবর্ষ:</span>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold"
              >
                <option value="2025">২০২৫</option>
                <option value="2026">২০২৬</option>
                <option value="2027">২০২৭</option>
              </select>
            </label>

            {viewerIsStaff && (
              <label className="flex items-center gap-1.5 text-xs font-bold">
                <span className="text-muted-foreground">শিক্ষার্থী:</span>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="max-w-[210px] rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold"
                >
                  <option value="">নিজ / অনুশীলন মোড</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.full_name || st.email}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      </section>

      {/* Rubric & Live Total Summary Banner */}
      <section className="rounded-3xl border-2 border-primary/35 bg-card p-5 shadow-pop">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-wide text-primary">
              {rubric.label}
            </p>
            <h2 className="font-display text-xl font-extrabold sm:text-2xl">
              {rubric.description}
            </h2>
            <p className="text-xs font-semibold text-muted-foreground">
              মূল্যায়িত হচ্ছে: <span className="text-foreground">{studentDisplayName}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 px-4 py-2.5 text-right tabular-nums">
              <p className="text-xs font-bold text-muted-foreground">মোট প্রাপ্ত নম্বর</p>
              <p className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
                {formatCaMarkBn(summary.totalObtained)} / {formatCaMarkBn(summary.totalMax)}
              </p>
            </div>

            <div className="space-y-1 text-right tabular-nums">
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-extrabold ${
                  summary.isFullyAssessed
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {summary.isFullyAssessed ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> সকল ৮টি আইটেম সম্পন্ন
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" /> সম্পন্ন {toBn(summary.completedCount)} / ৮
                    ({toBn(summary.incompleteCount)}টি বাকি)
                  </>
                )}
              </span>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("assess");
                    setActiveSlideIdx(0);
                  }}
                  className="mt-1 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground shadow-pop-primary"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> সব ১৬টি স্লাইড একটানা চালান
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Switch: Teacher Tab vs Assessment Cards / Slide Player */}
      {activeTab === "teacher" ? (
        viewerIsStaff ? (
          <CaTeacherEditor
            rubric={rubric}
            config={effectiveConfig}
            defaultConfig={defaultConfig}
            submissions={submissions}
            summary={summary}
            studentDisplayName={studentDisplayName}
            academicYear={academicYear}
            onSaveConfig={handleSaveLessonConfig}
            onSaveItemMark={handleSubmitItem}
            savingKey={savingKey}
          />
        ) : (
          <section className="card-play space-y-4 p-8 text-center">
            <p className="font-display text-xl font-extrabold">
              শিক্ষক নিয়ন্ত্রণ প্যানেল শুধুমাত্র শিক্ষক ও এডমিনের জন্য।
            </p>
            <p className="text-sm font-semibold text-muted-foreground">
              প্রশ্ন সম্পাদনা, নম্বর সংশোধন ও ফলাফল ডাউনলোড করতে শিক্ষক/এডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।
            </p>
            <div className="flex justify-center gap-3">
              <Link
                to="/auth"
                search={{ next: "/continuous-assessment" }}
                className="rounded-2xl bg-primary px-5 py-2.5 text-sm font-extrabold text-primary-foreground shadow-pop-primary"
              >
                লগইন করুন
              </Link>
              <button
                type="button"
                onClick={() => setActiveTab("assess")}
                className="rounded-2xl bg-muted px-5 py-2.5 text-sm font-extrabold"
              >
                মূল্যায়নে ফিরে যান
              </button>
            </div>
          </section>
        )
      ) : activeSlideIdx !== null ? (
        <CaSlidePlayer
          key={`${cIdx}-${sIdx}-${kIdx}-${pIdx}-${selectedStudentId}-${academicYear}`}
          rubric={rubric}
          config={effectiveConfig}
          slides={slides}
          activeSlideIdx={activeSlideIdx}
          onChangeSlideIdx={setActiveSlideIdx}
          onClose={() => setActiveSlideIdx(null)}
          submissions={submissions}
          viewerIsStaff={viewerIsStaff}
          onSubmitItem={handleSubmitItem}
          savingKey={savingKey}
        />
      ) : (
        <div className="space-y-8">
          {/* 4 Main Continuous Assessment Component Cards */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-extrabold">মূল্যায়নের ৪টি প্রধান উপাংশ</h2>
              {selectedCompId !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedCompId("all")}
                  className="rounded-xl bg-muted px-3 py-1.5 text-xs font-extrabold text-foreground hover:bg-muted/80"
                >
                  সব ৮টি আইটেম একসাথে দেখুন
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {rubric.components.map((comp) => {
                const compSum = summary.byComponent[comp.id];
                const surface = COMPONENT_SURFACE[comp.id];
                const isSelected = selectedCompId === comp.id;
                const statusLabel =
                  compSum.status === "completed"
                    ? "সম্পন্ন"
                    : compSum.status === "pending"
                      ? "নম্বর অপেক্ষমাণ"
                      : compSum.status === "partial"
                        ? "আংশিক সম্পন্ন"
                        : "অসম্পূর্ণ";

                return (
                  <div
                    key={comp.id}
                    className={`flex flex-col justify-between gap-4 rounded-3xl border-3 p-5 shadow-pop transition ${
                      surface.ring
                    } ${isSelected ? "ring-4 ring-primary/35" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <CaIcon iconKey={comp.icon} size={64} />
                      <span
                        className={`rounded-xl px-2.5 py-1 text-[11px] font-extrabold ${surface.badge}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-extrabold leading-snug text-foreground">
                        {comp.title}
                      </h3>
                      <div className="flex items-center justify-between text-xs font-bold text-muted-foreground tabular-nums">
                        <span>আইটেম সংখ্যা: {toBn(comp.itemCount)}টি</span>
                        <span className="text-sm font-extrabold text-foreground">
                          {formatCaMarkBn(compSum.obtained)} / {formatCaMarkBn(comp.maxMarks)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/75">
                        <div
                          className={`h-full rounded-full transition-all ${surface.bar}`}
                          style={{
                            width: `${Math.min(100, Math.round((compSum.obtained / comp.maxMarks) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCompId(isSelected ? "all" : comp.id);
                      }}
                      className="min-h-[42px] w-full rounded-2xl bg-card px-4 py-2 text-xs font-extrabold text-foreground shadow-sm transition hover:bg-primary hover:text-primary-foreground"
                    >
                      {isSelected ? "সব আইটেম দেখুন" : "আইটেমে প্রবেশ করুন →"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Sub-Items Grid (Filtered by Component or All 8 Items) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-extrabold">
                {selectedCompId === "all"
                  ? "পাঠভিত্তিক ৮টি মূল্যায়ন আইটেম"
                  : `${rubric.components.find((c) => c.id === selectedCompId)?.title} — আইটেমসমূহ`}
              </h2>
              <span className="text-xs font-bold text-muted-foreground">
                প্রতিটি আইটেম ১৬:৯ ইন্টারেক্টিভ স্লাইডে সম্পন্ন করুন
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {visibleItems.map((item) => {
                const itemSum = summary.byItem[item.key];
                const surface = COMPONENT_SURFACE[item.componentId];
                const statusBadge =
                  itemSum.status === "completed"
                    ? "bg-emerald-100 text-emerald-900"
                    : itemSum.status === "pending_review"
                      ? "bg-amber-100 text-amber-900"
                      : "bg-muted text-muted-foreground";
                const statusText =
                  itemSum.status === "completed"
                    ? `প্রাপ্ত: ${formatCaMarkBn(itemSum.obtained ?? 0)}`
                    : itemSum.status === "pending_review"
                      ? "মূল্যায়ন অপেক্ষমাণ"
                      : "শুরু হয়নি";

                return (
                  <div
                    key={item.key}
                    className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-border bg-card p-4 shadow-pop transition hover:border-primary/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <CaIcon iconKey={item.icon} size={48} />
                      <span
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold tabular-nums ${statusBadge}`}
                      >
                        {statusText}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[11px] font-extrabold text-muted-foreground">
                        {item.componentTitle}
                      </p>
                      <h3 className="font-display text-base font-extrabold text-foreground">
                        {item.title}
                      </h3>
                      <p className="text-xs font-bold text-primary tabular-nums">
                        পূর্ণমান: {formatCaMarkBn(item.maxMarks)}
                        {item.questionCount ? ` · ${toBn(item.questionCount)}টি প্রশ্ন` : ""}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenItemSlide(item.key)}
                      className={`min-h-[42px] w-full rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                        itemSum.status === "completed"
                          ? "border-2 border-primary bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground"
                          : `${surface.badge} hover:opacity-90`
                      }`}
                    >
                      ১৬:৯ স্লাইড খুলুন ▶
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
