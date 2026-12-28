// Plays opening tricks between four Expert AIs and keeps the positions worth sitting down at:
// your turn, about ten cards left, plenty of choices, and a hand your team can still win.
// node scripts/find-openings.mjs <first seed> <last seed> > part.json
import { chooseAI, deck, Game } from "../src/engine/engine.js";
import { candidates, chooseNeural, loadNeural } from "../src/engine/neural-ai.js";

const DECK_INDEX = new Map(deck().map((card, index) => [card.id, index]));
const indexOf = (card) => DECK_INDEX.get(card.id);

function seeded(seed) {
  let state = seed * 7919 + 1;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

function act(game, move) {
  const seat = game.turn;
  if (!move) game.pass(seat);
  else game.play(seat, move.cards.map((card) => card.id), move.key);
  return move ? [move.cards.map(indexOf), move.key] : null;
}

const readyToSit = (game) =>
  game.turn === 0 && game.hands[0].length <= 12 && game.hands[0].length >= 9 && game.hands.every((hand) => hand.length >= 6);

function playOpening(seed) {
  const game = new Game({ random: seeded(seed) }).deal();
  const opening = { hands: game.hands.map((hand) => hand.map(indexOf)), first: game.turn, actions: [] };
  while (game.phase === "playing" && game.hands[0].length >= 9) {
    if (readyToSit(game)) return { game, opening };
    opening.actions.push(act(game, chooseAI(game, game.turn, "expert")));
  }
  return null;
}

function finish(game, choose) {
  while (game.phase === "playing") act(game, choose(game, game.turn));
  return game.result;
}

const network = await loadNeural();
const youWin = (seed, choose) => finish(playOpening(seed).game, choose).winner === 0;
const expert = (game, seat) => chooseAI(game, seat, "expert");
const networkAgainstHard = (game, seat) => (seat === 0 ? chooseNeural(network, game, 0) : chooseAI(game, seat, "hard"));

const [first, last] = process.argv.slice(2).map(Number);
const kept = [];
for (let seed = first; seed <= last; seed += 1) {
  const start = playOpening(seed);
  if (!start || candidates(start.game, 0).length < 7) continue;
  if (youWin(seed, expert) && youWin(seed, networkAgainstHard)) kept.push(start.opening);
}
console.log(JSON.stringify(kept));
