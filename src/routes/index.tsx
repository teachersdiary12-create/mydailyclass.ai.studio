import { createFileRoute, Link } from "@tanstack/react-router";
import { CURRICULUM, PLAYABLE } from "@/lib/curriculum";
import { UserBar } from "@/components/UserBar";
import { toBn } from "@/lib/assessment-data";
import { useEffect, useState } from "react";
import { fetchToolKeys } from "@/lib/tools-db";
import { loadPeriods, type Period } from "@/lib/periods";
import { fetchChapterSlides, type LessonSlideRecord } from "@/lib/slides-db";
import { useAuth, isStaff } from "@/lib/auth";

type Search = { c?: number | undefined; s?: number | undefined; k?: number | undefined };

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const c = Number(s["c"]),
      sub = Number(s["s"]),
      k = Number(s["k"]);
    return {
      ...(Number.isInteger(c) ? { c } : {}),
      ...(Number.isInteger(sub) ? { s: sub } : {}),
      ...(Number.isInteger(k) ? { k } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "ধারাবাহিক মূল্যায়ন — শ্রেণি, বিষয় ও অধ্যায়" },
      {
        name: "description",
        content: "প্রথম থেকে পঞ্চম শ্রেণির প্রতিটি বিষয়ের অধ্যায়ভিত্তিক খেলাভিত্তিক মূল্যায়ন।",
      },
      { property: "og:title", content: "ধারাবাহিক মূল্যায়ন — শ্রেণি, বিষয় ও অধ্যায়" },
      {
        property: "og:description",
        content: "প্রথম থেকে পঞ্চম শ্রেণির অধ্যায়ভিত্তিক খেলাভিত্তিক মূল্যায়ন।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Browse,
});

const CARD_COLORS = [
  "var(--chart-1)",
  "var(--chart-4)",
  "var(--chart-2)",
  "var(--chart-5)",
  "var(--warning)",
];
const EMOJI = ["🌱", "🌿", "🌳", "🍎", "⭐"];

