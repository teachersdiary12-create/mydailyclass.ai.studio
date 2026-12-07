import { createFileRoute, Link } from "@tanstack/react-router";
import { CURRICULUM } from "@/lib/curriculum";
import { UserBar } from "@/components/UserBar";
import { toBn } from "@/lib/assessment-data";
import { useEffect, useMemo, useState } from "react";
import { loadPeriods, type Period } from "@/lib/periods";
import { fetchChapterSlides, type LessonSlideRecord } from "@/lib/slides-db";
import { useAuth, isStaff } from "@/lib/auth";
import { resolveCaRubricScheme } from "@/lib/continuous-assessment";
import {
  filterPeriodsForUnit,
  getSubjectChapterUnits,
  resolveChapterUnit,
} from "@/lib/chapter-units";

type Search = {
  c?: number | undefined;
  s?: number | undefined;
  k?: number | undefined;
  u?: number | undefined;
};

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const c = Number(s["c"]),
      sub = Number(s["s"]),
      k = Number(s["k"]),
      u = Number(s["u"]);
    return {
      ...(Number.isInteger(c) && c >= 0 ? { c } : {}),
      ...(Number.isInteger(sub) && sub >= 0 ? { s: sub } : {}),
      ...(Number.isInteger(k) && k >= 0 ? { k } : {}),
      ...(Number.isInteger(u) && u >= 0 ? { u } : {}),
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
  const { c, s, k: chIdx, u } = Route.useSearch();
  const { roles } = useAuth();
  const cls = c !== undefined ? CURRICULUM[c] : undefined;
  const subj = cls && s !== undefined ? cls.subjects[s] : undefined;
  const chapter = subj && chIdx !== undefined ? subj.chapters[chIdx] : undefined;

  const subjectUnits = useMemo(
    () => (c !== undefined && s !== undefined ? getSubjectChapterUnits(c, s) : []),
    [c, s],
  );
  const activeUnit = useMemo(
    () =>
      c !== undefined && s !== undefined && chIdx !== undefined
        ? resolveChapterUnit(c, s, chIdx, u)
        : undefined,
    [c, s, chIdx, u],
  );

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

  const visiblePeriods = useMemo(() => {
    if (!periods) return null;
    if (!activeUnit) return periods.map((period, originalIndex) => ({ period, originalIndex }));
    return filterPeriodsForUnit(periods, activeUnit);
  }, [periods, activeUnit]);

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
        {chapter !== undefined && activeUnit && (
          <>
            ›
            <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground shadow-pop">
              {activeUnit.title}
            </span>
          </>
        )}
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
            {cls.subjects.map((sb, j) => {
              const unitCount = getSubjectChapterUnits(c!, j).length;
              return (
                <Link key={sb.name} to="/" search={{ c, s: j }} className="tile space-y-1 p-5">
                  <span className="block font-display text-xl font-bold leading-tight">
                    {sb.name}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {toBn(unitCount)} টি অধ্যায়
                  </span>
                </Link>
              );
            })}
          </div>
        </>
      )}

      {cls && subj && chapter === undefined && (
        <>
          <h1 className="text-3xl font-extrabold">{subj.name} — অধ্যায়</h1>
          <div className="grid gap-3 sm:grid-cols-2">
            {subjectUnits.map((unit, idx) => (
              <Link
                key={`${unit.k}-${unit.u ?? "all"}`}
                to="/"
                search={{
                  c,
                  s,
                  k: unit.k,
                  ...(unit.u !== undefined ? { u: unit.u } : {}),
                }}
                className="tile flex items-center justify-between gap-3 p-4"
                style={{ borderColor: CARD_COLORS[idx % CARD_COLORS.length] }}
              >
                <span className="font-semibold">{unit.title}</span>
                <span className="shrink-0 text-sm font-semibold text-primary">
                  📚 পিরিয়ড ও পাঠ ▶
                </span>
              </Link>
            ))}
          </div>
        </>
      )}

      {chapter !== undefined && activeUnit && (
        <>
          <h1 className="text-3xl font-extrabold">{activeUnit.title} — পিরিয়ড</h1>
          {visiblePeriods === null ? (
            <p className="text-muted-foreground">লোড হচ্ছে…</p>
          ) : visiblePeriods.length === 0 ? (
            <p className="text-muted-foreground">এই অধ্যায়ের পিরিয়ড এখনো যুক্ত হয়নি।</p>
          ) : (
            <ol className="grid gap-4 sm:grid-cols-2">
              {visiblePeriods.map(({ period: p, originalIndex }, idx) => {
                const col = CARD_COLORS[idx % CARD_COLORS.length];
                const slideRec = slidesMap[originalIndex];
                const canViewSlide = slideRec && (slideRec.published || isStaff(roles));
                return (
                  <li
                    key={originalIndex}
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
                    {(canViewSlide || isStaff(roles)) && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {canViewSlide && (
                          <Link
                            to="/slides"
                            search={{
                              c,
                              s,
                              k: chIdx,
                              ...(activeUnit.u !== undefined ? { u: activeUnit.u } : {}),
                              p: originalIndex,
                            }}
                            className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-pop"
                          >
                            🎞️ পাঠ উপস্থাপন (
                            {slideRec.deck ? `${toBn(slideRec.deck.slides.length)} স্লাইড` : "দেখুন"})
                            ▶
                          </Link>
                        )}
                        {isStaff(roles) && (
                          <Link
                            to="/admin/slides"
                            search={{
                              c,
                              s,
                              k: chIdx,
                              ...(activeUnit.u !== undefined ? { u: activeUnit.u } : {}),
                              p: originalIndex,
                            }}
                            className="rounded-full bg-card px-3 py-1 text-xs font-bold text-foreground shadow-pop"
                          >
                            {slideRec ? "✏️ স্লাইড সম্পাদনা" : "➕ স্লাইড যুক্ত করুন"}
                          </Link>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
          {cls && subj && (
            <section
              className="card-play space-y-3 border-accent p-6 text-center"
              style={{ background: "color-mix(in oklab, var(--accent) 30%, var(--card))" }}
            >
              <div className="animate-bob text-5xl">🏆</div>
              <h2 className="text-2xl font-extrabold">অধ্যায়ভিত্তিক মূল্যায়ন</h2>
              <p className="text-muted-foreground">সব পাঠ শেষ? এবার নিজেকে যাচাই করো!</p>
              <div className="mx-auto max-w-md">
                <Link
                  to="/continuous-assessment"
                  search={{
                    c,
                    s,
                    k: chIdx,
                    ...(activeUnit.u !== undefined ? { u: activeUnit.u } : {}),
                  }}
                  className="tile flex items-center justify-between gap-3 border-primary/60 bg-card p-4"
                >
                  <span className="font-semibold text-left">
                    📋 এই অধ্যায়ের ধারাবাহিক মূল্যায়ন (পূর্ণমান{" "}
                    {toBn(resolveCaRubricScheme(cls.name, subj.name).totalMarks)} নম্বর)
                  </span>
                  <span className="shrink-0 font-bold text-primary">📋 ধারাবাহিক মূল্যায়ন ▶</span>
                </Link>
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
