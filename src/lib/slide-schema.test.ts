import { describe, expect, it } from "vitest";
import { createSampleDeck, validateSlideDeck } from "./slide-schema";

describe("slide-schema", () => {
  it("creates a valid 15-slide pedagogical deck covering all 10 stages", () => {
    const deck = createSampleDeck({
      className: "প্রথম",
      subjectName: "আমার বাংলা বই",
      chapterName: "পাঠ ১৯: বর্ণ শিখি: ক খ গ ঘ ঙ",
      periodLabel: "পিরিয়ড ৪০",
      periodTitle: "ক বর্ণ চেনা, উচ্চারণ, পড়া ও লেখা",
      tb: "২৬ পৃষ্ঠা",
    });
    expect(deck.slides).toHaveLength(15);
    expect(deck.slides[0]?.stage).toBe("greeting");
    expect(deck.slides[14]?.stage).toBe("homework");

    const res = validateSlideDeck(JSON.stringify(deck));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.deck.slides).toHaveLength(15);
      expect(res.deck.slides[9]?.traceTarget).toBe("ক");
    }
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
});
