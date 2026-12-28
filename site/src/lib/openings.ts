import { deck, Game } from "@/engine/engine.js";
import openings from "./openings.json";

type Action = [cards: number[], key: string] | null;
type Opening = { hands: number[][]; first: number; actions: Action[] };

const DECK = deck();
export const OPENINGS = openings as unknown as Opening[];

/** Replays a recorded opening through the rules engine, leaving the game at your first turn. */
export function sitDownAt(index: number): Game {
  const opening = OPENINGS[index % OPENINGS.length];
  const game = new Game();
  game.hands = opening.hands.map((hand) => hand.map((card) => DECK[card]));
  game.round = 1;
  game.turn = opening.first;
  game.phase = "playing";
  for (const action of opening.actions) {
    if (action) game.play(game.turn, action[0].map((card) => DECK[card].id), action[1]);
    else game.pass(game.turn);
  }
  return game;
}
