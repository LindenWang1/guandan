import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import characters from "@/app/fonts/characters.json";
import { en } from "@/i18n/en";
import { pageOf, pathIn } from "@/i18n/paths";
import { zh } from "@/i18n/zh";
import { ENDGAMES } from "@/lib/endgames";

const CHINESE = /[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/g;

function chineseOutside(skip: string[]) {
  return readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((path) => /\.tsx?$/.test(path) && !path.includes(".test.") && !skip.some((name) => path.endsWith(name)))
    .flatMap((path) => readFileSync(`src/${path}`, "utf8").match(CHINESE) ?? []);
}

const missingFrom = (font: string, text: string[]) => [...new Set(text)].filter((character) => !font.includes(character));

/** Lengths of every list in a copy file, so a line added to one language can't be forgotten in the other. */
function listLengths(value: unknown, path = ""): string[] {
  if (value === null || typeof value !== "object") return [];
  const own = Array.isArray(value) ? [`${path}: ${value.length}`] : [];
  return [...own, ...Object.entries(value).flatMap(([key, child]) => listLengths(child, `${path}.${key}`))];
}

describe("the Chinese fonts", () => {
  it("hold every character on the page (if not, run node scripts/subset-fonts.mjs)", () => {
    expect(missingFrom(characters.en, chineseOutside(["zh.ts"]))).toEqual([]);
    expect(missingFrom(characters.zh, chineseOutside([]))).toEqual([]);
  });
});

describe("the two languages", () => {
  it("have the same number of items in every list", () => {
    expect(listLengths(zh)).toEqual(listLengths(en));
  });
});

describe("page addresses", () => {
  it("go to the other language and back", () => {
    for (const page of ["/", "/endgames", "/rules"]) {
      expect(pageOf(pathIn("zh", page))).toBe(page);
      expect(pageOf(pathIn("en", page))).toBe(page);
    }
  });
});

describe("the endgames copy", () => {
  it("still tells the truth about how many there are", () => {
    expect(ENDGAMES).toHaveLength(30);
  });
});
