import { type Move, moves, sorted } from "@/engine/engine.js";
import type { Card } from "./cards";
import type { Combo } from "./combos";
import { toCard, toCombo } from "./engineCards";
import { after, createSolver, ENDGAME_LEVEL, type EndgameState, firstOut, type Solver } from "./endgameSolver";
import { type Endgame, openingState } from "./endgames";
import { SEATS, type SeatId } from "./finish";
import type { LastMove } from "./tableSession";

const YOU = 0;

export type EndgameStatus = "playing" | "won" | "lost";
export type EndgameView = {
  hands: Record<SeatId, Card[]>;
  turn: SeatId;
  /** The play everyone has to beat, or null when the table is clear. */
  trick: { seat: SeatId; cards: Card[]; combo: Combo } | null;
  lastMove: LastMove | null;
  status: EndgameStatus;
  canPass: boolean;
  winner: SeatId | null;
};

const strongest = (options: Move[]) =>
  options.reduce((best, move) => (move.bomb - best.bomb || move.value - best.value) > 0 ? move : best);

/** One endgame puzzle in play, with a perfect player in each of the other three seats. */
export class EndgameSession {
  private state: EndgameState;
  private solver: Solver = createSolver();
  private lastMove: LastMove | null = null;
  private beforeYourMove: EndgameState | null = null;
  private slipped = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private listeners = new Set<() => void>();
  private view: EndgameView;

  constructor(
    private readonly endgame: Endgame,
    private readonly paceMs = 900,
  ) {
    this.state = openingState(endgame);
    this.view = this.describe();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getView = () => this.view;

  readPlay = (cardIds: string[]): Combo | null => {
    const move = this.findMove(cardIds);
    return move && toCombo(move);
  };

  play = (cardIds: string[]) => {
    const move = this.findMove(cardIds);
    if (move) this.takeYourTurn(move);
  };

  pass = () => {
    if (this.view.canPass) this.takeYourTurn(null);
  };

  /** The cards of a move that still wins, or an empty list when passing is what wins. */
  suggest = () => {
    if (!this.isYourTurn()) return [];
    return this.solver.bestChoice(this.state)?.cards.map((card) => card.id) ?? [];
  };

  takeBack = () => {
    if (this.beforeYourMove) this.restore(this.beforeYourMove);
  };

  restart = () => this.restore(openingState(this.endgame));

  stop = () => clearTimeout(this.timer);

  private isYourTurn = () => this.state.turn === YOU && !this.slipped && firstOut(this.state) === -1;

  private restore(state: EndgameState) {
    this.stop();
    this.state = state;
    this.lastMove = null;
    this.beforeYourMove = null;
    this.slipped = false;
    this.publish();
  }

  private findMove(cardIds: string[]) {
    if (!this.isYourTurn()) return null;
    const cards = this.state.hands[YOU].filter((card) => cardIds.includes(card.id));
    const options = moves(cards, ENDGAME_LEVEL, this.state.trick?.move, true);
    if (options.length === 0) return null;
    // Wild cards can make the same cards count as two different plays, so you always get the reading that helps you.
    return options.find((move) => this.solver.youWin(after(this.state, move))) ?? strongest(options);
  }

  private takeYourTurn(move: Move | null) {
    this.beforeYourMove = this.state;
    this.apply(move);
    this.slipped = !this.solver.youWin(this.state);
    this.publish();
    this.waitForOthers();
  }

  private apply(move: Move | null) {
    this.lastMove = { seat: SEATS[this.state.turn], combo: move && toCombo(move) };
    this.state = after(this.state, move);
  }

  private waitForOthers() {
    if (this.state.turn !== YOU && firstOut(this.state) === -1) this.timer = setTimeout(this.takeOthersTurn, this.paceMs);
  }

  /** Once you slip, the others play on only until someone answers with cards, which shows what went wrong. */
  private takeOthersTurn = () => {
    const move = this.solver.bestChoice(this.state);
    this.apply(move);
    this.publish();
    if (!this.slipped || !move) this.waitForOthers();
  };

  private publish() {
    this.view = this.describe();
    this.listeners.forEach((listener) => listener());
  }

  private describeStatus(): EndgameStatus {
    if (this.slipped) return "lost";
    return firstOut(this.state) === -1 ? "playing" : "won";
  }

  private describeTrick() {
    const { trick } = this.state;
    return trick && { seat: SEATS[trick.player], cards: trick.move.cards.map(toCard), combo: toCombo(trick.move) };
  }

  private describe(): EndgameView {
    const cardsOf = (seat: number) => sorted(this.state.hands[seat], ENDGAME_LEVEL).map(toCard);
    const out = firstOut(this.state);
    return {
      hands: { you: cardsOf(0), right: cardsOf(1), partner: cardsOf(2), left: cardsOf(3) },
      turn: SEATS[this.state.turn],
      trick: this.describeTrick(),
      lastMove: this.lastMove,
      status: this.describeStatus(),
      canPass: this.isYourTurn() && this.state.trick !== null,
      winner: out === -1 ? null : SEATS[out],
    };
  }
}
