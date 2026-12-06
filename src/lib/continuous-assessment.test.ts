import { describe, expect, it } from "vitest";
import {
  buildCaSlideSequence,
  buildDefaultCaConfig,
  CA_ICON_PATHS,
  caItemId,
  clampCaMark,
  computeCaSummary,
  formatCaMarkBn,
  resolveCaRubricScheme,
  scoreCaFill,
  scoreCaMatching,
  scoreCaMcq,
  scoreCaTrueFalse,
  validateCaLessonConfigDetailed,
} from "./continuous-assessment";

describe("continuous-assessment rubric structures & marks engine", () => {
  it("resolves exact 50-mark Structure A for Class 1 and Class 2 all subjects", () => {
    for (const cls of ["প্রথম", "দ্বিতীয়", "দ্বিতীয়"]) {
      for (const subj of ["আমার বাংলা বই", "প্রাথমিক গণিত", "English for Today"]) {
        const rubric = resolveCaRubricScheme(cls, subj);
        expect(rubric.id).toBe("class_1_2_all_50");
        expect(rubric.totalMarks).toBe(50);
        expect(rubric.components.map((c) => c.maxMarks)).toEqual([20, 5, 5, 20]);
        expect(rubric.items.map((i) => i.maxMarks)).toEqual([10, 10, 5, 5, 5, 5, 5, 5]);
      }
    }
  });

  it("resolves exact 30-mark Structure B for Class 3-5 general subjects with 2.5 fractional class test items", () => {
    for (const cls of ["তৃতীয়", "চতুর্থ", "পঞ্চম"]) {
      for (const subj of [
        "আমার বাংলা বই",
        "প্রাথমিক গণিত",
        "English for Today",
        "প্রাথমিক বিজ্ঞান",
        "বাংলাদেশ ও বিশ্বপরিচয়",
      ]) {
        const rubric = resolveCaRubricScheme(cls, subj);
        expect(rubric.id).toBe("class_3_5_general_30");
        expect(rubric.totalMarks).toBe(30);
        expect(rubric.components.map((c) => c.maxMarks)).toEqual([10, 5, 5, 10]);
        expect(rubric.items.map((i) => i.maxMarks)).toEqual([5, 5, 5, 5, 2.5, 2.5, 2.5, 2.5]);
      }
    }
  });

  it("resolves exact 50-mark Structure C for Class 3-5 special subjects", () => {
    for (const subj of [
      "শারীরিক ও মানসিক স্বাস্থ্য শিক্ষা",
      "শিল্পকলা (চারু ও কারুকলা)",
      "শিল্পকলা (সংগীত)",
      "শিল্পকলা (নৃত্যকলা)",
      "শিল্পকলা (নাট্যকলা)",
    ]) {
      const rubric = resolveCaRubricScheme("পঞ্চম", subj);
      expect(rubric.id).toBe("class_3_5_special_50");
      expect(rubric.totalMarks).toBe(50);
      expect(rubric.components.map((c) => c.maxMarks)).toEqual([20, 5, 5, 20]);
      expect(rubric.items.map((i) => i.maxMarks)).toEqual([10, 10, 5, 5, 5, 5, 5, 5]);
    }
  });

  it("exposes all 12 exact continuous assessment icon paths without substitution", () => {
    expect(Object.keys(CA_ICON_PATHS)).toHaveLength(12);
    expect(CA_ICON_PATHS.textbook_guide_work.path).toBe(
      "/allicon/continuous_assessment_icons/01_textbook_guide_work.png",
    );
    expect(CA_ICON_PATHS.matching.path).toBe(
      "/allicon/continuous_assessment_icons/12_matching.png",
    );
  });

  it("validates marks bounds and calculates fractional 2.5 and total 30/50 sums accurately", () => {
    expect(clampCaMark(2.5, 2.5)).toEqual({ ok: true, value: 2.5 });
    expect(clampCaMark(3, 2.5).ok).toBe(false);
    expect(clampCaMark(-1, 5).ok).toBe(false);
    expect(formatCaMarkBn(2.5)).toBe("২.৫");

    const rubric30 = resolveCaRubricScheme("চতুর্থ", "প্রাথমিক গণিত");
    const cfg = buildDefaultCaConfig({
      className: "চতুর্থ",
      subjectName: "প্রাথমিক গণিত",
      chapterName: "অধ্যায়: ০১ - সংখ্য়া ও স্থানীয় মান",
      period: { label: "পিরিয়ড ১", title: "স্থানীয় মান নির্ণয়", tb: "TB-৪", tg: "TG-৬" },
    });

    expect(cfg.task_1.pageNumber).toBe("TB-৪");
    expect(scoreCaMcq([0, 0, 0, 0, 0], cfg.mcq, 2.5)).toBe(2.5);
    expect(scoreCaMcq([0, 1, 0, 1, 0], cfg.mcq, 2.5)).toBe(1.5);
    expect(
      scoreCaFill(
        cfg.fill.items.map((x) => x.answer),
        cfg.fill.items,
        2.5,
      ),
    ).toBe(2.5);
    expect(
      scoreCaTrueFalse(
        cfg.true_false.map((x) => x.answer),
        cfg.true_false,
        2.5,
      ),
    ).toBe(2.5);
    expect(
      scoreCaMatching(Object.fromEntries(cfg.matching.map((m) => [m.id, m.id])), cfg.matching, 2.5),
    ).toBe(2.5);

    const summary = computeCaSummary(rubric30, {
      task_1: {
        itemKey: "task_1",
        score: 4.5,
        autoScore: null,
        maxMarks: 5,
        pending: false,
        completionStatus: "completed",
        studentAnswer: "done",
        assessedAt: "2026-12-05T00:00:00Z",
        academicYear: "2026",
      },
      mcq: {
        itemKey: "mcq",
        score: 2.5,
        autoScore: 2.5,
        maxMarks: 2.5,
        pending: false,
        completionStatus: "completed",
        studentAnswer: [0, 0, 0, 0, 0],
        assessedAt: "2026-12-05T00:00:00Z",
        academicYear: "2026",
      },
    });

    expect(summary.totalObtained).toBe(7);
    expect(summary.totalMax).toBe(30);
    expect(summary.completedCount).toBe(2);
    expect(summary.incompleteCount).toBe(6);
    expect(summary.isFullyAssessed).toBe(false);
    expect(summary.byComponent.textbook_work.status).toBe("partial");
    expect(summary.byComponent.classwork.status).toBe("not_started");
  });

  it("generates 16 slides (5 MCQ slides + 5 TF slides + 6 activity slides) and unique int4 item IDs", () => {
    const rubric = resolveCaRubricScheme("পঞ্চম", "শিল্পকলা (সংগীত)");
    const cfg = buildDefaultCaConfig({
      className: "পঞ্চম",
      subjectName: "শিল্পকলা (সংগীত)",
      chapterName: "প্রথম অধ্যায়: দেশাত্মবোধক গান",
    });
    const seq = buildCaSlideSequence(rubric, cfg);
    expect(seq).toHaveLength(16);
    expect(seq.filter((s) => s.kind === "mcq_question")).toHaveLength(5);
    expect(seq.filter((s) => s.kind === "true_false_question")).toHaveLength(5);

    const id1 = caItemId(4, 13, 4, 2, 8);
    const id2 = caItemId(0, 0, 0, 0, 1);
    expect(id1).toBeGreaterThan(100_000_000);
    expect(id1).toBeLessThan(2_147_483_647);
    expect(id1).not.toBe(id2);
  });

  it("migrates legacy built-in chapter assessments (0/3/0 and 1/3/20) into CaLessonConfig structure", () => {
    const c1 = buildDefaultCaConfig({
      className: "প্রথম",
      subjectName: "সামাজিক বিজ্ঞান ও প্রাথমিক বিজ্ঞান",
      chapterName: "প্রথম অধ্যায়: আমাদের পরিবেশ",
      chapterKey: "0/3/0",
    });
    expect(c1.task_1.workTitle).toContain("আমার চারপাশের উপাদান চিনি");
    expect(c1.mcq).toHaveLength(5);
    expect(c1.mcq[0]!.options).toHaveLength(2);
    expect(c1.fill.items).toHaveLength(5);
    expect(c1.true_false).toHaveLength(5);
    expect(c1.matching).toHaveLength(5);

    const c2 = buildDefaultCaConfig({
      className: "দ্বিতীয়",
      subjectName: "সামাজিক বিজ্ঞান ও প্রাথমিক বিজ্ঞান",
      chapterName: "একবিংশ অধ্যায়: জরুরি পরিস্থিতিতে করণীয়",
      chapterKey: "1/3/20",
    });
    expect(c2.task_1.workTitle).toContain("অগ্নিকাণ্ডে করণীয়");
    expect(c2.mcq[1]!.question).toContain("জরুরি সেবার");
    expect(c2.fill.wordBank).toContain("অগ্নিকাণ্ড");
    expect(c2.true_false).toHaveLength(5);
    expect(c2.matching).toHaveLength(5);
  });

  it("validates pasted CaLessonConfig JSON strings including markdown fences and catches errors", () => {
    const sample = buildDefaultCaConfig({
      className: "প্রথম",
      subjectName: "আমার বাংলা বই",
      chapterName: "পাঠ ১: আমার পরিচয়",
    });
    const fenced = "```json\n" + JSON.stringify(sample, null, 2) + "\n```";
    const okRes = validateCaLessonConfigDetailed(fenced);
    expect(okRes.ok).toBe(true);

    const badRes = validateCaLessonConfigDetailed('{"version": 1, "mcq": []}');
    expect(badRes.ok).toBe(false);
    if (!badRes.ok) {
      expect(badRes.errors.length).toBeGreaterThan(3);
    }
  });
});
