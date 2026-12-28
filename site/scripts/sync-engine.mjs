// Copies the rules engine, the AI players and their networks from the game, unchanged, so this
// page plays by exactly the same code. Run it inside site/: node scripts/sync-engine.mjs
import { copyFile } from "node:fs/promises";
import { join } from "node:path";

const FILES = [
  "engine.js",
  "scorebook.js",
  "expert-ai.js",
  // The Neural level.
  "refined-ai.js",
  "refined-plan.js",
  "refined-view.js",
  "refined-weights.js",
  // The first Neural AI, which the page opens up to show how a network thinks.
  "neural-ai.js",
  "neural-features.js",
  "neural-weights.js",
];

await Promise.all(FILES.map((file) => copyFile(join("../dist", file), join("src/engine", file))));
console.log(`Copied ${FILES.length} files from ../dist to src/engine.`);
