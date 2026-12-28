import { describe, expect, it } from "vitest";
import { phraseUnits } from "./phrases";

describe("Chinese line breaks", () => {
  it("keep a suffix or particle with the word in front of it", () => {
    const units = phraseUnits("你读牌能比专家级更准吗？");
    expect(units).toContain("专家级");
    expect(units.at(-1)).toMatch(/.吗？$/);
  });

  it("never lose or change a character", () => {
    const text = "给自己发一手牌吧，AI 随时奉陪。";
    expect(phraseUnits(text).join("")).toBe(text);
  });

  it("leave English words whole", () => {
    expect(phraseUnits("Deal yourself in").filter((unit) => unit.trim())).toEqual(["Deal", "yourself", "in"]);
  });
});
