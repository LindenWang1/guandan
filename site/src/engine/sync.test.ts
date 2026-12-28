import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const GAME = "../dist";
const source = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");

it("matches the game (if not, run node scripts/sync-engine.mjs)", () => {
  const copies = readdirSync("src/engine").filter((file) => file.endsWith(".js"));
  expect(copies.filter((file) => source(`src/engine/${file}`) !== source(`${GAME}/${file}`))).toEqual([]);
});
