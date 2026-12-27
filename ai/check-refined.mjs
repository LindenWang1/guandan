// Checks that the Neural AI (dist/refined-ai.js) plays exactly as the original
// in a checkout of LindenWang1/guandan-model, where it runs as compiled code:
//
//   node ai/check-refined.mjs ../guandan-model 200
//   node ai/check-refined.mjs ../guandan-model 13 --save
//
// Both are asked for every move of that many short matches, of up to three
// hands with tribute, from every level. --save writes what the original played
// to ai/refined-hands.json, which refined-ai.test.mjs replays without it.

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Game } from "../dist/engine.js";
import { chooseTributeReturn } from "../dist/expert-ai.js";
import { chooseRefined, loadRefined } from "../dist/refined-ai.js";
import { seeded } from "./arena.mjs";

const HANDS = 3;
const nameOf = (move) =>
  move ? move.key + " " + move.cards.map((c) => c.id).join() : "pass";

// Match `seed`, from levels that change with it. choose(g, p) plays every seat;
// each hand comes back as its moves, by name.
export function playShortMatch(seed, choose) {
  const g = new Game({ random: seeded(seed) }),
    hands = [];
  g.levels = [2 + (seed % 13), 2 + ((seed * 5) % 13)];
  while (hands.length < HANDS && g.phase !== "game-over") {
    g.deal({ chooseReturn: chooseTributeReturn });
    // The seat a person would hold returns its card the same way.
    for (const { from, received } of [...g.returns])
      g.returnTribute(
        chooseTributeReturn(g.hands[from], received, g.level).id,
        from,
      );
    const played = [];
    while (g.phase === "playing") {
      const move = choose(g, g.turn);
      played.push(nameOf(move));
      if (!move) g.pass(g.turn);
      else
        g.play(
          g.turn,
          move.cards.map((c) => c.id),
          move.key,
        );
    }
    hands.push(played);
  }
  return hands;
}
export const digest = (played) =>
  createHash("sha256").update(played.join("\n")).digest("hex");

async function original(repo) {
  const { makeDeepSearch } = await import(
    pathToFileURL(join(repo, "agents/deepsearch.mjs")).href
  );
  const read = (file) =>
    JSON.parse(readFileSync(join(repo, "models/deep", file), "utf8"));
  return makeDeepSearch({
    weights: read("weights.json"),
    net: read("refiner.json"),
    worlds: 0,
  });
}
async function check(repo, matches) {
  const first = await original(repo),
    ai = await loadRefined(),
    saved = [];
  let moves = 0,
    different = 0;
  const both = (g, p) => {
    const move = first(g, p);
    moves++;
    if (nameOf(move) !== nameOf(chooseRefined(ai, g, p))) different++;
    return move;
  };
  for (let seed = 1; seed <= matches; seed++)
    for (const played of playShortMatch(seed, both))
      saved.push({ seed, moves: played.length, sha256: digest(played) });
  console.log(`${moves} moves in ${saved.length} hands: ${different} differ.`);
  return { saved, different };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [repo, matches = "50", save] = process.argv.slice(2);
  if (!repo)
    throw Error("Usage: node ai/check-refined.mjs <guandan-model folder>");
  if (!(Number(matches) >= 1)) throw Error("How many matches? A number first.");
  const { saved, different } = await check(repo, Number(matches));
  if (different) process.exitCode = 1;
  if (save === "--save")
    writeFileSync(
      "ai/refined-hands.json",
      "[\n" +
        saved.map((hand) => "  " + JSON.stringify(hand)).join(",\n") +
        "\n]\n",
    );
}
