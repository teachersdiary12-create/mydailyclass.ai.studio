import { describe, expect, it } from "vitest";
import periodsData from "./periods-data.json";
import { caItemId } from "./continuous-assessment";
import {
  CLASS1_ENGLISH_UNIT2_SUBUNITS,
  encodeChapterUnitValue,
  filterPeriodsForUnit,
  getSubjectChapterUnits,
  parseChapterUnitValue,
  resolveChapterUnit,
  summarizeUnitPages,
} from "./chapter-units";
import { loadPeriods } from "./periods";

describe("Class 1 English for Today Unit 2 four-part split & chapter-level CA helpers", () => {
  it("splits ONLY Class 1 English for Today Unit 2 into 4 separate cards and keeps other units intact", () => {
    const c1Eng = getSubjectChapterUnits(0, 1);
    expect(c1Eng.map((u) => u.title)).toEqual([
      "Unit 1: Greetings and Farewells",
      "Unit 2: Alphabet and Numbers (Lessons 1-5)",
      "Unit 2: Alphabet and Numbers (Lessons 6-10)",
      "Unit 2: Alphabet and Numbers (Lessons 11-15)",
      "Unit 2: Alphabet and Numbers (Lessons 16-21)",
      "Unit 3: Classroom Instructions",
      "Unit 4: Questions and Answers",
      "Unit 5: Rhymes and Sounds",
    ]);

    // Class 2 English for Today (c=1, s=2) must NOT be split
    const c2Eng = getSubjectChapterUnits(1, 2);
    expect(c2Eng.some((u) => u.isSplitUnit)).toBe(false);
    expect(c2Eng.find((u) => u.k === 1)?.title).toBe("Unit 2: Alphabet and Numbers");

    // Class 1 Bangla (c=0, s=0) must NOT be split
    const c1Bangla = getSubjectChapterUnits(0, 0);
    expect(c1Bangla.some((u) => u.isSplitUnit)).toBe(false);
  });

  it("partitions all 68 Unit 2 sessions cleanly across Lessons 1-5, 6-10, 11-15, and 16-21", async () => {
    const allUnit2 = await loadPeriods("0/1/1");
    expect(allUnit2).toHaveLength((periodsData as Record<string, unknown[][]>)["0/1/1"]!.length);
    expect(allUnit2).toHaveLength(68);

    const parts = CLASS1_ENGLISH_UNIT2_SUBUNITS.map((sub) => {
      const unit = resolveChapterUnit(0, 1, 1, sub.u);
      const filtered = filterPeriodsForUnit(allUnit2, unit);
      const summary = summarizeUnitPages(filtered);
      return { unit, filtered, summary };
    });

    // Exact non-overlapping contiguous partition covering indices 0..67
    expect(parts.reduce((acc, p) => acc + p.filtered.length, 0)).toBe(68);

    expect(parts[0]!.filtered[0]!.period.title).toContain("Lesson 1:");
    expect(parts[0]!.filtered.at(-1)!.period.title).toContain("Lesson 5:");
    expect(parts[0]!.summary.tbSummary).toBe("TB-12–22");

    expect(parts[1]!.filtered[0]!.period.title).toContain("Lesson 6:");
    expect(parts[1]!.filtered.at(-1)!.period.title).toContain("Lesson 10:");
    expect(parts[1]!.summary.tbSummary).toBe("TB-23–33");

    expect(parts[2]!.filtered[0]!.period.title).toContain("Lesson 11:");
    expect(parts[2]!.filtered.at(-1)!.period.title).toContain("Lesson 15:");
    expect(parts[2]!.summary.tbSummary).toBe("TB-34–47");

    expect(parts[3]!.filtered[0]!.period.title).toContain("Lesson 16:");
    expect(parts[3]!.filtered.at(-1)!.period.title).toContain("Lesson 21:");
    expect(parts[3]!.summary.tbSummary).toBe("TB-48–63");
  });

  it("generates distinct chapter-level CA slots & non-colliding int4 item IDs for the 4 Unit 2 cards and Unit 3", () => {
    const ids = new Set<number>();
    for (const u of [0, 1, 2, 3]) {
      const unit = resolveChapterUnit(0, 1, 1, u);
      ids.add(caItemId(unit.c, unit.s, unit.k, unit.caSlot, 1));
    }
    const unit3 = resolveChapterUnit(0, 1, 2);
    ids.add(caItemId(unit3.c, unit3.s, unit3.k, unit3.caSlot, 1));
    expect(ids.size).toBe(5);
  });

  it("round-trips encoded chapter/unit select values cleanly", () => {
    expect(parseChapterUnitValue(encodeChapterUnitValue(1, 2))).toEqual({ k: 1, u: 2 });
    expect(parseChapterUnitValue(encodeChapterUnitValue(3, undefined))).toEqual({ k: 3 });
  });
});
