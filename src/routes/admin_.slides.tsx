import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth, isStaff } from "@/lib/auth";
import { CURRICULUM } from "@/lib/curriculum";
import { loadPeriods, type Period } from "@/lib/periods";
import { toBn } from "@/lib/assessment-data";
import {
  createSampleDeck,
  SLIDE_AI_PROMPT,
  SLIDE_STAGE_PRESETS,
  validateSlideDeck,
  type LessonSlideDeck,
  type SlideItem,
} from "@/lib/slide-schema";
import {
  deleteSlideRow,
  fetchAllSlideRows,
  savePeriodSlide,
  toggleSlidePublished,
  type LessonSlideRecord,
} from "@/lib/slides-db";
import { SlideDeckPlayer } from "@/components/slides/SlideDeckPlayer";
import { IconLibrary } from "@/components/IconLibrary";
import { AdminLoginCard } from "@/components/AdminLoginCard";
import { chapterLabel } from "./tool.$code";

type Search = {
  c?: number | undefined;
  s?: number | undefined;
  k?: number | undefined;
  p?: number | undefined;
};

export const Route = createFileRoute("/admin_/slides")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const c = Number(s["c"]);
    const sub = Number(s["s"]);
    const k = Number(s["k"]);
    const p = Number(s["p"]);
    return {
      ...(Number.isInteger(c) ? { c } : {}),
      ...(Number.isInteger(sub) ? { s: sub } : {}),
      ...(Number.isInteger(k) ? { k } : {}),
      ...(Number.isInteger(p) ? { p } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "পাঠ উপস্থাপন স্লাইড যুক্ত করুন — এডমিন" },
      {
        name: "description",
        content: "পিরিয়ডভিত্তিক ১৫ স্লাইডের পাঠ উপস্থাপনার কোড ইনপুট, প্রিভিউ ও সংরক্ষণ।",
      },
      { property: "og:title", content: "পাঠ উপস্থাপন স্লাইড যুক্ত করুন" },
      {
        property: "og:description",
        content: "পিরিয়ডভিত্তিক ১৫ স্লাইডের পাঠ উপস্থাপনার কোড ইনপুট, প্রিভিউ ও সংরক্ষণ।",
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
  const [pIdx, setPIdx] = useState(search.p ?? 0);

  const [periods, setPeriods] = useState<Period[]>([]);
  const [text, setText] = useState("");
  const [published, setPublished] = useState(true);
  const [tab, setTab] = useState<"code" | "form">("code");
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; lines: string[] } | null>(null);
  const [rows, setRows] = useState<LessonSlideRecord[]>([]);
  const [busy, setBusy] = useState(false);

  const chapterKey = `${c}/${s}/${k}`;

  useEffect(() => {
    if (search.c !== undefined) setC(search.c);
    if (search.s !== undefined) setS(search.s);
    if (search.k !== undefined) setK(search.k);
    if (search.p !== undefined) setPIdx(search.p);
  }, [search.c, search.s, search.k, search.p]);

  useEffect(() => {
    loadPeriods(chapterKey).then((list) => {
      setPeriods(list);
      setPIdx((prev) => (list.length > 0 && prev >= list.length ? 0 : prev));
    });
  }, [chapterKey]);

  const loadRows = useCallback(async () => {
    const data = await fetchAllSlideRows();
    setRows(data);
  }, []);

  useEffect(() => {
    if (isStaff(roles)) loadRows();
  }, [roles, loadRows]);

  const cls = CURRICULUM[c];
  const subj = cls?.subjects[s];
  const chapterName = subj?.chapters[k] ?? "";

  const displayPeriods: Period[] = useMemo(() => {
    if (periods.length > 0) return periods;
    return [1, 2, 3, 4, 5].map((n) => ({
      label: `পিরিয়ড ${toBn(n)}`,
      title: chapterName || `পাঠ ${toBn(n)}`,
      tb: "",
      tg: "",
    }));
  }, [periods, chapterName]);

  const currentPeriod = displayPeriods[pIdx] ?? displayPeriods[0];

  const existingRow = useMemo(
    () => rows.find((r) => r.chapter_key === chapterKey && r.period_index === pIdx),
    [rows, chapterKey, pIdx],
  );

  // Parsed deck for live preview & visual form editor
  const parsedValidation = useMemo(() => {
    if (!text.trim()) return null;
    return validateSlideDeck(text);
  }, [text]);

  const previewDeck: LessonSlideDeck | null = parsedValidation?.ok ? parsedValidation.deck : null;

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

  const loadSample = () => {
    const deck = createSampleDeck({
      className: cls?.name ?? "প্রথম",
      subjectName: subj?.name ?? "আমার বাংলা বই",
      chapterName,
      periodLabel: currentPeriod?.label ?? `পিরিয়ড ${toBn(pIdx + 1)}`,
      periodTitle: currentPeriod?.title ?? chapterName,
      tb: currentPeriod?.tb || "২৬ পৃষ্ঠা",
    });
    setText(JSON.stringify(deck, null, 2));
    setMsg({
      ok: true,
      lines: [
        "১০ ধাপ ও ১৫ স্লাইডের সম্পূর্ণ নমুনা কোড লোড হয়েছে! এখন প্রয়োজনমতো পরিবর্তন করে প্রিভিউ ও সংরক্ষণ করুন।",
      ],
    });
    setShowPreview(true);
  };

  const loadExistingIntoEditor = (row: LessonSlideRecord) => {
    if (row.deck) {
      setText(JSON.stringify(row.deck, null, 2));
    } else {
      setText(row.slide_url);
    }
    setPublished(row.published);
    setMsg({ ok: true, lines: ["সংরক্ষিত স্লাইড কোড এডিটরে লোড করা হয়েছে।"] });
    setShowPreview(true);
  };

  const checkCode = () => {
    const v = validateSlideDeck(text);
    if (v.ok) {
      setMsg({
        ok: true,
        lines: [
          `কোড সঠিক ✓ — মোট ${toBn(v.deck.slides.length)}টি স্লাইড পাওয়া গেছে। প্রিভিউ নিচে দেখুন।`,
        ],
      });
      setShowPreview(true);
    } else {
      setMsg({ ok: false, lines: v.errors });
    }
    return v;
  };

  const formatJson = () => {
    const v = validateSlideDeck(text);
    if (v.ok) {
      setText(JSON.stringify(v.deck, null, 2));
      setMsg({ ok: true, lines: ["JSON সুন্দরভাবে ফরম্যাট করা হয়েছে ✓"] });
    } else {
      setMsg({ ok: false, lines: v.errors });
    }
  };

  const save = async () => {
    const v = checkCode();
    if (!v.ok) return;
    setBusy(true);
    const { error } = await savePeriodSlide({
      chapterKey,
      periodIndex: pIdx,
      deck: v.deck,
      published,
      uploadedBy: user.id ?? null,
    });
    setBusy(false);
    if (error) {
      setMsg({ ok: false, lines: ["সংরক্ষণ হয়নি: " + error] });
    } else {
      setMsg({
        ok: true,
        lines: [
          published
            ? "স্লাইড সফলভাবে সংরক্ষণ ও প্রকাশিত হয়েছে! 🎉 এখন শিক্ষার্থীরা ও শিক্ষকরা পিরিয়ড তালিকা থেকে এটি দেখতে পারবেন।"
            : "স্লাইড খসড়া (অপ্রকাশিত) হিসেবে সংরক্ষিত হয়েছে।",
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
    const nextDeck: LessonSlideDeck = { ...previewDeck, slides: nextSlides };
    setText(JSON.stringify(nextDeck, null, 2));
  };

  const copyPrompt = () => {
    const ctxHeader = `শ্রেণি: ${cls?.name ?? ""}\nবিষয়: ${subj?.name ?? ""}\nঅধ্যায়: ${chapterName}\nপিরিয়ড: ${currentPeriod?.label ?? ""} — ${currentPeriod?.title ?? ""}\nপাঠ্যবই পৃষ্ঠা: ${currentPeriod?.tb || "নির্দিষ্ট পৃষ্ঠা"}\n\n`;
    navigator.clipboard.writeText(ctxHeader + SLIDE_AI_PROMPT);
    setMsg({ ok: true, lines: ["এই পিরিয়ডের তথ্যসহ AI প্রম্পট কপি হয়েছে ✓"] });
  };

  const activeSlide = previewDeck?.slides[activeSlideIdx];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/admin" className="text-primary underline">
            ← এডমিন
          </Link>
          <h1 className="text-2xl font-extrabold sm:text-3xl">পাঠ উপস্থাপন স্লাইড (১৫ স্লাইড)</h1>
        </div>
        <Link
          to="/slides"
          search={{ c, s, k, p: pIdx }}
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
            <span>অধ্যায়</span>
            <select
              className={sel}
              value={k}
              onChange={(e) => {
                setK(+e.target.value);
                setPIdx(0);
              }}
            >
              {subj?.chapters.map((x, i) => (
                <option key={i} value={i}>
                  {x}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold">
            <span>বিদ্যমান পিরিয়ড</span>
            <select className={sel} value={pIdx} onChange={(e) => setPIdx(+e.target.value)}>
              {displayPeriods.map((pr, idx) => {
                const saved = rows.some(
                  (r) => r.chapter_key === chapterKey && r.period_index === idx,
                );
                return (
                  <option key={idx} value={idx}>
                    {pr.label} — {pr.title.slice(0, 32)} {saved ? "✓" : ""}
                  </option>
                );
              })}
            </select>
          </label>
        </div>

        {currentPeriod && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/60 p-3 text-sm">
            <div className="space-y-0.5">
              <p className="font-bold">
                {currentPeriod.label}: {currentPeriod.title}
              </p>
              {(currentPeriod.tb || currentPeriod.tg) && (
                <p className="text-xs text-muted-foreground">
                  {[
                    currentPeriod.tb && `📘 পাঠ্যবই: ${currentPeriod.tb}`,
                    currentPeriod.tg && `📗 শিক্ষক সহায়িকা: ${currentPeriod.tg}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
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
        )}

        {existingRow && (
          <p className="text-sm font-semibold text-destructive">
            এই পিরিয়ডে আগে থেকেই স্লাইড সংরক্ষিত আছে — সংরক্ষণ করলে নতুন স্লাইড দিয়ে আপডেট হবে।
          </p>
        )}
      </section>

      {/* Step 2: Coding Input / Form Editor */}
      <section className="card-play space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">
            ২. ১০ ধাপ / ১৫ স্লাইডের কোডিং ইনপুট ও এডিটর
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("code")}
              className={`rounded-full px-4 py-1.5 text-sm font-bold ${
                tab === "code"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              💻 কোড ইনপুট (JSON)
            </button>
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
              🧩 সহজ স্লাইড এডিটর
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadSample}
            className="rounded-full bg-accent px-4 py-2 text-sm font-bold text-accent-foreground shadow-pop"
          >
            ✨ নমুনা ১৫ স্লাইড কোড লোড করুন
          </button>
          <button
            type="button"
            onClick={copyPrompt}
            className="rounded-full bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground shadow-pop"
          >
            📋 ChatGPT/Gemini প্রম্পট কপি করুন
          </button>
        </div>

        {tab === "code" ? (
          <div className="space-y-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={16}
              placeholder="এখানে ১৫ স্লাইডের JSON কোড পেস্ট করুন অথবা 'নমুনা ১৫ স্লাইড কোড লোড করুন' বোতামে চাপ দিন…"
              className="w-full rounded-xl border-2 border-border bg-background p-3 font-mono text-xs leading-relaxed"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={formatJson}
                disabled={!text.trim()}
                className="rounded-full bg-muted px-3 py-1.5 text-xs font-bold disabled:opacity-50"
              >
                ফরম্যাট করুন
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {!previewDeck ? (
              <div className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive space-y-2">
                <p className="font-bold">স্লাইড ফর্ম ব্যবহার করতে বৈধ JSON কোড প্রয়োজন।</p>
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
                {/* Slide picker 1..15 */}
                <div className="flex flex-wrap gap-1.5">
                  {previewDeck.slides.map((sl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSlideIdx(idx)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        idx === activeSlideIdx
                          ? "bg-primary text-primary-foreground shadow-pop"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      স্লাইড {toBn(idx + 1)}: {sl.emoji}
                    </button>
                  ))}
                </div>

                {activeSlide && (
                  <div className="space-y-3 rounded-2xl border-2 border-border bg-muted/20 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-display text-lg font-extrabold text-primary">
                        স্লাইড {toBn(activeSlide.slideNumber)} — {activeSlide.stageLabel}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        ধাপ {toBn(activeSlide.stepNumber)} / ১০
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-xs font-bold">
                        <span>শিরোনাম (Title)</span>
                        <input
                          className={inp}
                          value={activeSlide.title}
                          onChange={(e) =>
                            updateSlideInDeck(activeSlideIdx, { title: e.target.value })
                          }
                        />
                      </label>
                      <label className="space-y-1 text-xs font-bold">
                        <span>উপ-শিরোনাম (Subtitle)</span>
                        <input
                          className={inp}
                          value={activeSlide.subtitle ?? ""}
                          onChange={(e) =>
                            updateSlideInDeck(activeSlideIdx, {
                              subtitle: e.target.value || undefined,
                            })
                          }
                        />
                      </label>
                      <label className="space-y-1 text-xs font-bold">
                        <span>ইমোজি</span>
                        <input
                          className={inp}
                          value={activeSlide.emoji ?? ""}
                          onChange={(e) =>
                            updateSlideInDeck(activeSlideIdx, {
                              emoji: e.target.value || undefined,
                            })
                          }
                        />
                      </label>
                      <div className="space-y-1 text-xs font-bold">
                        <div className="flex items-center justify-between gap-2">
                          <span>ছবির লিংক (ঐচ্ছিক Image URL / আইকন পাথ)</span>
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
                          placeholder="/allicon/... বা https://..."
                          value={activeSlide.imageUrl ?? ""}
                          onChange={(e) =>
                            updateSlideInDeck(activeSlideIdx, {
                              imageUrl: e.target.value || undefined,
                            })
                          }
                        />
                      </div>
                    </div>

                    {showIconPicker && (
                      <div className="rounded-2xl border-2 border-primary/30 bg-background p-3">
                        <IconLibrary
                          compact
                          onSelectIcon={(icon) => {
                            updateSlideInDeck(activeSlideIdx, { imageUrl: icon.imagePath });
                            setShowIconPicker(false);
                          }}
                        />
                      </div>
                    )}

                    <label className="block space-y-1 text-xs font-bold">
                      <span>মূল বিবরণ / বার্তা (Body)</span>
                      <textarea
                        rows={2}
                        className={inp}
                        value={activeSlide.body ?? ""}
                        onChange={(e) =>
                          updateSlideInDeck(activeSlideIdx, { body: e.target.value || undefined })
                        }
                      />
                    </label>

                    <label className="block space-y-1 text-xs font-bold">
                      <span>কণ্ঠস্বরে পড়া হবে (Speech Text)</span>
                      <input
                        className={inp}
                        value={activeSlide.speechText ?? ""}
                        onChange={(e) =>
                          updateSlideInDeck(activeSlideIdx, {
                            speechText: e.target.value || undefined,
                          })
                        }
                      />
                    </label>

                    {/* Stage-specific quick editors */}
                    {activeSlide.stage === "teacher_intro" && (
                      <div className="grid gap-3 sm:grid-cols-3">
                        <label className="space-y-1 text-xs font-bold">
                          <span>শিক্ষকের নাম</span>
                          <input
                            className={inp}
                            value={activeSlide.teacherName ?? ""}
                            onChange={(e) =>
                              updateSlideInDeck(activeSlideIdx, {
                                teacherName: e.target.value || undefined,
                              })
                            }
                          />
                        </label>
                        <label className="space-y-1 text-xs font-bold">
                          <span>পদবি</span>
                          <input
                            className={inp}
                            value={activeSlide.teacherTitle ?? ""}
                            onChange={(e) =>
                              updateSlideInDeck(activeSlideIdx, {
                                teacherTitle: e.target.value || undefined,
                              })
                            }
                          />
                        </label>
                        <label className="space-y-1 text-xs font-bold">
                          <span>বিদ্যালয়ের নাম</span>
                          <input
                            className={inp}
                            value={activeSlide.schoolName ?? ""}
                            onChange={(e) =>
                              updateSlideInDeck(activeSlideIdx, {
                                schoolName: e.target.value || undefined,
                              })
                            }
                          />
                        </label>
                      </div>
                    )}

                    {activeSlide.stage === "outcomes" && (
                      <label className="block space-y-1 text-xs font-bold">
                        <span>শিখনফল তালিকা (প্রতি লাইনে একটি)</span>
                        <textarea
                          rows={4}
                          className={inp}
                          value={(activeSlide.outcomes ?? []).join("\n")}
                          onChange={(e) =>
                            updateSlideInDeck(activeSlideIdx, {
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
                        <span>মূল আলোচ্য বর্ণ / বিষয় (যেমন: ক)</span>
                        <input
                          className={inp}
                          value={activeSlide.focusSymbol ?? ""}
                          onChange={(e) =>
                            updateSlideInDeck(activeSlideIdx, {
                              focusSymbol: e.target.value || undefined,
                            })
                          }
                        />
                      </label>
                    )}

                    {(activeSlide.stage === "letter_writing" ||
                      activeSlide.stage === "evaluation") && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="space-y-1 text-xs font-bold">
                          <span>অনুশীলন বর্ণ (Trace Target)</span>
                          <input
                            className={inp}
                            value={activeSlide.traceTarget ?? ""}
                            onChange={(e) =>
                              updateSlideInDeck(activeSlideIdx, {
                                traceTarget: e.target.value || undefined,
                              })
                            }
                          />
                        </label>
                        {activeSlide.stage === "letter_writing" && (
                          <label className="space-y-1 text-xs font-bold">
                            <span>লেখার ধাপসমূহ (প্রতি লাইনে একটি)</span>
                            <textarea
                              rows={3}
                              className={inp}
                              value={(activeSlide.strokeSteps ?? []).join("\n")}
                              onChange={(e) =>
                                updateSlideInDeck(activeSlideIdx, {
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

                    {activeSlide.stage === "textbook_open" && (
                      <label className="block space-y-1 text-xs font-bold">
                        <span>পাঠ্যবইয়ের পৃষ্ঠা নম্বর (যেমন: ২৬ পৃষ্ঠা)</span>
                        <input
                          className={inp}
                          value={activeSlide.textbookPage ?? ""}
                          onChange={(e) =>
                            updateSlideInDeck(activeSlideIdx, {
                              textbookPage: e.target.value || undefined,
                            })
                          }
                        />
                      </label>
                    )}

                    {activeSlide.stage === "loud_reading" && (
                      <label className="block space-y-1 text-xs font-bold">
                        <span>সরব পাঠের বাক্যসমূহ (প্রতি লাইনে একটি)</span>
                        <textarea
                          rows={4}
                          className={inp}
                          value={(activeSlide.readingLines ?? []).join("\n")}
                          onChange={(e) =>
                            updateSlideInDeck(activeSlideIdx, {
                              readingLines: e.target.value
                                .split("\n")
                                .map((x) => x.trim())
                                .filter(Boolean),
                            })
                          }
                        />
                      </label>
                    )}

                    {activeSlide.stage === "group_work" && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="space-y-1 text-xs font-bold">
                          <span>খুঁজে বের করার বর্ণ (Target Char)</span>
                          <input
                            className={inp}
                            value={activeSlide.targetChar ?? ""}
                            onChange={(e) =>
                              updateSlideInDeck(activeSlideIdx, {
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
                              updateSlideInDeck(activeSlideIdx, {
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

                    {activeSlide.stage === "homework" && (
                      <label className="block space-y-1 text-xs font-bold">
                        <span>বাড়ির কাজ</span>
                        <textarea
                          rows={2}
                          className={inp}
                          value={activeSlide.homework ?? ""}
                          onChange={(e) =>
                            updateSlideInDeck(activeSlideIdx, {
                              homework: e.target.value || undefined,
                            })
                          }
                        />
                      </label>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Validation, Preview & Save Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            <span>শিক্ষার্থী ও শিক্ষকদের জন্য প্রকাশ করুন</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={checkCode}
              className="rounded-full bg-muted px-4 py-2 text-sm font-bold"
            >
              🔍 পরীক্ষা ও প্রিভিউ
            </button>
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              disabled={!previewDeck}
              className="rounded-full bg-sky px-4 py-2 text-sm font-bold text-sky-foreground shadow-pop disabled:opacity-40"
            >
              {showPreview ? "প্রিভিউ লুকান" : "👁️ লাইভ প্রিভিউ দেখুন"}
            </button>
            <button
              type="button"
              disabled={busy || !text.trim()}
              onClick={save}
              className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-pop-primary disabled:opacity-50"
            >
              {busy ? "সংরক্ষণ হচ্ছে…" : "💾 সংরক্ষণ করুন"}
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

      {/* Step 3: Interactive Live Preview */}
      {showPreview && previewDeck && (
        <section className="card-play space-y-3 border-primary/50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-extrabold text-primary">
              👁️ লাইভ স্লাইড প্রিভিউ ({toBn(previewDeck.slides.length)}টি স্লাইড)
            </h2>
            <span className="text-xs font-semibold text-muted-foreground">
              কীবোর্ডের ← / → বোতাম দিয়েও স্লাইড পরিবর্তন করা যাবে
            </span>
          </div>
          <SlideDeckPlayer deck={previewDeck} compact />
        </section>
      )}

      {/* 10 Pedagogical Steps Reference & AI Prompt */}
      <details className="card-play p-5">
        <summary className="cursor-pointer font-bold">
          ১০ ধাপ ও ১৫ স্লাইডের পাঠ উপস্থাপন কাঠামো এবং AI প্রম্পট
        </summary>
        <div className="mt-3 space-y-3">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {SLIDE_STAGE_PRESETS.map((p) => (
              <div
                key={p.slideNumber}
                className="rounded-xl border border-border bg-muted/40 p-2.5 text-xs"
              >
                <span className="font-bold">স্লাইড {toBn(p.slideNumber)}:</span> {p.emoji}{" "}
                {p.stageLabel}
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
            const slideCount = r.deck?.slides.length;
            return (
              <div key={r.id} className="card-play flex flex-wrap items-center gap-2 p-3">
                <div className="flex-1 min-w-[200px]">
                  <p className="font-bold">
                    {r.deck?.periodLabel || `পিরিয়ড ${toBn(r.period_index + 1)}`} — {L.chapter}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {L.cls} শ্রেণি · {L.subject}
                    {slideCount ? ` · ${toBn(slideCount)}টি স্লাইড` : ""}
                  </p>
                </div>
                <Link
                  to="/slides"
                  search={{ c: rc, s: rs, k: rk, p: r.period_index }}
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
                <button
                  type="button"
                  onClick={async () => {
                    if (confirm("এই পাঠ উপস্থাপনটি মুছে ফেলবেন?")) {
                      await deleteSlideRow(r.id);
                      loadRows();
                    }
                  }}
                  className="rounded-full bg-destructive/15 px-3 py-1 text-xs font-bold text-destructive"
                >
                  মুছুন
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
