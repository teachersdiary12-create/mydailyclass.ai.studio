import { describe, expect, it } from "vitest";
import {
  scoreSort,
  scoreMatch,
  scoreFill,
  scoreSentences,
  scoreExplore,
  scoreChoices,
} from "./scoring";

describe("scoring", () => {
  it("item 1: 0.5 per correct classification", () => {
    expect(scoreSort({ a: "n", b: "s", c: "n" }, { a: "n", b: "s", c: "s" })).toBe(1);
  });
  it("item 2/8: 1 per correct match", () => {
    expect(scoreMatch({ x: "1", y: "3" }, { x: "1", y: "2" })).toBe(1);
  });
  it("item 5/7: 1 per correct answer", () => {
    expect(scoreChoices(["a", "b", undefined], ["a", "c", "d"])).toBe(1);
  });
  it("item 6: blank 4 accepts পানি or বায়ু", () => {
    const acc = [["পানি", "বায়ু"]];
    expect(scoreFill(["বায়ু"], acc)).toBe(1);
    expect(scoreFill(["পানি"], acc)).toBe(1);
    expect(scoreFill(["মাটি"], acc)).toBe(0);
  });
  it("item 9: 0.625 per correct sentence, 4 correct = 2.5", () => {
    expect(scoreSentences(["1", "2", "3", "4"], ["1", "2", "3", "4"])).toBe(2.5);
    expect(scoreSentences(["1", "2", "5", "6"], ["1", "2", "3", "4"])).toBe(1.25);
  });
  it("item 3: max 5 marks", () => {
    expect(scoreExplore(["a", "b", "c", "d", "e", "f", "g"])).toBe(5);
  });
});

import { scoreBins, scoreFlow, scorePicks } from "./scoring";
describe("class 2 chapter 22 scoring", () => {
  it("activities 1-2: all 6 cards right = 5, 3 right = 2.5", () => {
    const ans = { a: "s", b: "s", c: "s", d: "o", e: "o", f: "o" };
    expect(scoreBins(ans, ans)).toBe(5);
    expect(scoreBins({ a: "s", b: "s", c: "s", d: "s", e: "s", f: "s" }, ans)).toBe(2.5);
  });
  it("flowchart: 4 correct steps in order = 5, fewer is partial", () => {
    expect(scoreFlow(["e1", "e2", "e3", "e4"], ["e1", "e2", "e3", "e4"], 4)).toBe(5);
    expect(scoreFlow(["e1", "x", "e3"], ["e1", "e2", "e3", "e4"], 4)).toBe(2.5);
  });
  it("short answer: 2.5 per question, 1.25 per correct sentence", () => {
    expect(scorePicks([{ ok: true }, { ok: true }], 2, 1.25)).toBe(2.5);
    expect(scorePicks([{ ok: true }, { ok: false }], 2, 1.25)).toBe(1.25);
  });
});
