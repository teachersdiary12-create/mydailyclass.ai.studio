import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SECTIONS, toBn } from "@/lib/assessment-data";
import { CURRICULUM } from "@/lib/curriculum";
import { fetchToolByCode, type ToolRow } from "@/lib/tools-db";
import { toolItemId } from "@/lib/tool-schema";
import { useProgress, starsFor } from "@/lib/progress";
import { Guide, Stars, Speak } from "@/components/play/ui";
import { UserBar } from "@/components/UserBar";

export const Route = createFileRoute("/tool/$code")({
  head: () => ({
    meta: [
      { title: "অধ্যায়ভিত্তিক মূল্যায়ন খেলা — পরিবেশ বন্ধু" },
      { name: "description", content: "খেলতে খেলতে অধ্যায়ের ধারাবাহিক মূল্যায়ন।" },
      { property: "og:title", content: "অধ্যায়ভিত্তিক মূল্যায়ন খেলা" },
      { property: "og:description", content: "খেলতে খেলতে অধ্যায়ের ধারাবাহিক মূল্যায়ন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

export function chapterLabel(key: string) {
  const [c, s, k] = key.split("/").map(Number);
  const cls = CURRICULUM[c!];
  const sb = cls?.subjects[s!];
  return {
    c: c!,
    s: s!,
    cls: cls?.name ?? "",
    subject: sb?.name ?? "",
    chapter: sb?.chapters[k!] ?? "",
  };
}

function Page() {
  const { code } = Route.useParams();
  const [row, setRow] = useState<ToolRow | null | undefined>(undefined);
  useEffect(() => {
    fetchToolByCode(Number(code)).then(setRow);
  }, [code]);
  const p = useProgress();
  if (row === undefined) return <main className="p-10" />;
  if (!row)
    return (
      <main className="p-10 text-center">
        এই মূল্যায়ন পাওয়া যায়নি।{" "}
        <Link to="/" className="text-primary underline">
          হোম
        </Link>
      </main>
    );
  const { tool } = row;
  const L = chapterLabel(row.chapter_key);
  const ids = tool.items.map((_, i) => toolItemId(row.code, i + 1));
  const done = ids.filter((id) => p[id]).length;
  const total = tool.items.reduce((s, i) => s + i.marks, 0);

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:py-10">
      <UserBar />
      <Link to="/" search={{ c: L.c, s: L.s }} className="text-primary underline">
        ← সব অধ্যায়
      </Link>
      <nav className="flex flex-wrap items-center gap-2 font-semibold text-muted-foreground">
        <span className="rounded-full bg-card px-3 py-1 shadow-pop">শ্রেণি: {L.cls}</span>›
        <span className="rounded-full bg-card px-3 py-1 shadow-pop">{L.subject}</span>›
        <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground shadow-pop">
          {L.chapter}
        </span>
      </nav>
      <header className="space-y-4">
        <p className="font-semibold text-muted-foreground">
          {tool.title} · পূর্ণমান {toBn(total)}
        </p>
        <h1 className="flex items-center gap-3 text-4xl font-extrabold">
          {L.chapter} <Speak text={L.chapter} />
        </h1>
        {(tool.competency || tool.outcomes.length > 0) && (
          <div className="card-play space-y-1 p-4">
            {tool.competency && <p className="font-bold">যোগ্যতা: {tool.competency}</p>}
            {tool.outcomes.map((o) => (
              <p key={o}>• {o}</p>
            ))}
          </div>
        )}
        <Guide text={tool.intro ?? "হ্যালো বন্ধু! চলো খেলতে খেলতে শিখি।"} />
      </header>
      <section className="card-play space-y-2 p-5">
        <div className="flex justify-between font-display text-xl font-bold">
          <span>আমার অগ্রগতি</span>
          <span>
            {toBn(done)}/{toBn(ids.length)} কাজ
          </span>
        </div>
        <div className="h-5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${(done / ids.length) * 100}%` }}
          />
        </div>
      </section>
      {SECTIONS.map((sec) => {
        const list = tool.items
          .map((it, i) => ({ it, n: i + 1 }))
          .filter((x) => x.it.section === sec.id);
        if (!list.length) return null;
        return (
          <section key={sec.id} className="space-y-3">
            <h2 className="text-2xl font-bold">
              {sec.emoji} {sec.title}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map(({ it, n }) => {
                const r = p[toolItemId(row.code, n)];
                return (
                  <Link
                    key={n}
                    to="/tool-item/$code/$n"
                    params={{ code, n: String(n) }}
                    className="tile space-y-2 p-5"
                  >
                    <div className="text-4xl">{it.emoji}</div>
                    <p className="text-sm text-muted-foreground">
                      কাজ {toBn(n)} · {toBn(it.marks)} নম্বর
                    </p>
                    <p className="font-display text-lg font-bold">{it.title}</p>
                    {r ? (
                      <Stars n={starsFor(r)} size={24} />
                    ) : (
                      <p className="text-primary font-semibold">শুরু করো ▶</p>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
