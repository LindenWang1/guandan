import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const GAME = "../guandan-repo/dist";
const source = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");

it.skipIf(!existsSync(GAME))("matches the game beside it (if not, run node scripts/sync-engine.mjs ../guandan-repo)", () => {
  const copies = readdirSync("src/engine").filter((file) => file.endsWith(".js"));
  expect(copies.filter((file) => source(`src/engine/${file}`) !== source(`${GAME}/${file}`))).toEqual([]);
});
