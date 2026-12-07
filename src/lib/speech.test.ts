import { describe, expect, it } from "vitest";
import { stripSpeechSerialPrefix } from "./speech";

describe("stripSpeechSerialPrefix", () => {
  it("strips Bengali and English numbered question prefixes", () => {
    expect(stripSpeechSerialPrefix("১. বাংলাদেশের রাজধানীর নাম কী?")).toBe(
      "বাংলাদেশের রাজধানীর নাম কী?",
    );
    expect(stripSpeechSerialPrefix("২) পাখি আকাশে উড়ে।")).toBe("পাখি আকাশে উড়ে।");
    expect(stripSpeechSerialPrefix("(৩) সঠিক উত্তর বেছে নাও।")).toBe("সঠিক উত্তর বেছে নাও।");
    expect(stripSpeechSerialPrefix("৪। নিজের নাম বলো")).toBe("নিজের নাম বলো");
    expect(stripSpeechSerialPrefix("1. What is your name?")).toBe("What is your name?");
    expect(stripSpeechSerialPrefix("2) Count the apples.")).toBe("Count the apples.");
    expect(stripSpeechSerialPrefix("(10) Choose the right option")).toBe("Choose the right option");
  });

  it("strips explicit Question/প্রশ্ন/Q labels with serial numbers", () => {
    expect(stripSpeechSerialPrefix("প্রশ্ন ১: কয়টি আপেল আছে?")).toBe("কয়টি আপেল আছে?");
    expect(stripSpeechSerialPrefix("Question 3: Add 4 and 5.")).toBe("Add 4 and 5.");
    expect(stripSpeechSerialPrefix("Q2. How are you?")).toBe("How are you?");
    expect(stripSpeechSerialPrefix("প্রশ্ন ০১: ১. তোমার প্রিয় রঙ কী?")).toBe("তোমার প্রিয় রঙ কী?");
  });

  it("preserves meaningful numbers inside sentences and numeric ranges", () => {
    expect(stripSpeechSerialPrefix("১০. ২টি আম ও ৩টি কলা মিলে কয়টি?")).toBe(
      "২টি আম ও ৩টি কলা মিলে কয়টি?",
    );
    expect(stripSpeechSerialPrefix("২টি পাখি গাছে বসে আছে।")).toBe("২টি পাখি গাছে বসে আছে।");
    expect(stripSpeechSerialPrefix("10 apples are in the basket.")).toBe(
      "10 apples are in the basket.",
    );
    expect(stripSpeechSerialPrefix("১-১০ পর্যন্ত সংখ্যা গণনা করো")).toBe("১-১০ পর্যন্ত সংখ্যা গণনা করো");
  });
});