function Browse() {
  const { c, s, k: chIdx } = Route.useSearch();
  const { roles } = useAuth();
  const cls = c !== undefined ? CURRICULUM[c] : undefined;
  const [db, setDb] = useState<Record<string, number>>({});
  useEffect(() => {
    fetchToolKeys().then(setDb);
  }, []);
  const subj = cls && s !== undefined ? cls.subjects[s] : undefined;
  const chapter = subj && chIdx !== undefined ? subj.chapters[chIdx] : undefined;
  const [periods, setPeriods] = useState<Period[] | null>(null);
  const [slidesMap, setSlidesMap] = useState<Record<number, LessonSlideRecord>>({});
  useEffect(() => {
    if (chapter === undefined) return;
    setPeriods(null);
    setSlidesMap({});
    const key = `${c}/${s}/${chIdx}`;
    loadPeriods(key).then(setPeriods);
    fetchChapterSlides(key).then(setSlidesMap);
  }, [c, s, chIdx, chapter]);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-10">
      <UserBar />
      <nav className="flex flex-wrap items-center gap-2 text-base font-semibold">
        <Link to="/" search={{}} className="rounded-full bg-card px-3 py-1 shadow-pop">
          সব শ্রেণি
        </Link>
        {cls && (
          <>
            ›
            <Link to="/" search={{ c }} className="rounded-full bg-card px-3 py-1 shadow-pop">
              {cls.name} শ্রেণি
            </Link>
          </>
        )}
        {subj &&
          (chapter === undefined ? (
            <>
              ›
              <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground shadow-pop">
                {subj.name}
              </span>
            </>
          ) : (
            <>
              ›
              <Link to="/" search={{ c, s }} className="rounded-full bg-card px-3 py-1 shadow-pop">
                {subj.name}
              </Link>
            </>
          ))}
        {chapter !== undefined && (
          <>
            ›
            <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground shadow-pop">
              {chapter}
            </span>
          </>
        )}
        <Link
          to="/continuous-assessment"
          search={{
            ...(c !== undefined ? { c } : {}),
            ...(s !== undefined ? { s } : {}),
            ...(chIdx !== undefined ? { k: chIdx } : {}),
          }}
          className="ml-auto rounded-full bg-secondary px-4 py-1 text-sm font-extrabold text-secondary-foreground shadow-pop"
        >
          📋 ধারাবাহিক মূল্যায়ন ▶
        </Link>
      </nav>

      {!cls && (
        <>
          <h1 className="text-4xl font-extrabold">শ্রেণি বেছে নাও</h1>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CURRICULUM.map((k, i) => (
              <Link
                key={k.name}
                to="/"
                search={{ c: i }}
                className="tile flex items-center gap-4 p-5"
              >
                <span className="text-5xl">{EMOJI[i]}</span>
                <span className="font-display text-2xl font-bold">{k.name} শ্রেণি</span>
              </Link>
            ))}
          </div>
        </>
      )}

      {cls && !subj && (
        <>
          <h1 className="text-3xl font-extrabold">{cls.name} শ্রেণি — বিষয়</h1>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cls.subjects.map((sb, j) => (
              <Link key={sb.name} to="/" search={{ c, s: j }} className="tile space-y-1 p-5">
                <span className="block font-display text-xl font-bold leading-tight">
                  {sb.name}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {toBn(sb.chapters.length)} টি অধ্যায়
                </span>
              </Link>
            ))}
          </div>
        </>
      )}

      {cls && subj && chapter === undefined && (
        <>
          <h1 className="text-3xl font-extrabold">{subj.name} — অধ্যায়</h1>
          <div className="grid gap-3 sm:grid-cols-2">
            {subj.chapters.map((ch, k) => (
              <Link
                key={k}
                to="/"
                search={{ c, s, k }}
                className="tile flex items-center justify-between gap-3 p-4"
                style={{ borderColor: CARD_COLORS[k % CARD_COLORS.length] }}
              >
                <span className="font-semibold">{ch}</span>
                <span className="shrink-0 text-sm font-semibold text-primary">
                  📚 পিরিয়ড ও পাঠ ▶
                </span>
              </Link>
            ))}
          </div>
        </>
      )}

      {chapter !== undefined && (
        <>
          <h1 className="text-3xl font-extrabold">{chapter} — পিরিয়ড</h1>
          {periods === null ? (
            <p className="text-muted-foreground">লোড হচ্ছে…</p>
          ) : periods.length === 0 ? (
            <p className="text-muted-foreground">এই অধ্যায়ের পিরিয়ড এখনো যুক্ত হয়নি।</p>
          ) : (
            <ol className="grid gap-4 sm:grid-cols-2">
              {periods.map((p, i) => {
                const col = CARD_COLORS[i % CARD_COLORS.length];
                const slideRec = slidesMap[i];
                const canViewSlide = slideRec && (slideRec.published || isStaff(roles));
                return (
                  <li
                    key={i}
                    className="tile animate-pop flex flex-col justify-between gap-3 p-4"
                    style={{
                      borderColor: col,
                      background: `color-mix(in oklab, ${col} 14%, var(--card))`,
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className="shrink-0 rounded-full px-3 py-1 text-sm font-bold text-primary-foreground"
                        style={{ background: col }}
                      >
                        {p.label}
                      </span>
                      <span className="space-y-1">
                        <span className="block font-display text-lg font-bold leading-snug">
                          {p.title}
                        </span>
                        {(p.tb || p.tg) && (
                          <span className="block text-xs text-muted-foreground">
                            {[p.tb && `📘 পাঠ্যবই: ${p.tb}`, p.tg && `📗 শিক্ষক সহায়িকা: ${p.tg}`]
                              .filter(Boolean)
                              .join(" • ")}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Link
                        to="/continuous-assessment"
                        search={{ c, s, k: chIdx, p: i }}
                        className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground shadow-pop"
                      >
                        📋 ধারাবাহিক মূল্যায়ন ▶
                      </Link>
                      {canViewSlide && (
                        <Link
                          to="/slides"
                          search={{ c, s, k: chIdx, p: i }}
                          className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-pop"
                        >
                          🎞️ পাঠ উপস্থাপন (
                          {slideRec.deck ? `${toBn(slideRec.deck.slides.length)} স্লাইড` : "দেখুন"}) ▶
                        </Link>
                      )}
                      {isStaff(roles) && (
                        <Link
                          to="/admin/slides"
                          search={{ c, s, k: chIdx, p: i }}
                          className="rounded-full bg-card px-3 py-1 text-xs font-bold text-foreground shadow-pop"
                        >
                          {slideRec ? "✏️ স্লাইড সম্পাদনা" : "➕ স্লাইড যুক্ত করুন"}
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <section
            className="card-play space-y-3 border-accent p-6 text-center"
            style={{ background: "color-mix(in oklab, var(--accent) 30%, var(--card))" }}
          >
            <div className="animate-bob text-5xl">🏆</div>
            <h2 className="text-2xl font-extrabold">অধ্যায়ভিত্তিক মূল্যায়ন</h2>
            <p className="text-muted-foreground">সব পাঠ শেষ? এবার নিজেকে যাচাই করো!</p>
            <div className="mx-auto max-w-md space-y-2">
              {chapterTile(chapter, chIdx!)}
              <Link
                to="/continuous-assessment"
                search={{ c, s, k: chIdx }}
                className="tile flex items-center justify-between gap-3 border-secondary/70 bg-secondary/20 p-4"
              >
                <span className="font-semibold">📋 এই অধ্যায়ের ধারাবাহিক মূল্যায়ন (৩০/৫০ নম্বর)</span>
                <span className="shrink-0 font-semibold text-primary">প্রবেশ করো ▶</span>
              </Link>
            </div>
          </section>
        </>
      )}
    </main>
  );

  function chapterTile(ch: string, k: number) {
    const href = PLAYABLE[`${c}/${s}/${k}`];
    const code = db[`${c}/${s}/${k}`];
    if (!href && code)
      return (
        <Link
          key={k}
          to="/tool/$code"
          params={{ code: String(code) }}
          className="tile flex items-center justify-between gap-3 border-primary/60 p-4"
        >
          <span className="font-semibold">{ch}</span>
          <span className="shrink-0 font-semibold text-primary">শুরু করো ▶</span>
        </Link>
      );
    return href ? (
      <Link
        key={k}
        to={href as "/play"}
        className="tile flex items-center justify-between gap-3 border-primary/60 p-4"
      >
        <span className="font-semibold">{ch}</span>
        <span className="shrink-0 font-semibold text-primary">শুরু করো ▶</span>
      </Link>
    ) : (
      <div key={k} className="tile flex items-center justify-between gap-3 p-4 opacity-70">
        <span className="font-semibold">{ch}</span>
        <span className="shrink-0 text-sm text-muted-foreground">শীঘ্রই আসছে</span>
      </div>
    );
  }
}
