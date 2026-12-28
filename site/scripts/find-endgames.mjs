// Searches for endgames with exactly one winning first move and sorts them by which AI levels miss it.
// Usage (Node 22.18 or newer): node scripts/find-endgames.mjs <seed> <seconds> > found.json
import { chooseAI, deck } from "../src/engine/engine.js";
import { createSolver, ENDGAME_LEVEL, TooManyPositions } from "../src/lib/endgameSolver.ts";

const POSITION_LIMIT = 8000;
const FEWEST_CHOICES = 6;
const LEVELS = ["normal", "hard", "expert"];

let seed = Number(process.argv[2] ?? 1);
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const between = (low, high) => low + Math.floor(random() * (high - low + 1));
const face = (card) => `${card.r}${card.s}`;
const faces = (cards) => cards.map(face).sort().join();

function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = between(0, i);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

/** Few ranks means more pairs, triples and bombs than a random deal would give. */
function dealHands() {
  const ranks = new Set();
  while (ranks.size < 6) ranks.add(between(3, 14));
  const isWild = (card) => card.r === ENDGAME_LEVEL && card.s === "♥";
  const pool = shuffle(deck().filter((card) => ranks.has(card.r) || (isWild(card) && random() < 0.5) || (card.r > 14 && random() < 0.35)));
  return [between(5, 8), between(3, 6), between(3, 6), between(3, 6)].map((size) => pool.splice(0, size));
}

function tierOf(state, answer) {
  const position = { hands: state.hands, level: ENDGAME_LEVEL, trick: null, passes: 0, playedCards: [] };
  const missed = LEVELS.filter((level) => faces(chooseAI(position, 0, level)?.cards ?? []) !== faces(answer.cards));
  if (missed.length === 0) return "warmUp";
  return missed.length === LEVELS.length ? "stumpsExpert" : "tricky";
}

function examine(hands) {
  const state = { hands, turn: 0, trick: null };
  const solver = createSolver(POSITION_LIMIT);
  if (solver.choices(state).length < FEWEST_CHOICES) return null;
  const winning = solver.winningChoices(state);
  if (winning.length !== 1 || winning[0].cards.length === hands[0].length) return null;
  return { tier: tierOf(state, winning[0]), type: winning[0].type, hands: hands.map((hand) => hand.map(face).join(" ")) };
}

function examineWithinLimit(hands) {
  try {
    return examine(hands);
  } catch (error) {
    if (error instanceof TooManyPositions) return null;
    throw error;
  }
}

const deadline = Date.now() + Number(process.argv[3] ?? 25) * 1000;
const found = [];
while (Date.now() < deadline) {
  const endgame = examineWithinLimit(dealHands());
  if (endgame) found.push(endgame);
}
console.log(JSON.stringify(found, null, 1));
