import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { UserBar } from "@/components/UserBar";
import { CURRICULUM } from "@/lib/curriculum";
import { resolveChapterUnit } from "@/lib/chapter-units";
import { loadPeriods, type Period } from "@/lib/periods";
import { fetchPeriodSlide, type LessonSlideRecord } from "@/lib/slides-db";
import { SlideDeckPlayer } from "@/components/slides/SlideDeckPlayer";
import { useAuth, isStaff } from "@/lib/auth";
import { toBn } from "@/lib/assessment-data";

type Search = {
  c?: number | undefined;
  s?: number | undefined;
  k?: number | undefined;
  u?: number | undefined;
  p?: number | undefined;
};

export const Route = createFileRoute("/slides")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const c = Number(s["c"]);
    const sub = Number(s["s"]);
    const k = Number(s["k"]);
    const u = Number(s["u"]);
    const p = Number(s["p"]);
    return {
      ...(Number.isInteger(c) && c >= 0 ? { c } : {}),
      ...(Number.isInteger(sub) && sub >= 0 ? { s: sub } : {}),
      ...(Number.isInteger(k) && k >= 0 ? { k } : {}),
      ...(Number.isInteger(u) && u >= 0 ? { u } : {}),
      ...(Number.isInteger(p) && p >= 0 ? { p } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "পাঠ উপস্থাপন স্লাইড — পরিবেশ বন্ধু" },
      {
        name: "description",
        content: "পিরিয়ডভিত্তিক ১৬ ধাপের ১৬:৯ ওয়াইডস্ক্রিন ইন্টারঅ্যাক্টিভ পাঠ উপস্থাপন।",
      },
      { property: "og:title", content: "পাঠ উপস্থাপন স্লাইড" },
      {
        property: "og:description",
        content: "পিরিয়ডভিত্তিক ১৬ ধাপের ১৬:৯ ওয়াইডস্ক্রিন ইন্টারঅ্যাক্টিভ পাঠ উপস্থাপন।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SlidesViewerPage,
});

function SlidesViewerPage() {
  const { c = 0, s = 0, k = 0, u, p = 0 } = Route.useSearch();
  const navigate = useNavigate();
  const { roles } = useAuth();
  const chapterKey = `${c}/${s}/${k}`;
  const unit = resolveChapterUnit(c, s, k, u);

  const [record, setRecord] = useState<LessonSlideRecord | null | undefined>(undefined);
  const [period, setPeriod] = useState<Period | null>(null);

  useEffect(() => {
    setRecord(undefined);
    fetchPeriodSlide(chapterKey, p).then(setRecord);
    loadPeriods(chapterKey).then((list) => setPeriod(list[p] ?? null));
  }, [chapterKey, p]);

  const cls = CURRICULUM[c];
  const subj = cls?.subjects[s];

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      <UserBar />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <Link
            to="/"
            search={{ c, s, k, ...(unit.u !== undefined ? { u: unit.u } : {}) }}
            className="rounded-full bg-card px-3 py-1 shadow-pop text-primary"
          >
            ← পিরিয়ড তালিকা
          </Link>
          {cls && (
            <span className="rounded-full bg-card px-3 py-1 shadow-pop">{cls.name} শ্রেণি</span>
          )}
          {subj && <span className="rounded-full bg-card px-3 py-1 shadow-pop">{subj.name}</span>}
          {unit.title && (
            <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground shadow-pop">
              {unit.title}
            </span>
          )}
        </nav>
        {isStaff(roles) && (
          <Link
            to="/admin/slides"
            search={{ c, s, k, ...(unit.u !== undefined ? { u: unit.u } : {}), p }}
            className="rounded-full bg-secondary px-4 py-1.5 text-xs font-bold text-secondary-foreground shadow-pop"
          >
            ✏️ স্লাইড সম্পাদনা করুন
          </Link>
        )}
      </div>

      {period && (
        <div className="rounded-2xl bg-card px-4 py-3 shadow-pop flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold text-primary">{period.label}</span>
            <p className="font-display text-lg font-bold">{period.title}</p>
          </div>
          {(period.tb || period.tg) && (
            <p className="text-xs text-muted-foreground">
              {[
                period.tb && `📘 পাঠ্যবই: ${period.tb}`,
                period.tg && `📗 শিক্ষক সহায়িকা: ${period.tg}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
      )}

      {record === undefined ? (
        <div className="card-play p-10 text-center text-muted-foreground">স্লাইড লোড হচ্ছে…</div>
      ) : !record ? (
        <div className="card-play space-y-3 p-8 text-center">
          <p className="text-xl font-bold">
            {period?.label || `পিরিয়ড ${toBn(p + 1)}`}-এর জন্য এখনো কোনো পাঠ উপস্থাপন স্লাইড যুক্ত করা
            হয়নি।
          </p>
          {isStaff(roles) && (
            <Link
              to="/admin/slides"
              search={{ c, s, k, ...(unit.u !== undefined ? { u: unit.u } : {}), p }}
              className="inline-block rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground shadow-pop-primary"
            >
              ➕ এখান থেকে স্লাইড যুক্ত করুন
            </Link>
          )}
        </div>
      ) : record.deck ? (
        <SlideDeckPlayer
          deck={record.deck}
          onExit={() =>
            void navigate({
              to: "/",
              search: { c, s, k, ...(unit.u !== undefined ? { u: unit.u } : {}) },
            })
          }
        />
      ) : (
        <div className="card-play space-y-4 p-5 text-center">
          <p className="font-bold">বাহ্যিক স্লাইড লিংক:</p>
          <a
            href={record.slide_url}
            target="_blank"
            rel="noreferrer"
            className="inline-block rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground"
          >
            স্লাইড খুলুন ↗
          </a>
        </div>
      )}
    </main>
  );
}
