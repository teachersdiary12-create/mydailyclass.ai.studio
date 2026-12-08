import { describe, expect, it } from "vitest";
import {
  buildRemainingSlidesAiPrompt,
  cleanLessonTitle,
  computeSlideDisplayLabels,
  createSampleDeck,
  DEFAULT_SLIDE2_SUBTITLE,
  DEFAULT_TEACHER_BIO,
  DEFAULT_TEACHER_PHOTO,
  EXAMPLE_ANIMATED_SLIDE_ELEMENTS,
  formatTextbookPageLabel,
  getDefaultStageBackground,
  getDefaultStageIcon,
  insertPracticeSubSlide,
  isPartialSlidesInput,
  mergeIntroSlides,
  mergeRemainingSlidesJson,
  migrateDeckToV2,
  normalizeTeacherBio,
  parseDeclarationDisplay,
  SLIDE_STAGES_16,
  syncDeckWithPeriodMetadata,
  validateDeckStages,
  validateSlideDeck,
} from "./slide-schema";

describe("slide-schema v2 (15 pedagogical stages) & v1 compatibility", () => {
  it("creates a valid v2 pedagogical deck covering all 15 mandatory stages", () => {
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
    expect(deck.slides[1]?.stage).toBe("teacher_intro");
    expect(deck.slides[1]?.title).toBe("শিক্ষক ও পাঠ পরিচিতি");
    expect(deck.slides[1]?.subtitle).toBe("ক বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা");
    expect(deck.slides[1]?.teacherPhotoUrl).toBe("/allicon/my-picture.png");
    expect(deck.slides[1]?.teacherPhotoUrl).toBe(DEFAULT_TEACHER_PHOTO);
    expect(deck.slides[1]?.teacherName).toBe("রহিমা খাতুন");
    expect(deck.slides[1]?.className).toBe("প্রথম");
    expect(deck.slides[1]?.teacherBio).toBeTruthy();
    expect(deck.slides[2]?.stage).toBe("outcomes");
    expect(deck.slides[14]?.slideNumber).toBe(15);
    expect(deck.slides[14]?.stage).toBe("thank_you");

    const defaultDeck = createSampleDeck();
    expect(defaultDeck.slides[1]?.subtitle).toBe(DEFAULT_SLIDE2_SUBTITLE);
    expect(defaultDeck.slides[1]?.teacherBio).toBe(
      "মোঃ মোস্তফা কামাল (সহকারী শিক্ষক, শিকড়ী সরকারি প্রাথমিক বিদ্যালয়, সাতক্ষীরা | আইসিটি অ্যাম্বাসেডর, সাতক্ষীরা সদর)",
    );
    expect(defaultDeck.slides[1]?.teacherBio).toBe(DEFAULT_TEACHER_BIO);
    expect(defaultDeck.slides[1]?.chapterName).toBe("পাঠ ১: আমার পরিচয়");

    const legacyEnglishDeck = createSampleDeck({ teacherName: "Md.Mostafa Kamal" });
    expect(legacyEnglishDeck.slides[1]?.teacherBio).toBe(DEFAULT_TEACHER_BIO);
    expect(
      normalizeTeacherBio(
        "Md.Mostafa Kamal (সহকারী শিক্ষক, শিকড়ী সরকারি প্রাথমিক বিদ্যালয়, সাতক্ষীরা সদর, সাতক্ষীরা।)",
      ),
    ).toBe(DEFAULT_TEACHER_BIO);

    const res = validateSlideDeck(JSON.stringify(deck));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.deck.slides).toHaveLength(15);
      expect(res.deck.slides[7]?.stage).toBe("practice");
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

  it("folds legacy Slide 3 lesson_intro metadata onto Slide 2 and accepts direct video URLs", () => {
    const base = createSampleDeck();
    const legacy16 = {
      ...base,
      slides: [
        base.slides[0]!,
        {
          ...base.slides[1]!,
          className: undefined,
          subjectName: undefined,
          chapterName: undefined,
          periodLabel: undefined,
          textbookPage: undefined,
          lessonSummary: undefined,
        },
        {
          slideNumber: 3,
          stepNumber: 3,
          stage: "lesson_intro",
          stageLabel: "পাঠ পরিচিতি",
          title: "পাঠ পরিচিতি",
          className: "তৃতীয়",
          subjectName: "আমার বাংলা বই",
          chapterName: "পাঠ ৫: ভাষা শহিদদের কথা",
          periodLabel: "পিরিয়ড ২",
          textbookPage: "১৮ পৃষ্ঠা",
          body: "ভাষা আন্দোলনের গল্প বলব।",
        },
        ...base.slides.slice(2).map((s) =>
          s.stage === "warmup"
            ? {
                ...s,
                videoSearchHint: "ভাষা দিবস ছড়া শিশুতোষ ভিডিও",
                media: {
                  images: [],
                  video: {
                    provider: "direct",
                    videoId: "direct",
                    embedUrl: "https://cdn.example.com/warmup.mp4",
                    title: "পাঠের প্রস্তুতি ভিডিও",
                  },
                },
              }
            : s,
        ),
      ],
    };

    const res = validateSlideDeck(JSON.stringify(legacy16));
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.deck.slides).toHaveLength(15);
    expect(res.deck.slides.some((s) => s.stage === "lesson_intro")).toBe(false);
    expect(res.deck.slides[1]?.stage).toBe("teacher_intro");
    expect(res.deck.slides[1]?.className).toBe("তৃতীয়");
    expect(res.deck.slides[1]?.chapterName).toBe("পাঠ ৫: ভাষা শহিদদের কথা");
    expect(res.deck.slides[1]?.textbookPage).toBe("১৮ পৃষ্ঠা");
    expect(res.deck.slides[1]?.lessonSummary).toBe("ভাষা আন্দোলনের গল্প বলব।");
    expect(res.deck.slides[14]?.slideNumber).toBe(15);

    const warmup = res.deck.slides.find((s) => s.stage === "warmup");
    expect(warmup?.videoSearchHint).toBe("ভাষা দিবস ছড়া শিশুতোষ ভিডিও");
    expect(warmup?.media?.video?.provider).toBe("direct");
    expect(warmup?.media?.video?.embedUrl).toBe("https://cdn.example.com/warmup.mp4");

    const unsafeVideo = validateSlideDeck(
      JSON.stringify({
        ...base,
        slides: [
          {
            ...base.slides[3]!,
            media: {
              images: [],
              video: {
                provider: "direct",
                videoId: "direct",
                embedUrl: "javascript:alert(1)",
              },
            },
          },
        ],
      }),
    );
    expect(unsafeVideo.ok).toBe(true);
    if (unsafeVideo.ok) {
      expect(unsafeVideo.deck.slides[0]?.media?.video).toBeNull();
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

  it("expands Slide 8 dynamically into 8.1, 8.2 sub-slides and validates animations/triggers", () => {
    const base = createSampleDeck();
    expect(computeSlideDisplayLabels(base.slides)).toHaveLength(15);
    expect(computeSlideDisplayLabels(base.slides)[7]).toBe("৮");

    const { deck: expanded, insertedIndex } = insertPracticeSubSlide(base, {
      elements: EXAMPLE_ANIMATED_SLIDE_ELEMENTS,
      audioUrl: "/audio/practice_8_2.mp3",
      autoPlayAudio: true,
    });
    expect(insertedIndex).toBe(8);
    expect(expanded.slides).toHaveLength(16);

    const labels = computeSlideDisplayLabels(expanded.slides);
    expect(labels[7]).toBe("৮.১");
    expect(labels[8]).toBe("৮.২");
    expect(labels[9]).toBe("৯");
    expect(labels[15]).toBe("১৫");

    const res = validateSlideDeck(JSON.stringify(expanded));
    expect(res.ok).toBe(true);
    if (res.ok) {
      const practice2 = res.deck.slides[8];
      expect(practice2?.audioUrl).toBe("/audio/practice_8_2.mp3");
      expect(practice2?.autoPlayAudio).toBe(true);
      expect(practice2?.elements).toHaveLength(3);
      expect(practice2?.elements?.[1]?.trigger?.targetElementIds).toEqual(["el_answer_card"]);
      expect(practice2?.elements?.[2]?.initiallyHidden).toBe(true);
    }

    // Rejects unsafe URLs inside elements and slide audioUrl
    const unsafe = {
      ...base,
      slides: [
        {
          ...base.slides[0],
          audioUrl: "javascript:alert(1)",
          teacherPhotoUrl: "javascript:evil()",
          elements: [
            {
              id: "x1",
              type: "image",
              imageUrl: "javascript:bad()",
              x: 150,
              y: -5,
              w: 200,
              h: 2,
              animation: { type: "flyIn", direction: "left", order: 2 },
            },
          ],
        },
      ],
    };
    const safeRes = validateSlideDeck(JSON.stringify(unsafe));
    expect(safeRes.ok).toBe(true);
    if (safeRes.ok) {
      const sl = safeRes.deck.slides[0]!;
      expect(sl.audioUrl).toBeUndefined();
      expect(sl.teacherPhotoUrl).toBeUndefined();
      expect(sl.elements?.[0]?.imageUrl).toBeUndefined();
      expect(sl.elements?.[0]?.x).toBe(95);
      expect(sl.elements?.[0]?.y).toBe(0);
      expect(sl.elements?.[0]?.w).toBe(100);
      expect(sl.elements?.[0]?.h).toBe(5);
    }
  });

  it("syncs Slides 1-5 metadata on period switch, prepares remaining-slides AI prompt, and merges partial JSON cleanly", () => {
    expect(cleanLessonTitle("পাঠ শিরোনামঃ-ক বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা")).toBe(
      "ক বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা",
    );
    expect(formatTextbookPageLabel("TB-৬০-৭০")).toBe("৬০-৭০ পৃষ্ঠা");
    expect(formatTextbookPageLabel("TB-N/A")).toBe("");

    const initial = syncDeckWithPeriodMetadata(null, {
      className: "প্রথম",
      subjectName: "আমার বাংলা বই",
      chapterName: "পাঠ ১৯: বর্ণ শিখি: ক খ গ ঘ ঙ",
      periodLabel: "পিরিয়ড 40",
      periodTitle: "পাঠ শিরোনামঃ-ক বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা",
      tb: "TB-৬০-৭০",
      tg: "TG-৬০-৭৩",
    });

    expect(initial.slides).toHaveLength(15);
    expect(initial.slides[1]?.textbookPage).toBe("৬০-৭০ পৃষ্ঠা");
    expect(initial.slides[1]?.subtitle).toBe("ক বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা");
    expect(initial.slides[4]?.body).toBe("ক বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা।");

    // Switching to another period updates Slide 2 & Slide 5 while keeping Slides 6-14 intact
    const switched = syncDeckWithPeriodMetadata(initial, {
      className: "প্রথম",
      subjectName: "আমার বাংলা বই",
      chapterName: "পাঠ ১৯: বর্ণ শিখি: ক খ গ ঘ ঙ",
      periodLabel: "পিরিয়ড 41",
      periodTitle: "পাঠ শিরোনামঃ-খ বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা",
      tb: "TB-৬১",
    });
    expect(switched.periodLabel).toBe("পিরিয়ড 41");
    expect(switched.slides[1]?.periodLabel).toBe("পিরিয়ড 41");
    expect(switched.slides[1]?.textbookPage).toBe("৬১ পৃষ্ঠা");
    expect(switched.slides[4]?.body).toBe("খ বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা।");

    const promptText = buildRemainingSlidesAiPrompt({
      className: "প্রথম",
      subjectName: "আমার বাংলা বই",
      chapterName: "পাঠ ১৯",
      periodLabel: "পিরিয়ড 41",
      periodTitle: "পাঠ শিরোনামঃ-খ বর্ণ চেনা",
      tb: "TB-৬১",
      tg: "TG-৬২",
    });
    expect(promptText).toContain("পিরিয়ড 41");
    expect(promptText).toContain("৬১ পৃষ্ঠা");
    expect(promptText).toContain("TG-৬২");
    expect(promptText).toContain('"outcomes"');
    expect(promptText).toContain('"evaluation"');

    // Partial JSON (bare array without Slides 1-2 or root title) merges onto synced Slides 1-5
    const partialJson = JSON.stringify([
      {
        stage: "outcomes",
        title: "এই পাঠ শেষে শিক্ষার্থীরা যা শিখবে",
        outcomes: ["শোনা: ‘খ’ ধ্বনি চিনবে।", "বলা: ‘খ’ দিয়ে শব্দ বলবে।"],
      },
      {
        stage: "practice",
        title: "অনুশীলন ৮.১ — ছবি ও শব্দ",
        readingLines: ["খ — খই, খরগোশ।"],
      },
      {
        stage: "practice",
        title: "অনুশীলন ৮.২ — বর্ণ লেখা",
        traceTarget: "খ",
      },
      {
        stage: "evaluation",
        title: "মূল্যায়ন",
        evaluationPrompt: "নিচের কোন শব্দে ‘খ’ আছে?",
        evaluationOptions: [
          { label: "খরগোশ", correct: true },
          { label: "কলম", correct: false },
        ],
      },
    ]);

    expect(isPartialSlidesInput(partialJson)).toBe(true);
    expect(isPartialSlidesInput(JSON.stringify(switched))).toBe(false);

    const merged = mergeRemainingSlidesJson(partialJson, switched, {
      preserveSyncedDefaults: true,
    });
    expect(merged.ok).toBe(true);
    if (merged.ok) {
      expect(merged.deck.slides).toHaveLength(16); // includes 2 practice slides 8.1 & 8.2
      expect(merged.deck.slides[0]?.stage).toBe("greeting");
      expect(merged.deck.slides[1]?.periodLabel).toBe("পিরিয়ড 41");
      expect(merged.deck.slides[2]?.outcomes).toEqual([
        "শোনা: ‘খ’ ধ্বনি চিনবে।",
        "বলা: ‘খ’ দিয়ে শব্দ বলবে।",
      ]);
      expect(merged.deck.slides[4]?.body).toBe("খ বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা।");
      const labels = computeSlideDisplayLabels(merged.deck.slides);
      expect(labels[7]).toBe("৮.১");
      expect(labels[8]).toBe("৮.২");
      expect(merged.deck.slides[8]?.traceTarget).toBe("খ");
      expect(merged.deck.slides[15]?.stage).toBe("thank_you");
    }
  });
});
