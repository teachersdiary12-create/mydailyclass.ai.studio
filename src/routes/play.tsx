import { createFileRoute, Link } from "@tanstack/react-router";
import { RotateCcw, Clock } from "lucide-react";
import { SECTIONS, ITEMS, toBn } from "@/lib/assessment-data";
import { useProgress, starsFor, resetProgress } from "@/lib/progress";
import { Guide, Stars, Speak } from "@/components/play/ui";
import { cn } from "@/lib/utils";
import { UserBar } from "@/components/UserBar";

export const Route = createFileRoute("/play")({
  head: () => ({
    meta: [
      { title: "পরিবেশ বন্ধু — প্রথম শ্রেণির মূল্যায়ন খেলা" },
      {
        name: "description",
        content:
          "প্রথম শ্রেণির ধারাবাহিক মূল্যায়ন: অধ্যায় ১ আমাদের পরিবেশ — ছবি, মিলকরণ ও খেলার মাধ্যমে।",
      },
      { property: "og:title", content: "পরিবেশ বন্ধু — প্রথম শ্রেণির মূল্যায়ন খেলা" },
      {
        property: "og:description",
        content: "শিশুদের জন্য খেলাভিত্তিক ধারাবাহিক মূল্যায়ন — আমাদের পরিবেশ।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const p = useProgress();
  const done = ITEMS.filter((i) => p[i.id]).length;
  const auto = ITEMS.reduce((s, i) => s + (p[i.id]?.score ?? 0), 0);
  const pending = ITEMS.filter((i) => p[i.id]?.pending).length;
  const badges = [
    { t: "পরিবেশ বন্ধু", e: "🌱", on: !!p[1] && !!p[3] },
    { t: "মিল খুঁজে পাই", e: "🔗", on: !!p[2] && !!p[8] },
    { t: "ছবি আঁকার বন্ধু", e: "🎨", on: !!p[4] },
    { t: "জ্ঞানী বন্ধু", e: "🦉", on: [5, 6, 7, 9].every((k) => p[k]) },
  ];

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:py-10">
      <UserBar />
      <Link to="/" className="text-primary underline">
        ← সব শ্রেণি
      </Link>
      <nav className="flex flex-wrap items-center gap-2 text-base font-semibold text-muted-foreground">
        <span className="rounded-full bg-card px-3 py-1 shadow-pop">শ্রেণি: প্রথম</span>›
        <span className="rounded-full bg-card px-3 py-1 shadow-pop">
          সামাজিক বিজ্ঞান ও প্রাথমিক বিজ্ঞান (সমন্বিত)
        </span>
        ›
        <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground shadow-pop">
          প্রথম অধ্যায়: আমাদের পরিবেশ
        </span>
      </nav>

      <header className="space-y-5">
        <h1 className="flex items-center gap-3 text-4xl font-extrabold sm:text-5xl">
          আমাদের পরিবেশ <span className="animate-bob">🌳</span>
          <Speak text="আমাদের পরিবেশ" />
        </h1>
        <Guide text="হ্যালো বন্ধু! আমি পেঁচা। চলো খেলতে খেলতে আমাদের পরিবেশ চিনি। যেকোনো কাজে চাপ দিয়ে শুরু করো।" />
      </header>

      <section className="card-play grid gap-4 p-5 sm:grid-cols-[1fr_auto]">
        <div className="space-y-2">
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
        </div>
        <div className="flex flex-wrap gap-2">
          {badges.map((b) => (
            <div
              key={b.t}
              title={b.t}
              className={cn(
                "flex w-20 flex-col items-center rounded-2xl border-3 p-2 text-center text-xs font-semibold",
                b.on ? "border-warning bg-accent/40" : "border-border opacity-40 grayscale",
              )}
            >
              <span className="text-3xl">{b.e}</span>
              {b.t}
            </div>
          ))}
        </div>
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
            {ITEMS.filter((i) => i.section === sec.id).map((it) => {
              const r = p[it.id];
              return (
                <Link
                  key={it.id}
                  to="/item/$itemId"
                  params={{ itemId: String(it.id) }}
                  className={cn("tile flex items-center gap-4 p-4", r && "border-primary/60")}
                >
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-muted text-4xl">
                    {it.emoji}
                  </span>
                  <span className="flex-1 space-y-1">
                    <span className="block text-sm font-semibold text-muted-foreground">
                      কাজ {toBn(it.id)}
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

      <footer className="flex justify-center pt-4">
        <button
          type="button"
          onClick={() => confirm("সব অগ্রগতি মুছে নতুন করে শুরু করবে?") && resetProgress()}
          className="flex items-center gap-2 text-sm text-muted-foreground underline"
        >
          <RotateCcw className="h-4 w-4" /> নতুন করে শুরু (ডেমো)
        </button>
      </footer>
    </main>
  );
}
