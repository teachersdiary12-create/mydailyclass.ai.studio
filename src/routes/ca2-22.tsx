import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import { SECTIONS, toBn } from "@/lib/assessment-data";
import { C2_ITEMS, C2_META } from "@/lib/c2ch22-data";
import { useProgress, starsFor } from "@/lib/progress";
import { Guide, Stars, Speak } from "@/components/play/ui";
import { cn } from "@/lib/utils";
import { UserBar } from "@/components/UserBar";

const T = "জরুরি পরিস্থিতিতে করণীয় — দ্বিতীয় শ্রেণির মূল্যায়ন খেলা";
const D =
  "দ্বিতীয় শ্রেণি, অধ্যায় ২২: অগ্নিকাণ্ড, পানিতে পড়া, ভূমিকম্প ও বন্যায় করণীয় — খেলার মাধ্যমে ধারাবাহিক মূল্যায়ন।";

export const Route = createFileRoute("/ca2-22")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const p = useProgress();
  const done = C2_ITEMS.filter((i) => p[i.id]).length;
  const auto = C2_ITEMS.reduce(
    (s, i) => s + (p[i.id] && !p[i.id]!.pending ? (p[i.id]!.score ?? 0) : 0),
    0,
  );
  const pending = C2_ITEMS.filter((i) => p[i.id]?.pending).length;

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:py-10">
      <UserBar />
      <Link to="/" search={{ c: 1, s: 3 }} className="text-primary underline">
        ← সব অধ্যায়
      </Link>
      <nav className="flex flex-wrap items-center gap-2 text-base font-semibold text-muted-foreground">
        <span className="rounded-full bg-card px-3 py-1 shadow-pop">
          শ্রেণি: {C2_META.className}
        </span>
        ›<span className="rounded-full bg-card px-3 py-1 shadow-pop">{C2_META.subject}</span>›
        <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground shadow-pop">
          {C2_META.chapter}
        </span>
      </nav>

      <header className="space-y-4">
        <p className="font-semibold text-muted-foreground">{C2_META.title} · পূর্ণমান ৫০</p>
        <h1 className="flex items-center gap-3 text-4xl font-extrabold sm:text-5xl">
          জরুরি পরিস্থিতিতে করণীয় <span className="animate-bob">🚒</span>
          <Speak text="জরুরি পরিস্থিতিতে করণীয়" />
        </h1>
        <div className="card-play space-y-1 p-4 text-base">
          <p className="font-bold">যোগ্যতা: {C2_META.subjectCompetency}</p>
          {C2_META.outcomes.map((o) => (
            <p key={o}>• {o}</p>
          ))}
        </div>
        <Guide text="হ্যালো বন্ধু! বিপদে ভয় পেলে চলবে না। চলো খেলতে খেলতে শিখি, আগুন লাগলে, পানিতে পড়লে বা ভূমিকম্প হলে কী করব।" />
      </header>

      <section className="card-play space-y-2 p-5">
        <div className="flex justify-between font-display text-xl font-bold">
          <span>আমার অগ্রগতি</span>
          <span>{toBn(done)}/১০ কাজ</span>
        </div>
        <div className="h-5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${done * 10}%` }}
          />
        </div>
        <p className="text-muted-foreground">
          স্বয়ংক্রিয় নম্বর: {toBn(auto)} · শিক্ষকের দেখার অপেক্ষায়: {toBn(pending)} টি কাজ
        </p>
      </section>

      {SECTIONS.map((sec) => (
        <section key={sec.id} className="space-y-3">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <span>{sec.emoji}</span> {sec.title}
            <span className="ml-auto rounded-full bg-accent px-3 py-0.5 text-base text-accent-foreground">
              {toBn(sec.marks)} নম্বর
            </span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {C2_ITEMS.filter((i) => i.section === sec.id).map((it) => {
              const r = p[it.id];
              return (
                <Link
                  key={it.id}
                  to="/ca2-22-item/$itemId"
                  params={{ itemId: String(it.id) }}
                  className={cn("tile flex items-center gap-4 p-4", r && "border-primary/60")}
                >
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-muted text-4xl">
                    {it.emoji}
                  </span>
                  <span className="flex-1 space-y-1">
                    <span className="block text-sm font-semibold text-muted-foreground">
                      কাজ {toBn(it.id - 2200)}
                    </span>
                    <span className="block font-display text-lg font-bold leading-tight">
                      {it.title}
                    </span>
                    {r ? (
                      r.pending ? (
                        <span className="flex items-center gap-1 text-sm text-warning">
                          <Clock className="h-4 w-4" /> শিক্ষক দেখবেন
                        </span>
                      ) : (
                        <Stars n={starsFor(r)} />
                      )
                    ) : (
                      <span className="text-sm font-semibold text-primary">শুরু করো ▶</span>
                    )}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}
