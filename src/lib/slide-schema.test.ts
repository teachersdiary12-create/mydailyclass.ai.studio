import { describe, expect, it } from "vitest";
import {
  createSampleDeck,
  getDefaultStageBackground,
  getDefaultStageIcon,
  migrateDeckToV2,
  SLIDE_STAGES_16,
  validateDeckStages,
  validateSlideDeck,
} from "./slide-schema";

describe("slide-schema v2 (16 pedagogical stages) & v1 compatibility", () => {
  it("creates a valid v2 16-slide pedagogical deck covering all 16 stages", () => {
    const deck = createSampleDeck({
      className: "প্রথম",
      subjectName: "আমার বাংলা বই",
      chapterName: "পাঠ ১৯: বর্ণ শিখি: ক খ গ ঘ ঙ",
      periodLabel: "পিরিয়ড ৪০",
      periodTitle: "ক বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা",
      teacherName: "রহিমা খাতুন",
      tb: "২৬ পৃষ্ঠা",
    });

    expect(deck.version).toBe(2);
    expect(deck.presentationSettings?.aspectRatio).toBe("16:9");
    expect(deck.slides).toHaveLength(16);
    expect(deck.slides[0]?.stage).toBe("greeting");
    expect(deck.slides[1]?.teacherName).toBe("রহিমা খাতুন");
    expect(deck.slides[15]?.stage).toBe("thank_you");

    const res = validateSlideDeck(JSON.stringify(deck));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.deck.slides).toHaveLength(16);
      expect(res.deck.slides[8]?.traceTarget).toBe("ক");
      const cov = validateDeckStages(res.deck);
      expect(cov.missingStages).toHaveLength(0);
      expect(cov.missingMandatory).toHaveLength(0);
      expect(cov.isPublishReady).toBe(true);
    }
  });

  it("detects missing mandatory stages (practice_question, practice_task, practice)", () => {
    const deck = createSampleDeck();
    const trimmedDeck = {
      ...deck,
      slides: deck.slides.filter(
        (s) => s.stage !== "practice_question" && s.stage !== "practice_task",
      ),
    };
    const cov = validateDeckStages(trimmedDeck);
    expect(cov.isPublishReady).toBe(false);
    expect(cov.missingMandatory.map((m) => m.stage)).toEqual([
      "practice_question",
      "practice_task",
    ]);
  });

  it("validates legacy v1 15-slide decks and losslessly migrates them to v2 16-stage schema", () => {
    const legacyV1 = {
      version: 1,
      title: "পাঠ ১৯ — পিরিয়ড ১",
      className: "প্রথম",
      subjectName: "আমার বাংলা বই",
      chapterName: "পাঠ ১৯",
      periodLabel: "পিরিয়ড ১",
      slides: [
        {
          slideNumber: 1,
          stepNumber: 1,
          stage: "greeting",
          stageLabel: "শুভেচ্ছা ও স্বাগতম",
          title: "স্বাগতম",
          imageUrl: "/allicon/slidetitle_icons/01_welcome.webp",
        },
        {
          slideNumber: 2,
          stepNumber: 6,
          stage: "presentation_listen",
          stageLabel: "শোনা",
          title: "ছবি দেখি ও শুনি",
          visuals: [{ emoji: "🚰", label: "কল" }],
        },
        {
          slideNumber: 3,
          stepNumber: 7,
          stage: "letter_writing",
          stageLabel: "বর্ণ লেখা",
          title: "সঠিক প্রবাহে ক লেখা",
          traceTarget: "ক",
          strokeSteps: ["১. মাত্রা টানি"],
        },
        {
          slideNumber: 4,
          stepNumber: 8,
          stage: "textbook_open",
          stageLabel: "পাঠ্যবই",
          title: "পৃষ্ঠা ২৬",
          textbookPage: "২৬ পৃষ্ঠা",
        },
        {
          slideNumber: 5,
          stepNumber: 10,
          stage: "homework",
          stageLabel: "বাড়ির কাজ",
          title: "বাড়ির কাজ",
          homework: "ক ৫ বার লিখবে",
        },
      ],
    };

    const res = validateSlideDeck(JSON.stringify(legacyV1));
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.deck.version).toBe(1);
    expect(res.deck.slides[1]?.stage).toBe("presentation_listen");

    const migrated = migrateDeckToV2(res.deck);
    expect(migrated.version).toBe(2);
    expect(migrated.slides.length).toBeGreaterThanOrEqual(SLIDE_STAGES_16.length);

    const cov = validateDeckStages(migrated);
    expect(cov.missingStages).toHaveLength(0);
    expect(cov.isPublishReady).toBe(true);

    // Ensure preserved legacy fields & migrated imageUrl -> media.images
    const greetingSlide = migrated.slides.find((s) => s.stage === "greeting");
    expect(greetingSlide?.media?.images?.[0]?.src).toBe(
      "/allicon/slidetitle_icons/01_welcome.webp",
    );
    const writingSlide = migrated.slides.find((s) => s.legacyStage === "letter_writing");
    expect(writingSlide?.traceTarget).toBe("ক");
    expect(writingSlide?.strokeSteps).toEqual(["১. মাত্রা টানি"]);
  });

  it("strips markdown json fences and validates", () => {
    const deck = createSampleDeck();
    const fenced = "```json\n" + JSON.stringify(deck) + "\n```";
    const res = validateSlideDeck(fenced);
    expect(res.ok).toBe(true);
  });

  it("returns Bengali errors for invalid JSON or missing slides", () => {
    const badJson = validateSlideDeck("{ bad json");
    expect(badJson.ok).toBe(false);
    const emptySlides = validateSlideDeck(JSON.stringify({ title: "টেস্ট", slides: [] }));
    expect(emptySlides.ok).toBe(false);
  });
  it("assigns repository stage icons and rule-based slide backgrounds by stage and subject", () => {
    const deck = createSampleDeck({ subjectName: "আমার বাংলা বই" });
    expect(deck.slides[0]?.stageIcon).toBe(getDefaultStageIcon("greeting"));
    expect(deck.slides[0]?.background?.src).toBe("/allicon/welcome-math.jpg");
    expect(deck.slides[1]?.background?.src).toBe(
      "/allicon/Bengali Teacher Profile and Lesson Banner.png",
    );
    expect(deck.slides[15]?.background?.src).toBe("/allicon/thanks_math.png");

    expect(getDefaultStageBackground("teacher_intro", "প্রাথমিক গণিত").src).toBe(
      "/allicon/profile and Lesson Introduction.png",
    );
    expect(getDefaultStageBackground("outcomes", "প্রাথমিক গণিত").src).toBe(
      "/allicon/background_math.png",
    );

    const revalidated = validateSlideDeck(JSON.stringify(deck));
    expect(revalidated.ok).toBe(true);
    if (revalidated.ok) {
      expect(revalidated.deck.slides[3]?.stageIcon).toBe(
        "/allicon/slidetitle_icons/icon-learning_outcome.webp",
      );
      expect(revalidated.deck.slides[15]?.background?.src).toBe("/allicon/thanks_math.png");
    }
  });
});
