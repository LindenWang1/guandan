export type EngineCard = { id: string; r: number; s: string };
export type Move = {
  type: string;
  ranks: number[];
  value: number;
  bomb: number;
  suit: string | null;
  cards: EngineCard[];
  as: { r: number; s: string }[];
  key: string;
};
export type HandResult = {
  order: number[];
  winner: 0 | 1;
  partnerPlace: number;
  delta: 1 | 2 | 3;
  gameWon: boolean;
};
export type Difficulty = "easy" | "normal" | "hard" | "expert";
/** The parts of a game a player or the network reads. */
export type Position = {
  hands: EngineCard[][];
  level: number;
  trick: { player: number; move: Move } | null;
  passes: number;
  playedCards: { player: number; move: Move }[];
};
export class Game implements Position {
  constructor(options?: { random?: () => number });
  hands: EngineCard[][];
  level: number;
  trick: { player: number; move: Move } | null;
  passes: number;
  playedCards: { player: number; move: Move }[];
  round: number;
  turn: number;
  phase: "ready" | "playing" | "tribute" | "round-over" | "game-over";
  order: number[];
  result: HandResult | null;
  play(seat: number, cardIds: string[], key?: string): Move;
  pass(seat: number): void;
}
export function deck(): EngineCard[];
export function sorted(cards: EngineCard[], level: number): EngineCard[];
export function moves(hand: EngineCard[], level: number, previous?: Move | null, exact?: boolean): Move[];
export function chooseAI(game: Position, seat: number, difficulty: Difficulty): Move | null;
