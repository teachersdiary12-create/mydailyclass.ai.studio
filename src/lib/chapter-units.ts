import { CURRICULUM } from "./curriculum";
import type { Period } from "./periods";

export type ChapterUnit = {
  /** Underlying curriculum class index */
  c: number;
  /** Underlying curriculum subject index */
  s: number;
  /** Underlying curriculum chapter index */
  k: number;
  /** Optional sub-unit part index (only 0..3 for Class 1 English for Today Unit 2) */
  u?: number | undefined;
  /** Display title for chapter cards, dropdowns, breadcrumbs, and assessment titles */
  title: string;
  /** True when the underlying chapter is partitioned into separate sub-unit cards */
  isSplitUnit: boolean;
  /** Optional 0-based inclusive period index range within periods-data.json[c/s/k] */
  periodRange?: [number, number] | undefined;
  /** Storage slot under ca:c/s/k/<caSlot> and caItemId(..., p = caSlot, ...) */
  caSlot: number;
};

type SubUnitDef = {
  u: number;
  title: string;
  periodRange: [number, number];
};

/**
 * Specifically splits Class 1 ("প্রথম", c=0) -> "English for Today" (s=1) ->
 * "Unit 2: Alphabet and Numbers" (k=1) into 4 separate cards based on
 * the 68 sessions (indices 0..67) in periods-data.json["0/1/1"].
 */
export const CLASS1_ENGLISH_UNIT2_SUBUNITS: readonly SubUnitDef[] = [
  {
    u: 0,
    title: "Unit 2: Alphabet and Numbers (Lessons 1-5)",
    periodRange: [0, 12], // Session 11..23 (TB-12..TB-22)
  },
  {
    u: 1,
    title: "Unit 2: Alphabet and Numbers (Lessons 6-10)",
    periodRange: [13, 26], // Session 24..37 (TB-23..TB-33)
  },
  {
    u: 2,
    title: "Unit 2: Alphabet and Numbers (Lessons 11-15)",
    periodRange: [27, 44], // Session 38..55 (TB-34..TB-47)
  },
  {
    u: 3,
    title: "Unit 2: Alphabet and Numbers (Lessons 16-21)",
    periodRange: [45, 67], // Session 56..78 (TB-48..TB-63)
  },
];

export function isClass1EnglishUnit2(c: number, s: number, k: number): boolean {
  const cls = CURRICULUM[c];
  const subj = cls?.subjects[s];
  const ch = subj?.chapters[k] ?? "";
  return (
    c === 0 &&
    Boolean(subj?.name.toLowerCase().includes("english")) &&
    k === 1 &&
    ch.includes("Unit 2")
  );
}

export function getSubjectChapterUnits(c: number, s: number): ChapterUnit[] {
  const cls = CURRICULUM[c];
  const subj = cls?.subjects[s];
  if (!subj) return [];

  const out: ChapterUnit[] = [];
  subj.chapters.forEach((ch, k) => {
    if (isClass1EnglishUnit2(c, s, k)) {
      for (const sub of CLASS1_ENGLISH_UNIT2_SUBUNITS) {
        out.push({
          c,
          s,
          k,
          u: sub.u,
          title: sub.title,
          isSplitUnit: true,
          periodRange: sub.periodRange,
          caSlot: sub.u,
        });
      }
    } else {
      out.push({
        c,
        s,
        k,
        u: undefined,
        title: ch,
        isSplitUnit: false,
        periodRange: undefined,
        caSlot: 0,
      });
    }
  });
  return out;
}

export function resolveChapterUnit(c: number, s: number, k: number, u?: number): ChapterUnit {
  const safeC = Math.min(CURRICULUM.length - 1, Math.max(0, c));
  const cls = CURRICULUM[safeC] ?? CURRICULUM[0]!;
  const safeS = Math.min(cls.subjects.length - 1, Math.max(0, s));
  const subj = cls.subjects[safeS] ?? cls.subjects[0]!;
  const safeK = Math.min(subj.chapters.length - 1, Math.max(0, k));
  const ch = subj.chapters[safeK] ?? subj.chapters[0]!;

  if (isClass1EnglishUnit2(safeC, safeS, safeK)) {
    const safeU =
      typeof u === "number" && Number.isInteger(u)
        ? Math.min(CLASS1_ENGLISH_UNIT2_SUBUNITS.length - 1, Math.max(0, u))
        : 0;
    const sub = CLASS1_ENGLISH_UNIT2_SUBUNITS[safeU]!;
    return {
      c: safeC,
      s: safeS,
      k: safeK,
      u: sub.u,
      title: sub.title,
      isSplitUnit: true,
      periodRange: sub.periodRange,
      caSlot: sub.u,
    };
  }

  return {
    c: safeC,
    s: safeS,
    k: safeK,
    u: undefined,
    title: ch,
    isSplitUnit: false,
    periodRange: undefined,
    caSlot: 0,
  };
}

export function encodeChapterUnitValue(k: number, u?: number): string {
  return u !== undefined ? `${k}:${u}` : String(k);
}

export function parseChapterUnitValue(raw: string): { k: number; u?: number | undefined } {
  const [kStr, uStr] = raw.split(":");
  const k = Number(kStr);
  const u = uStr !== undefined ? Number(uStr) : undefined;
  return {
    k: Number.isInteger(k) && k >= 0 ? k : 0,
    ...(u !== undefined && Number.isInteger(u) && u >= 0 ? { u } : {}),
  };
}

export type IndexedPeriod = {
  period: Period;
  originalIndex: number;
};

export function filterPeriodsForUnit(periods: Period[], unit: ChapterUnit): IndexedPeriod[] {
  const indexed = periods.map((period, originalIndex) => ({ period, originalIndex }));
  if (!unit.periodRange) return indexed;
  const [start, end] = unit.periodRange;
  return indexed.filter((item) => item.originalIndex >= start && item.originalIndex <= end);
}

function summarizePageList(values: string[]): string {
  const clean = values.map((v) => v.trim()).filter(Boolean);
  if (clean.length === 0) return "";
  if (clean.length === 1) return clean[0]!;

  const first = clean[0]!;
  const last = clean[clean.length - 1]!;
  if (first === last) return first;

  // Try combining common prefixes like "TB-12" .. "TB-22" -> "TB-12–22"
  const m1 = /^([A-Za-zঅ-হ]+)[-\s]*(\d+|[০-৯]+)(?:.*)?$/.exec(first);
  const m2 = /^([A-Za-zঅ-হ]+)[-\s]*(?:\d+|[০-৯]+)(?:[-\s]+(\d+|[০-৯]+))?$/.exec(last);
  if (m1 && m2 && m1[1] === m2[1]) {
    const startNum = m1[2]!;
    const endPartMatch = /(\d+|[০-৯]+)\s*$/.exec(last);
    const endNum = endPartMatch?.[1];
    if (endNum && startNum !== endNum) {
      return `${m1[1]}-${startNum}–${endNum}`;
    }
  }
  return `${first} – ${last}`;
}

export function summarizeUnitPages(items: IndexedPeriod[]): {
  tbSummary: string;
  tgSummary: string;
} {
  return {
    tbSummary: summarizePageList(items.map((x) => x.period.tb)),
    tgSummary: summarizePageList(items.map((x) => x.period.tg)),
  };
}
