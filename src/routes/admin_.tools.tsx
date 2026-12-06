import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isStaff } from "@/lib/auth";
import { CURRICULUM } from "@/lib/curriculum";
import { AdminLoginCard } from "@/components/AdminLoginCard";
import { loadPeriods, type Period } from "@/lib/periods";
import {
  buildDefaultCaConfig,
  CA_AI_PROMPT,
  convertLegacyToolToCaConfig,
  formatCaMarkBn,
  resolveCaRubricScheme,
  validateCaLessonConfigDetailed,
  type CaLessonConfig,
} from "@/lib/continuous-assessment";
import { saveCaConfig } from "@/lib/continuous-assessment-db";
import { validateTool } from "@/lib/tool-schema";
import { chapterLabel } from "./tool.$code";

export const Route = createFileRoute("/admin_/tools")({
  head: () => ({
    meta: [
      { title: "মূল্যায়ন টুলস যুক্ত করুন — এডমিন" },
      {
        name: "description",
        content: "শ্রেণি, বিষয়, অধ্যায় ও পিরিয়ড বেছে ধারাবাহিক মূল্যায়ন JSON কোড যুক্ত করুন।",
      },
      { property: "og:title", content: "মূল্যায়ন টুলস যুক্ত করুন" },
      {
        property: "og:description",
        content: "শ্রেণি, বিষয়, অধ্যায় ও পিরিয়ড বেছে ধারাবাহিক মূল্যায়ন JSON কোড যুক্ত করুন।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ToolsAdmin,
});

type Row = { code: number; chapter_key: string; published: boolean };

const sel = "w-full rounded-xl border-2 border-border bg-card p-2 text-sm font-semibold";

function parseCaKey(chapterKey: string): { c: number; s: number; k: number; p: number } | null {
  if (!chapterKey.startsWith("ca:")) return null;
  const parts = chapterKey.slice(3).split("/").map(Number);
  if (parts.length < 3 || parts.some((n) => !Number.isInteger(n) || n < 0)) return null;
  return { c: parts[0]!, s: parts[1]!, k: parts[2]!, p: parts[3] ?? 0 };
}

function caRowLabel(chapterKey: string) {
  const parsed = parseCaKey(chapterKey);
  if (!parsed) return { c: 0, s: 0, k: 0, p: 0, cls: "", subject: "", chapter: chapterKey };
  const cls = CURRICULUM[parsed.c];
  const sb = cls?.subjects[parsed.s];
  return {
    ...parsed,
    cls: cls?.name ?? "",
    subject: sb?.name ?? "",
    chapter: sb?.chapters[parsed.k] ?? "",
  };
}

function ToolsAdmin() {
  const { user, roles, loading, signOut } = useAuth();
  const [c, setC] = useState(0);
  const [s, setS] = useState(0);
  const [k, setK] = useState(0);
  const [p, setP] = useState(0);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; lines: string[] } | null>(null);
  const [caRows, setCaRows] = useState<Row[]>([]);
  const [legacyRows, setLegacyRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const caKey = `ca:${c}/${s}/${k}/${p}`;

  useEffect(() => {
    let cancelled = false;
    loadPeriods(`${c}/${s}/${k}`).then((list) => {
      if (cancelled) return;
      setPeriods(list);
      setP((prev) => (list.length > 0 ? Math.min(prev, list.length - 1) : 0));
    });
    return () => {
      cancelled = true;
    };
  }, [c, s, k]);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("chapter_tools")
      .select("code,chapter_key,published")
      .order("code");
    const all = data ?? [];
    setCaRows(all.filter((r) => r.chapter_key.startsWith("ca:")));
    setLegacyRows(
      all.filter((r) => !r.chapter_key.startsWith("ca:") && !r.chapter_key.startsWith("ca-grade:")),
    );
  }, []);

  useEffect(() => {
    if (isStaff(roles)) load();
  }, [roles, load]);

  const cls = CURRICULUM[c];
  const subj = cls?.subjects[s];
  const chapterName = subj?.chapters[k] ?? "";
  const activePeriod = periods[p];
  const rubric = useMemo(
    () => resolveCaRubricScheme(cls?.name ?? "", subj?.name ?? ""),
    [cls?.name, subj?.name],
  );

  if (loading) return <main className="p-10" />;
  if (!user) {
    return (
      <main className="mx-auto max-w-md space-y-4 px-4 py-8">
        <Link to="/" className="inline-block text-sm font-bold text-primary underline">
          ← হোমে ফিরুন
        </Link>
        <AdminLoginCard redirectPath="/admin/tools" />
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

  const parseInputConfig = ():
    | { ok: true; config: CaLessonConfig; convertedFromLegacy?: boolean }
    | { ok: false; errors: string[] } => {
    const detailed = validateCaLessonConfigDetailed(text, {
      className: cls?.name ?? "",
      subjectName: subj?.name ?? "",
      chapterName,
      lessonTitle: activePeriod?.title || chapterName,
    });
    if (detailed.ok) {
      return { ok: true, config: detailed.config };
    }

    // Check if user pasted legacy Tool schema JSON ("items": [...]); auto-convert cleanly if valid
    const legacy = validateTool(text);
    if (legacy.ok) {
      const base = buildDefaultCaConfig({
        className: cls?.name ?? "",
        subjectName: subj?.name ?? "",
        chapterName,
        period: activePeriod,
        chapterKey: `${c}/${s}/${k}`,
      });
      const converted = convertLegacyToolToCaConfig(legacy.tool, base);
      return { ok: true, config: converted, convertedFromLegacy: true };
    }

    return detailed;
  };

  const check = () => {
    const res = parseInputConfig();
    if (res.ok) {
      setMsg({
        ok: true,
        lines: [
          `ঠিক আছে ✓ — ${rubric.label} (পূর্ণমান ${formatCaMarkBn(rubric.totalMarks)})`,
          `৮টি আইটেম (কাজ–০১, কাজ–০২, শ্রেণিকাজ, ভাষাদক্ষতা, ${res.config.mcq.length} MCQ, ${res.config.fill.items.length} শূন্যস্থান, ${res.config.true_false.length} শুদ্ধ/অশুদ্ধ, ${res.config.matching.length} মিলকরণ) → ১৬টি স্লাইড প্রস্তুত।`,
          ...(res.convertedFromLegacy
            ? [
                "(পুরোনো ফরম্যাট শনাক্ত করে স্বয়ংক্রিয়ভাবে নতুন ধারাবাহিক মূল্যায়ন কাঠামোতে রূপান্তর করা হয়েছে ✓)",
              ]
            : []),
        ],
      });
    } else {
      setMsg({ ok: false, lines: res.errors });
    }
    return res;
  };

  const loadSampleJson = () => {
    const sample = buildDefaultCaConfig({
      className: cls?.name ?? "",
      subjectName: subj?.name ?? "",
      chapterName,
      period: activePeriod,
      chapterKey: `${c}/${s}/${k}`,
    });
    setText(JSON.stringify(sample, null, 2));
    setMsg({
      ok: true,
      lines: [
        `${cls?.name} শ্রেণির "${chapterName}"-এর জন্য নমুনা JSON লোড করা হয়েছে। প্রয়োজনীয় পরিবর্তন করে "Save & Publish" চাপুন।`,
      ],
    });
  };

  const save = async () => {
    const res = check();
    if (!res.ok) return;
    setBusy(true);
    const saved = await saveCaConfig({
      c,
      s,
      k,
      p,
      config: res.config,
      userId: user?.id ?? null,
    });
    setBusy(false);
    setMsg(
      saved.ok
        ? {
            ok: true,
            lines: [
              `সেভ ও প্রকাশ হয়েছে! 🎉 এখন অধ্যায়/মূল্যায়ন পাতায় নতুন ১৬ স্লাইডের ধারাবাহিক মূল্যায়ন কার্যকর হয়েছে।`,
            ],
          }
        : { ok: false, lines: [`সেভ হয়নি: ${saved.error || "অজানা ত্রুটি"}`] },
    );
    load();
  };

  const editCaRow = async (r: Row) => {
    const parsed = parseCaKey(r.chapter_key);
    if (!parsed) return;
    setC(parsed.c);
    setS(parsed.s);
    setK(parsed.k);
    setP(parsed.p);
    const { data } = await supabase
      .from("chapter_tools")
      .select("data")
      .eq("code", r.code)
      .single();
    setText(JSON.stringify(data?.data, null, 2));
    setMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const togglePub = async (r: Row) => {
    await supabase.from("chapter_tools").update({ published: !r.published }).eq("code", r.code);
    load();
  };

  const remove = async (r: Row) => {
    if (confirm("এই মূল্যায়ন মুছে ফেলবেন?")) {
      await supabase.from("chapter_tools").delete().eq("code", r.code);
      load();
    }
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/admin" className="text-sm font-bold text-primary underline">
            ← এডমিন
          </Link>
          <h1 className="text-2xl font-extrabold sm:text-3xl">মূল্যায়ন টুলস যুক্ত করুন</h1>
        </div>
        <Link
          to="/continuous-assessment"
          search={{ c, s, k, p }}
          className="rounded-xl bg-secondary px-4 py-2 text-xs font-extrabold text-secondary-foreground shadow-pop sm:text-sm"
        >
          📋 মূল্যায়ন প্রিভিউ দেখুন ▶
        </Link>
      </div>

      <section className="card-play space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs font-bold text-muted-foreground">
            <span>শ্রেণি</span>
            <select
              className={sel}
              value={c}
              onChange={(e) => {
                setC(+e.target.value);
                setS(0);
                setK(0);
                setP(0);
              }}
            >
              {CURRICULUM.map((x, i) => (
                <option key={i} value={i}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-bold text-muted-foreground">
            <span>বিষয়</span>
            <select
              className={sel}
              value={s}
              onChange={(e) => {
                setS(+e.target.value);
                setK(0);
                setP(0);
              }}
            >
              {cls?.subjects.map((x, i) => (
                <option key={i} value={i}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-bold text-muted-foreground">
            <span>অধ্যায়</span>
            <select
              className={sel}
              value={k}
              onChange={(e) => {
                setK(+e.target.value);
                setP(0);
              }}
            >
              {subj?.chapters.map((x, i) => (
                <option key={i} value={i}>
                  {x}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-bold text-muted-foreground">
            <span>পাঠ / পিরিয়ড</span>
            <select className={sel} value={p} onChange={(e) => setP(+e.target.value)}>
              {periods.length === 0 ? (
                <option value={0}>সাধারণ মূল্যায়ন (পিরিয়ড ১)</option>
              ) : (
                periods.map((pd, i) => (
                  <option key={i} value={i}>
                    {pd.label} — {pd.title}
                  </option>
                ))
              )}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-2.5 text-xs font-bold">
          <span>
            {rubric.label} · {rubric.description}
          </span>
          {activePeriod?.tb && <span>📘 {activePeriod.tb}</span>}
        </div>

        {caRows.some((r) => r.chapter_key === caKey) && (
          <p className="text-sm font-semibold text-destructive">
            এই পাঠের জন্য আগে থেকেই ধারাবাহিক মূল্যায়ন সংরক্ষিত আছে — সেভ করলে নতুনটি দিয়ে বদলে যাবে।
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-muted-foreground">
            বর্তমান কাঠামোর (`version: 1`) JSON কোড এখানে পেস্ট করুন:
          </span>
          <button
            type="button"
            onClick={loadSampleJson}
            className="rounded-xl bg-secondary/25 px-3 py-1.5 text-xs font-extrabold text-foreground hover:bg-secondary/40"
          >
            ✨ নমুনা / ডিফল্ট JSON লোড করুন
          </button>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={18}
          placeholder='ChatGPT/Gemini থেকে পাওয়া ধারাবাহিক মূল্যায়ন JSON কোড ("version": 1, "task_1", "mcq", "fill", "true_false", "matching") এখানে পেস্ট করুন…'
          className="w-full rounded-xl border-2 border-border bg-card p-3 font-mono text-xs leading-relaxed sm:text-sm"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={check}
            className="rounded-full bg-muted px-4 py-2 text-sm font-bold"
          >
            পরীক্ষা করুন
          </button>
          <button
            type="button"
            disabled={busy || !text.trim()}
            onClick={() => void save()}
            className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-pop-primary disabled:opacity-50"
          >
            {busy ? "সংরক্ষণ হচ্ছে…" : "Save & Publish"}
          </button>
        </div>

        {msg && (
          <ul
            className={`space-y-1 rounded-xl p-3 text-sm font-medium ${msg.ok ? "bg-primary/10 text-foreground" : "bg-destructive/10 text-destructive"}`}
          >
            {msg.lines.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        )}
      </section>

      <details className="card-play p-5">
        <summary className="cursor-pointer font-bold">
          ChatGPT/Gemini-এর জন্য বর্তমান কাঠামোর প্রম্পট (কপি করে প্রশ্নপত্র/পাঠসহ দিন)
        </summary>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(CA_AI_PROMPT);
            setCopiedPrompt(true);
            setTimeout(() => setCopiedPrompt(false), 2000);
          }}
          className="my-3 rounded-full bg-secondary px-4 py-1.5 text-sm font-bold text-secondary-foreground"
        >
          {copiedPrompt ? "কপি হয়েছে ✓" : "প্রম্পট কপি করুন"}
        </button>
        <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl bg-muted/40 p-3 text-xs">
          {CA_AI_PROMPT}
        </pre>
      </details>

      <section className="space-y-2">
        <h2 className="text-2xl font-bold">যুক্ত করা ধারাবাহিক মূল্যায়ন</h2>
        {!caRows.length && <p className="text-muted-foreground">এখনো কোনো কাস্টম কোড যুক্ত হয়নি।</p>}
        {caRows.map((r) => {
          const L = caRowLabel(r.chapter_key);
          return (
            <div key={r.code} className="card-play flex flex-wrap items-center gap-2 p-3">
              <div className="flex-1">
                <p className="font-bold">
                  {L.chapter}{" "}
                  <span className="text-xs font-semibold text-primary">(পিরিয়ড {L.p + 1})</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {L.cls} · {L.subject}
                </p>
              </div>
              <Link
                to="/continuous-assessment"
                search={{ c: L.c, s: L.s, k: L.k, p: L.p }}
                className="rounded-full bg-muted px-3 py-1 text-sm font-semibold"
              >
                দেখুন
              </Link>
              <button
                type="button"
                onClick={() => void editCaRow(r)}
                className="rounded-full bg-muted px-3 py-1 text-sm font-semibold"
              >
                সম্পাদনা
              </button>
              <button
                type="button"
                onClick={() => void togglePub(r)}
                className={`rounded-full px-3 py-1 text-sm font-semibold ${r.published ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              >
                {r.published ? "প্রকাশিত" : "লুকানো"}
              </button>
              <button
                type="button"
                onClick={() => void remove(r)}
                className="rounded-full bg-destructive/15 px-3 py-1 text-sm font-semibold text-destructive"
              >
                মুছুন
              </button>
            </div>
          );
        })}
      </section>

      {legacyRows.length > 0 && (
        <details className="card-play p-5">
          <summary className="cursor-pointer text-sm font-bold text-muted-foreground">
            পূর্বের সংরক্ষিত অধ্যায়ভিত্তিক টুলস ({legacyRows.length}টি)
          </summary>
          <div className="mt-3 space-y-2">
            {legacyRows.map((r) => {
              const L = chapterLabel(r.chapter_key);
              return (
                <div
                  key={r.code}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3"
                >
                  <div className="flex-1">
                    <p className="text-sm font-bold">{L.chapter}</p>
                    <p className="text-xs text-muted-foreground">
                      {L.cls} · {L.subject}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const [a, b, d] = r.chapter_key.split("/").map(Number);
                      setC(a!);
                      setS(b!);
                      setK(d!);
                      setP(0);
                      const { data } = await supabase
                        .from("chapter_tools")
                        .select("data")
                        .eq("code", r.code)
                        .single();
                      const base = buildDefaultCaConfig({
                        className: L.cls,
                        subjectName: L.subject,
                        chapterName: L.chapter,
                        chapterKey: r.chapter_key,
                      });
                      const converted = convertLegacyToolToCaConfig(data?.data, base);
                      setText(JSON.stringify(converted, null, 2));
                      setMsg({
                        ok: true,
                        lines: [
                          "পূর্বের টুলসটিকে নতুন কাঠামোতে রূপান্তর করে এডিটরে লোড করা হয়েছে। এখন 'Save & Publish' করুন।",
                        ],
                      });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground"
                  >
                    নতুন কাঠামোয় লোড করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(r)}
                    className="rounded-full bg-destructive/15 px-3 py-1 text-xs font-semibold text-destructive"
                  >
                    মুছুন
                  </button>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </main>
  );
}
