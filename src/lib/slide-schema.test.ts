import { describe, expect, it } from "vitest";
import {
  createSampleDeck,
  getDefaultStageBackground,
  getDefaultStageIcon,
  mergeIntroSlides,
  migrateDeckToV2,
  parseDeclarationDisplay,
  SLIDE_STAGES_16,
  validateDeckStages,
  validateSlideDeck,
} from "./slide-schema";

describe("slide-schema v2 (16 pedagogical stages) & v1 compatibility", () => {
  it("creates a valid v2 pedagogical deck covering all 16 stages with combined intro slide", () => {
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
    expect(deck.slides).toHaveLength(15);
    expect(deck.slides[0]?.stage).toBe("greeting");
    expect(deck.slides[1]?.stage).toBe("intro");
    expect(deck.slides[1]?.teacherName).toBe("রহিমা খাতুন");
    expect(deck.slides[1]?.className).toBe("প্রথম");
    expect(deck.slides[1]?.teacherBio).toBeTruthy();
    expect(deck.slides[1]?.lessonSummary).toBeTruthy();
    expect(deck.slides[14]?.slideNumber).toBe(15);
    expect(deck.slides[14]?.stage).toBe("thank_you");

    const res = validateSlideDeck(JSON.stringify(deck));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.deck.slides).toHaveLength(15);
      expect(res.deck.slides[7]?.traceTarget).toBe("ক");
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
    expect(migrated.slides.length).toBeGreaterThanOrEqual(SLIDE_STAGES_16.length - 1);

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

  it("assigns repository stage icons and uniform slide_background across all slides", () => {
    const deck = createSampleDeck({ subjectName: "আমার বাংলা বই" });
    expect(deck.slides[0]?.stageIcon).toBe(getDefaultStageIcon("greeting"));
    expect(deck.slides[0]?.background?.src).toBe("/allicon/slide_background.png");
    expect(deck.slides[0]?.background?.overlayOpacity).toBe(0);
    expect(deck.slides[1]?.background?.src).toBe("/allicon/slide_background.png");
    expect(deck.slides[14]?.background?.src).toBe("/allicon/slide_background.png");

    expect(getDefaultStageBackground("teacher_intro", "প্রাথমিক গণিত").src).toBe(
      "/allicon/slide_background.png",
    );
    expect(getDefaultStageBackground("outcomes", "প্রাথমিক গণিত").src).toBe(
      "/allicon/slide_background.png",
    );
    expect(getDefaultStageBackground("thank_you", "আমার বাংলা বই").src).toBe(
      "/allicon/slide_background.png",
    );

    const legacyDeck = {
      ...deck,
      slides: deck.slides.map((s) => ({
        ...s,
        background: {
          mode: "auto",
          src: "/allicon/background_math.png",
          fit: "cover",
          overlayOpacity: 0.86,
        },
      })),
    };

    const revalidated = validateSlideDeck(JSON.stringify(legacyDeck));
    expect(revalidated.ok).toBe(true);
    if (revalidated.ok) {
      expect(revalidated.deck.slides[2]?.stageIcon).toBe(
        "/allicon/slidetitle_icons/icon-learning_outcome.webp",
      );
      expect(revalidated.deck.slides[14]?.background?.src).toBe("/allicon/slide_background.png");
      expect(revalidated.deck.slides[14]?.background?.overlayOpacity).toBe(0);
    }
  });

  it("merges separate teacher_intro and lesson_intro slides into one combined intro slide", () => {
    const base = createSampleDeck();
    const separateDeck = {
      ...base,
      slides: [
        base.slides[0]!,
        {
          slideNumber: 2,
          stepNumber: 2,
          stage: "teacher_intro" as const,
          stageLabel: "শিক্ষক পরিচিতি",
          title: "শিক্ষক পরিচিতি",
          teacherName: "আব্দুল করিম",
          teacherTitle: "প্রধান শিক্ষক",
          schoolName: "শাপলা প্রাথমিক বিদ্যালয়",
          body: "দশ বছরের অভিজ্ঞতাসম্পন্ন শিক্ষক।",
        },
        {
          slideNumber: 3,
          stepNumber: 3,
          stage: "lesson_intro" as const,
          stageLabel: "পাঠ পরিচিতি",
          title: "পাঠ পরিচিতি",
          className: "দ্বিতীয়",
          subjectName: "প্রাথমিক গণিত",
          chapterName: "যোগ ও বিয়োগ",
          periodLabel: "পিরিয়ড ২",
          textbookPage: "১৫ পৃষ্ঠা",
          body: "দুই অঙ্কের যোগ শিখব।",
        },
        ...base.slides.slice(2),
      ],
    };

    const merged = mergeIntroSlides(separateDeck);
    expect(merged.slides.some((s) => s.stage === "teacher_intro")).toBe(false);
    expect(merged.slides.some((s) => s.stage === "lesson_intro")).toBe(false);
    const intro = merged.slides[1];
    expect(intro?.stage).toBe("intro");
    expect(intro?.teacherName).toBe("আব্দুল করিম");
    expect(intro?.teacherBio).toBe("দশ বছরের অভিজ্ঞতাসম্পন্ন শিক্ষক।");
    expect(intro?.subjectName).toBe("প্রাথমিক গণিত");
    expect(intro?.textbookPage).toBe("১৫ পৃষ্ঠা");
    expect(intro?.lessonSummary).toBe("দুই অঙ্কের যোগ শিখব।");
    expect(validateDeckStages(merged).missingStages).toHaveLength(0);
  });

  it("applies default colored textBoxStyle and adapts declaration text for non-letter topics", () => {
    const defaultDeck = createSampleDeck();
    const defaultDeclaration = defaultDeck.slides.find((s) => s.stage === "declaration");
    expect(defaultDeclaration?.focusSymbol).toBeUndefined();
    expect(defaultDeclaration?.title).toBe("আজকের পাঠ ঘোষণা");
    expect(defaultDeclaration?.body).toBe("ছোটো - বড় তুলনা।");
    expect(defaultDeclaration?.subtitle).toBe("চলো সবাই মিলে আনন্দের সাথে আজকের পাঠটি শিখি!");

    const mathDeck = createSampleDeck({
      className: "প্রথম",
      subjectName: "প্রাথমিক গণিত",
      chapterName: "তুলনা করি",
      periodLabel: "পিরিয়ড ১",
      periodTitle: "আজকের পাঠ: কম-বেশি তুলনা",
    });

    const declaration = mathDeck.slides.find((s) => s.stage === "declaration");
    expect(declaration?.focusSymbol).toBeUndefined();
    expect(declaration?.body).toBe("কম-বেশি তুলনা।");
    expect(declaration?.body).not.toContain("আজকের পাঠ:");
    expect(declaration?.body).not.toContain("‘ক’ বর্ণ");
    expect(declaration?.textBoxStyle?.backgroundColor).toBe("#fef3c7");
    expect(declaration?.textBoxStyle?.fontSize).toBe(34);

    const parsed = parseDeclarationDisplay(
      {
        body: "আজকের পাঠ: পাঠ শিরোনামঃ- ছোটো - বড় তুলনা। চলো সবাই মিলে ‘ক’ বর্ণটি চিনি, বলি ও লিখি!",
      },
      mathDeck,
    );
    expect(parsed.labelBox).toBe("পাঠ শিরোনামঃ-");
    expect(parsed.lessonTitle).toBe("ছোটো - বড় তুলনা।");
    expect(parsed.encouragement).toBe("চলো সবাই মিলে ‘ক’ বর্ণটি চিনি, বলি ও লিখি!");

    const customDeck = {
      ...mathDeck,
      slides: mathDeck.slides.map((s) =>
        s.stage === "declaration"
          ? {
              ...s,
              textBoxStyle: {
                backgroundColor: "#0f766e",
                textColor: "#ffffff",
                borderColor: "javascript:alert(1)",
                fontSize: 99,
                widthPercent: 20,
                paddingPx: 40,
                textAlign: "left" as const,
                fontWeight: "bold" as const,
              },
            }
          : s,
      ),
    };

    const res = validateSlideDeck(JSON.stringify(customDeck));
    expect(res.ok).toBe(true);
    if (res.ok) {
      const dec = res.deck.slides.find((s) => s.stage === "declaration");
      expect(dec?.textBoxStyle?.backgroundColor).toBe("#0f766e");
      expect(dec?.textBoxStyle?.borderColor).toBeUndefined();
      expect(dec?.textBoxStyle?.fontSize).toBe(72);
      expect(dec?.textBoxStyle?.widthPercent).toBe(40);
      expect(dec?.textBoxStyle?.paddingPx).toBe(40);
    }
  });
});
