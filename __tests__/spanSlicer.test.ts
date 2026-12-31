import { describe, expect, it } from "vitest";
import { buildTextSegments } from "@/lib/spanSlicer";

describe("Unicode-safe span slicer", () => {
  it("slices emoji and Hinglish text by Python code-point indices without corrupting surrogates", () => {
    const text = "Bhai ek 🚀 sleek website chahiye";
    const start = Array.from(text.slice(0, text.indexOf("sleek"))).length;
    const end = start + "sleek".length;
    const segments = buildTextSegments(text, [
      { start, end, kind: "unclear", item_id: "u_1" },
    ]);
    const marked = segments.find((s) => s.highlight !== null);
    expect(marked?.text).toBe("sleek");
    expect(segments.map((s) => s.text).join("")).toBe(text);
  });

  it("resolves overlapping spans preferring contradiction > unclear > confirmed", () => {
    const text = "modern website quickly";
    const segments = buildTextSegments(text, [
      { start: 0, end: 14, kind: "confirmed", item_id: "c_1" },
      { start: 0, end: 6, kind: "unclear", item_id: "u_1" },
      { start: 15, end: 22, kind: "contradiction", item_id: "ct_1" },
    ]);
    expect(segments.find((s) => s.text === "modern")?.highlight?.kind).toBe("unclear");
    expect(segments.find((s) => s.text === "quickly")?.highlight?.kind).toBe("contradiction");
    expect(segments.map((s) => s.text).join("")).toBe(text);
  });
});
