import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isStaff } from "@/lib/auth";
import { CURRICULUM } from "@/lib/curriculum";
import { validateTool, AI_PROMPT } from "@/lib/tool-schema";
import { AdminLoginCard } from "@/components/AdminLoginCard";
import { chapterLabel } from "./tool.$code";

export const Route = createFileRoute("/admin_/tools")({
  head: () => ({
    meta: [
      { title: "মূল্যায়ন টুলস যুক্ত করুন — এডমিন" },
      { name: "description", content: "শ্রেণি ও অধ্যায় বেছে কোড পেস্ট করে মূল্যায়ন চালু করুন।" },
      { property: "og:title", content: "মূল্যায়ন টুলস যুক্ত করুন" },
      { property: "og:description", content: "শ্রেণি ও অধ্যায় বেছে কোড পেস্ট করে মূল্যায়ন চালু করুন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ToolsAdmin,
});

type Row = { code: number; chapter_key: string; published: boolean };
const sel = "w-full rounded-xl border-2 border-border bg-card p-2";

function ToolsAdmin() {
  const { user, roles, loading, signOut } = useAuth();
  const [c, setC] = useState(0),
    [s, setS] = useState(0),
    [k, setK] = useState(0);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; lines: string[] } | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const key = `${c}/${s}/${k}`;

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("chapter_tools")
      .select("code,chapter_key,published")
      .order("code");
    setRows(
      (data ?? []).filter(
        (r) => !r.chapter_key.startsWith("ca:") && !r.chapter_key.startsWith("ca-grade:"),
      ),
    );
  }, []);
  useEffect(() => {
    if (isStaff(roles)) load();
  }, [roles, load]);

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

  const cls = CURRICULUM[c],
    subj = cls?.subjects[s];
  const check = () => {
    const v = validateTool(text);
    setMsg(
      v.ok
        ? {
            ok: true,
            lines: [
              `ঠিক আছে ✓ — ${v.tool.items.length}টি কাজ, মোট ${v.tool.items.reduce((a, i) => a + i.marks, 0)} নম্বর`,
            ],
          }
        : { ok: false, lines: v.errors },
    );
    return v;
  };
  const save = async () => {
    const v = check();
    if (!v.ok) return;
    setBusy(true);
    const { error } = await supabase.from("chapter_tools").upsert(
      {
        chapter_key: key,
        data: JSON.parse(JSON.stringify(v.tool)),
        published: true,
        created_by: user?.id ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "chapter_key" },
    );
    setBusy(false);
    setMsg(
      error
        ? { ok: false, lines: ["সেভ হয়নি: " + error.message] }
        : { ok: true, lines: ["সেভ ও প্রকাশ হয়েছে! 🎉 এখন অধ্যায় তালিকায় 'শুরু করো' দেখা যাবে।"] },
    );
    load();
  };
  const edit = async (r: Row) => {
    const [a, b, d] = r.chapter_key.split("/").map(Number);
    setC(a!);
    setS(b!);
    setK(d!);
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
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/admin" className="text-primary underline">
          ← এডমিন
        </Link>
        <h1 className="text-3xl font-extrabold">মূল্যায়ন টুলস যুক্ত করুন</h1>
      </div>

      <section className="card-play space-y-3 p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <label>
            শ্রেণি
            <select
              className={sel}
              value={c}
              onChange={(e) => {
                setC(+e.target.value);
                setS(0);
                setK(0);
              }}
            >
              {CURRICULUM.map((x, i) => (
                <option key={i} value={i}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            বিষয়
            <select
              className={sel}
              value={s}
              onChange={(e) => {
                setS(+e.target.value);
                setK(0);
              }}
            >
              {cls?.subjects.map((x, i) => (
                <option key={i} value={i}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            অধ্যায়
            <select className={sel} value={k} onChange={(e) => setK(+e.target.value)}>
              {subj?.chapters.map((x, i) => (
                <option key={i} value={i}>
                  {x}
                </option>
              ))}
            </select>
          </label>
        </div>
        {rows.some((r) => r.chapter_key === key) && (
          <p className="text-sm font-semibold text-destructive">
            এই অধ্যায়ে আগে থেকেই মূল্যায়ন আছে — সেভ করলে নতুনটি দিয়ে বদলে যাবে।
          </p>
        )}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={16}
          placeholder="ChatGPT/Gemini থেকে পাওয়া কোড (JSON) এখানে পেস্ট করুন…"
          className="w-full rounded-xl border-2 border-border bg-card p-3 font-mono text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={check}
            className="rounded-full bg-muted px-4 py-2 font-semibold"
          >
            পরীক্ষা করুন
          </button>
          <button
            type="button"
            disabled={busy || !text.trim()}
            onClick={save}
            className="rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground disabled:opacity-50"
          >
            Save & Publish
          </button>
        </div>
        {msg && (
          <ul
            className={`space-y-1 rounded-xl p-3 text-sm ${msg.ok ? "bg-primary/10" : "bg-destructive/10 text-destructive"}`}
          >
            {msg.lines.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        )}
      </section>

      <details className="card-play p-5">
        <summary className="cursor-pointer font-bold">
          ChatGPT/Gemini-এর জন্য প্রম্পট (কপি করে প্রশ্নপত্রসহ দিন)
        </summary>
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(AI_PROMPT)}
          className="my-3 rounded-full bg-secondary px-4 py-1.5 font-semibold text-secondary-foreground"
        >
          প্রম্পট কপি করুন
        </button>
        <pre className="whitespace-pre-wrap text-xs">{AI_PROMPT}</pre>
      </details>

      <section className="space-y-2">
        <h2 className="text-2xl font-bold">যুক্ত করা মূল্যায়ন</h2>
        {!rows.length && <p className="text-muted-foreground">এখনো কিছু যুক্ত হয়নি।</p>}
        {rows.map((r) => {
          const L = chapterLabel(r.chapter_key);
          return (
            <div key={r.code} className="card-play flex flex-wrap items-center gap-2 p-3">
              <div className="flex-1">
                <p className="font-bold">{L.chapter}</p>
                <p className="text-sm text-muted-foreground">
                  {L.cls} · {L.subject}
                </p>
              </div>
              <Link
                to="/tool/$code"
                params={{ code: String(r.code) }}
                className="rounded-full bg-muted px-3 py-1 text-sm"
              >
                দেখুন
              </Link>
              <button
                type="button"
                onClick={() => edit(r)}
                className="rounded-full bg-muted px-3 py-1 text-sm"
              >
                সম্পাদনা
              </button>
              <button
                type="button"
                onClick={() => togglePub(r)}
                className={`rounded-full px-3 py-1 text-sm ${r.published ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              >
                {r.published ? "প্রকাশিত" : "লুকানো"}
              </button>
              <button
                type="button"
                onClick={() => remove(r)}
                className="rounded-full bg-destructive/15 px-3 py-1 text-sm text-destructive"
              >
                মুছুন
              </button>
            </div>
          );
        })}
      </section>
    </main>
  );
}
