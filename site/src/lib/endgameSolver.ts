import { type EngineCard, type Move, moves } from "../engine/engine.js";

/** Four open hands in turn order from your seat, so seats 0 and 2 are your team. */
export type EndgameState = {
  hands: EngineCard[][];
  turn: number;
  trick: { player: number; move: Move } | null;
};

export const ENDGAME_LEVEL = 2;
const SEAT_COUNT = 4;

const faceOf = (card: EngineCard) => `${card.r}${card.s}`;
const handKey = (cards: EngineCard[]) => cards.map(faceOf).sort().join(" ");
const moveKey = (move: Move) => `${move.type}/${move.value}/${move.bomb}/${move.cards.length}`;
const isYourTeam = (seat: number) => seat % 2 === 0;

/** Takes cards out of a hand, matching the exact card first and its twin from the other deck otherwise. */
function without(hand: EngineCard[], played: EngineCard[]) {
  const kept = [...hand];
  for (const card of played) {
    const exact = kept.findIndex((held) => held.id === card.id);
    kept.splice(exact === -1 ? kept.findIndex((held) => faceOf(held) === faceOf(card)) : exact, 1);
  }
  return kept;
}

/** The table after the player to move plays, or passes with null. */
export function after({ hands, turn, trick }: EndgameState, move: Move | null): EndgameState {
  const next = (turn + 1) % SEAT_COUNT;
  if (!move) return { hands, turn: next, trick: trick?.player === next ? null : trick };
  return { hands: hands.map((hand, seat) => (seat === turn ? without(hand, move.cards) : hand)), turn: next, trick: { player: turn, move } };
}

/** The seat that has emptied its hand, or -1 while everyone still holds cards. */
export const firstOut = (state: EndgameState) => state.hands.findIndex((hand) => hand.length === 0);

const stateKey = ({ hands, turn, trick }: EndgameState) =>
  `${hands.map(handKey).join("|")}#${turn}#${trick ? `${trick.player}:${moveKey(trick.move)}` : ""}`;

function distinctMoves(hand: EngineCard[], toBeat?: Move) {
  const unique = new Map(moves(hand, ENDGAME_LEVEL, toBeat).map((move) => [`${moveKey(move)}/${handKey(move.cards)}`, move]));
  return [...unique.values()].sort((a, b) => b.cards.length - a.cards.length);
}

export class TooManyPositions extends Error {}

/**
 * Plays an endgame out in full, with every card face up and all four players playing perfectly.
 * The team whose player empties a hand first wins, because in Guandan that team is the one that climbs.
 */
export function createSolver(positionLimit = Infinity) {
  const results = new Map<string, boolean>();
  const knownMoves = new Map<string, Move[]>();

  /** Every different play, longest first. Passing isn't listed. */
  const plays = ({ hands, turn, trick }: EndgameState) => {
    const key = `${handKey(hands[turn])}#${trick ? moveKey(trick.move) : ""}`;
    const known = knownMoves.get(key) ?? distinctMoves(hands[turn], trick?.move);
    knownMoves.set(key, known);
    return known;
  };

  const choices = (state: EndgameState): (Move | null)[] => (state.trick ? [...plays(state), null] : plays(state));

  const youWin = (state: EndgameState): boolean => {
    const out = firstOut(state);
    if (out !== -1) return isYourTeam(out);
    const key = stateKey(state);
    const known = results.get(key);
    if (known !== undefined) return known;
    if (results.size >= positionLimit) throw new TooManyPositions();
    const yours = isYourTeam(state.turn);
    const result = choices(state).some((move) => youWin(after(state, move)) === yours) ? yours : !yours;
    results.set(key, result);
    return result;
  };

  /** The choices that keep the player to move on the winning side, or none when their team is already lost. */
  const winningChoices = (state: EndgameState) => {
    const yours = isYourTeam(state.turn);
    return choices(state).filter((move) => youWin(after(state, move)) === yours);
  };

  /** A perfect move for the player whose turn it is. A player who can't win sheds as many cards as possible. */
  const bestChoice = (state: EndgameState): Move | null => {
    const winning = winningChoices(state);
    return winning.length > 0 ? winning[0] : choices(state)[0];
  };

  return { youWin, choices, winningChoices, bestChoice };
}

export type Solver = ReturnType<typeof createSolver>;
