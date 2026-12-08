import { describe, it, expect } from "vitest";
import { validateTool, toolItemId } from "./tool-schema";
describe("validateTool", () => {
  it("accepts a valid mcq tool", () => {
    const r = validateTool(
      JSON.stringify({
        title: "T",
        items: [
          {
            kind: "mcq",
            title: "x",
            data: { qs: [{ q: "?", options: [["৯৯৯", "☎️"], ["১"]], answer: "৯৯৯" }] },
          },
        ],
      }),
    );
    expect(r.ok).toBe(true);
  });
  it("rejects answer not in options", () => {
    const r = validateTool({
      title: "T",
      items: [{ kind: "mcq", title: "x", data: { qs: [{ q: "?", options: ["a"], answer: "b" }] } }],
    });
    expect(r.ok).toBe(false);
  });
  it("rejects broken JSON", () => expect(validateTool("{bad").ok).toBe(false));
  it("item ids are unique per tool", () => expect(toolItemId(3, 2)).toBe(1000302));
});
