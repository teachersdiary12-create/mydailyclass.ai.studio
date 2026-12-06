import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isStaff } from "@/lib/auth";
import { ITEMS, toBn } from "@/lib/assessment-data";
import { C2_ITEMS } from "@/lib/c2ch22-data";
const ALL_ITEMS = [
  ...ITEMS,
  ...C2_ITEMS.map((i) => ({ ...i, title: `২য় শ্রেণি অধ্যায় ২২ — ${i.title}` })),
];

export const Route = createFileRoute("/teacher")({
  head: () => ({
    meta: [
      { title: "শিক্ষক প্যানেল — পরিবেশ বন্ধু" },
      { name: "description", content: "শিক্ষার্থীদের ফলাফল দেখা ও নম্বর দেওয়া।" },
      { property: "og:title", content: "শিক্ষক প্যানেল — পরিবেশ বন্ধু" },
      { property: "og:description", content: "শিক্ষার্থীদের ফলাফল দেখা ও নম্বর দেওয়া।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TeacherPage,
});

type Row = {
  id: string;
  student_id: string;
  item_id: number;
  score: number | null;
  max: number;
  pending: boolean;
  response: unknown;
};
type Prof = { id: string; full_name: string; email: string };

function TeacherPage() {
  const { roles, loading } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [profs, setProfs] = useState<Record<string, Prof>>({});
  const staff = isStaff(roles);

  const load = useCallback(async () => {
    const [{ data: r }, { data: p }] = await Promise.all([
      supabase.from("results").select("id,student_id,item_id,score,max,pending,response"),
      supabase.from("profiles").select("id,full_name,email"),
    ]);
    setRows(
      (r ?? [])
        .filter((x) => x.item_id < 100_000_000)
        .map((x) => ({
          ...x,
          score: x.score === null ? null : Number(x.score),
          max: Number(x.max),
        })),
    );
    setProfs(Object.fromEntries((p ?? []).map((x) => [x.id, x])));
  }, []);
  useEffect(() => {
    if (staff) load();
  }, [staff, load]);

  if (loading) return <main className="p-10" />;
  if (!staff)
    return (
      <main className="mx-auto max-w-md p-10 text-center">
        <p className="text-lg">এই পাতা শুধু শিক্ষক ও এডমিনের জন্য।</p>
        <Link to="/" className="text-primary underline">
          হোমে ফিরুন
        </Link>
      </main>
    );

  const grade = async (id: string, score: number) => {
    const { data: u } = await supabase.auth.getUser();
    await supabase
      .from("results")
      .update({
        score,
        pending: false,
        teacher_id: u.user?.id ?? null,
        graded_at: new Date().toISOString(),
      })
      .eq("id", id);
    load();
  };

  const students = [...new Set(rows.map((r) => r.student_id))];
  const name = (id: string) => profs[id]?.full_name || profs[id]?.email || id.slice(0, 6);
  const pending = rows.filter((r) => r.pending);

  const exportCsv = () => {
    const head = ["শিক্ষার্থী", "ইমেইল", ...ITEMS.map((i) => `কাজ ${i.id}`), "মোট"];
    const lines = students.map((s) => {
      const cells = ITEMS.map((i) => {
        const r = rows.find((x) => x.student_id === s && x.item_id === i.id);
        return r ? (r.pending ? "অপেক্ষমাণ" : String(r.score ?? 0)) : "";
      });
      const total = rows
        .filter((x) => x.student_id === s && !x.pending && x.item_id <= 10)
        .reduce((a, x) => a + (x.score ?? 0), 0);
      return [name(s), profs[s]?.email ?? "", ...cells, String(total)];
    });
    const csv =
      "\uFEFF" +
      [head, ...lines].map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "ফলাফল.csv";
    a.click();
  };

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/" className="text-primary underline">
          ← হোম
        </Link>
        <h1 className="flex-1 text-3xl font-extrabold">শিক্ষক প্যানেল</h1>
        <Link
          to="/continuous-assessment"
          search={{ tab: "teacher" }}
          className="rounded-xl bg-secondary px-4 py-2 font-bold text-secondary-foreground shadow-pop"
        >
          📋 ধারাবাহিক মূল্যায়ন প্যানেল
        </Link>
        <button
          type="button"
          onClick={exportCsv}
          className="rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground"
        >
          Excel (CSV) ডাউনলোড
        </button>
      </div>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">নম্বর দেওয়ার অপেক্ষায় ({toBn(pending.length)})</h2>
        {pending.length === 0 && <p className="text-muted-foreground">কোনো কাজ বাকি নেই।</p>}
        <div className="grid gap-4 md:grid-cols-2">
          {pending.map((r) => {
            const item = ALL_ITEMS.find((i) => i.id === r.item_id);
            const lines = (r.response as { lines?: string[] } | null)?.lines;
            const svg = (r.response as { svg?: string } | null)?.svg;
            return (
              <div key={r.id} className="card-play space-y-3 p-4">
                <p className="font-bold">
                  {name(r.student_id)} · কাজ {toBn(r.item_id)}: {item?.title}
                </p>
                {lines && (
                  <ul className="space-y-1 text-sm">
                    {lines.map((l, k) => (
                      <li key={k}>{l}</li>
                    ))}
                  </ul>
                )}
                {svg && (
                  <div
                    className="overflow-hidden rounded-xl border-2 border-border bg-card"
                    dangerouslySetInnerHTML={{ __html: svg }}
                  />
                )}
                {r.score !== null && (
                  <p className="text-sm text-muted-foreground">খেলায় পেয়েছে: {toBn(r.score)}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: r.max + 1 }, (_, n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => grade(r.id, n)}
                      className="h-10 w-10 rounded-lg border-2 border-border bg-card font-bold hover:bg-accent"
                    >
                      {toBn(n)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">ফলাফল তালিকা</h2>
        <div className="overflow-x-auto rounded-xl border-2 border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted">
                <th className="p-2 text-left">শিক্ষার্থী</th>
                {ITEMS.map((i) => (
                  <th key={i.id} className="p-2">
                    {toBn(i.id)}
                  </th>
                ))}
                <th className="p-2">মোট/৫০</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s} className="border-t border-border">
                  <td className="p-2 font-semibold">{name(s)}</td>
                  {ITEMS.map((i) => {
                    const r = rows.find((x) => x.student_id === s && x.item_id === i.id);
                    return (
                      <td key={i.id} className="p-2 text-center">
                        {r ? (r.pending ? "⏳" : toBn(r.score ?? 0)) : "—"}
                      </td>
                    );
                  })}
                  <td className="p-2 text-center font-bold">
                    {toBn(
                      rows
                        .filter((x) => x.student_id === s && !x.pending && x.item_id <= 10)
                        .reduce((a, x) => a + (x.score ?? 0), 0),
                    )}
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={12} className="p-4 text-center text-muted-foreground">
                    এখনো কোনো ফলাফল নেই।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
