import { chooseAI, type Difficulty, type EngineCard, type Game, type Move, moves, type Position, sorted } from "@/engine/engine.js";
import { loadNeural as loadFirstNetwork, type Network } from "@/engine/neural-ai.js";
import { chooseRefined, loadRefined, type Refined } from "@/engine/refined-ai.js";
import type { Card } from "./cards";
import type { Combo } from "./combos";
import { toCard, toCombo } from "./engineCards";
import { SEATS, type SeatId } from "./finish";
import type { AiLevel } from "./ladder";
import { OPENINGS, sitDownAt } from "./openings";

const YOU = 0;
const DEFAULT_LEVEL: AiLevel = "medium";

/** What a seat last did in the current trick. */
export type SeatAction = { id: string; cards: Card[]; combo: Combo } | "pass" | null;
/** How your last move compared with what Neural would have played; a null combo means it would have passed. */
export type SecondOpinion = { agreed: boolean; favorite: Combo | null };

/** The latest thing anyone did, for announcing it; a null combo is a pass. */
export type LastMove = { seat: SeatId; combo: Combo | null };

type RecordedMove = [cardIds: string[], key: string] | null;
/** Enough to rebuild a hand in progress by replaying it, for example after switching language. */
export type SavedHand = { deal: number; opponent: AiLevel; moves: RecordedMove[]; agreements: { matched: number; asked: number } };

export type TableView = {
  deal: number;
  opponent: AiLevel;
  hand: Card[];
  cardCounts: Record<SeatId, number>;
  actions: Record<SeatId, SeatAction>;
  /** Whose cards have to be beaten, or null when the table is clear. */
  leader: SeatId | null;
  turn: SeatId | null;
  canBeat: boolean;
  finished: SeatId[];
  over: boolean;
  lastMove: LastMove | null;
  opinion: SecondOpinion | null;
  agreements: { matched: number; asked: number };
  /** You picked Neural, it couldn't load, and Expert took its seats. */
  expertStandsIn: boolean;
  /** The table as it stood at your latest turn, for the first network to study. */
  position: Position;
  network: Network | null;
  networkFailed: boolean;
};

const DIFFICULTIES: Record<Exclude<AiLevel, "neural">, Difficulty> = {
  beginner: "easy",
  medium: "normal",
  hard: "hard",
  expert: "expert",
};

const clearTable = (): Record<SeatId, SeatAction> => ({ you: null, right: null, partner: null, left: null });

const copyPosition = ({ hands, level, trick, passes, playedCards }: Game): Position => ({
  hands: [...hands],
  level,
  trick,
  passes,
  playedCards: [...playedCards],
});

const strongest = (options: Move[]) =>
  options.reduce((best, move) => (move.bomb - best.bomb || move.value - best.value) > 0 ? move : best);

/** One seat at a real table: the game's own engine, with its own AI in the other three seats. */
export class TableSession {
  private game: Game;
  private deal = 0;
  private opponent = DEFAULT_LEVEL;
  private moves: RecordedMove[] = [];
  private lastMove: LastMove | null = null;
  private neuralRequest: Promise<void> | null = null;
  private networkRequest: Promise<void> | null = null;
  private actions = clearTable();
  private opinion: SecondOpinion | null = null;
  private agreements = { matched: 0, asked: 0 };
  private neural: Refined | null = null;
  private expertStandsIn = false;
  private network: Network | null = null;
  private networkFailed = false;
  private position: Position;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private listeners = new Set<() => void>();
  private view: TableView;
  private readonly firstView: TableView;

  constructor(private readonly paceMs = 850) {
    this.game = sitDownAt(this.deal);
    this.recallTrick();
    this.position = copyPosition(this.game);
    this.view = this.describe();
    this.firstView = this.view;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getView = () => this.view;

  /** The view the server rendered, which the page has to match before a saved hand can take over. */
  getFirstView = () => this.firstView;

  /** Fetches Neural once. If it can't load, its seats go to Expert, as in the game, until a later call succeeds. */
  loadNeural = () => (this.neuralRequest ??= this.fetchNeural());

  private fetchNeural = async () => {
    try {
      this.neural = await loadRefined();
      if (this.expertStandsIn) this.opponent = "neural";
      this.expertStandsIn = false;
    } catch {
      this.neuralRequest = null;
      if (this.opponent === "neural") {
        this.opponent = "expert";
        this.expertStandsIn = true;
      }
    }
    this.publish();
  };

  /** Fetches the first network once, for the study further down the page. */
  loadNetwork = () => (this.networkRequest ??= this.fetchNetwork());

  private fetchNetwork = async () => {
    try {
      this.network = await loadFirstNetwork();
    } catch {
      this.networkFailed = true;
    }
    this.publish();
  };

  sitWith = (opponent: AiLevel) => {
    this.opponent = opponent;
    this.expertStandsIn = false;
    if (opponent === "neural") void this.loadNeural();
    this.publish();
  };

  dealNext = () => this.start((this.deal + 1) % OPENINGS.length);

  restart = () => this.start(0);

  /** The combination these cards make against the table, or null when they aren't a legal play. */
  readPlay = (cardIds: string[]): Combo | null => {
    const move = this.findMove(cardIds);
    return move && toCombo(move);
  };

  play = (cardIds: string[]) => {
    const move = this.findMove(cardIds);
    if (!move || !this.isYourTurn()) return;
    this.askNeural(move);
    this.act(move);
  };

  pass = () => {
    if (!this.isYourTurn() || !this.game.trick) return;
    this.askNeural(null);
    this.act(null);
  };

  /** What Expert would do from your seat: the ids of the cards to play, or an empty list to pass. */
  suggest = () => {
    if (!this.isYourTurn()) return [];
    return chooseAI(this.game, YOU, "expert")?.cards.map((card) => card.id) ?? [];
  };

  stop = () => clearTimeout(this.timer);

  /** Keeps Neural as your pick while Expert stands in, so a reload asks for it again. */
  save = (): SavedHand => ({ deal: this.deal, opponent: this.expertStandsIn ? "neural" : this.opponent, moves: this.moves, agreements: this.agreements });

  /** Picks a saved hand back up where it was left, with the AI still to move if it was their turn. */
  resume = (saved: SavedHand) => {
    this.reset(saved.deal);
    saved.moves.forEach((move) => this.apply(move && { ids: move[0], key: move[1] }));
    this.agreements = saved.agreements;
    this.sitWith(saved.opponent);
    this.waitForAi();
  };

  private start(deal: number) {
    this.reset(deal);
    this.publish();
  }

  private reset(deal: number) {
    this.stop();
    this.deal = deal;
    this.game = sitDownAt(deal);
    this.opinion = null;
    this.agreements = { matched: 0, asked: 0 };
    this.moves = [];
    this.lastMove = null;
    this.recallTrick();
  }

  private isYourTurn = () => this.game.phase === "playing" && this.game.turn === YOU;

  private findMove(cardIds: string[]): Move | null {
    const cards = this.game.hands[YOU].filter((card) => cardIds.includes(card.id));
    const options = moves(cards, this.game.level, this.game.trick?.move, true);
    return options.length > 0 ? strongest(options) : null;
  }

  /** Puts the play you have to answer back on the table when you sit down mid-trick. */
  private recallTrick() {
    this.actions = clearTable();
    if (this.game.trick) this.lay(this.game.trick.player, this.game.trick.move);
  }

  private lay(seat: number, move: Move) {
    const cards = move.cards.map(toCard);
    this.actions[SEATS[seat]] = { id: `${this.deal}-${cards[0].id}`, cards, combo: toCombo(move) };
  }

  private askNeural(yours: Move | null) {
    if (!this.neural) return;
    const favorite = chooseRefined(this.neural, this.game, YOU);
    const agreed = favorite?.key === yours?.key;
    this.opinion = { agreed, favorite: favorite && toCombo(favorite) };
    this.agreements = { matched: this.agreements.matched + Number(agreed), asked: this.agreements.asked + 1 };
  }

  private act(move: Move | null) {
    this.apply(move && { ids: move.cards.map((card) => card.id), key: move.key });
    this.publish();
    this.waitForAi();
  }

  private apply(choice: { ids: string[]; key: string } | null) {
    const seat = this.game.turn;
    if (choice) this.game.play(seat, choice.ids, choice.key);
    else this.game.pass(seat);
    this.moves = [...this.moves, choice && [choice.ids, choice.key]];
    const move = choice && this.game.playedCards[this.game.playedCards.length - 1].move;
    this.lastMove = { seat: SEATS[seat], combo: move && toCombo(move) };
    this.showAction(seat, move);
  }

  private waitForAi() {
    if (this.game.phase === "playing" && this.game.turn !== YOU) this.timer = setTimeout(this.takeAiTurn, this.paceMs);
  }

  private showAction(seat: number, move: Move | null) {
    this.actions = { ...this.actions };
    if (move) this.lay(seat, move);
    else this.actions[SEATS[seat]] = "pass";
    if (!this.game.trick) this.actions = clearTable();
    else if (this.game.phase === "playing") this.actions[SEATS[this.game.turn]] = null;
  }

  private takeAiTurn = async () => {
    const { game } = this;
    if (this.opponent === "neural") await this.loadNeural();
    if (game !== this.game || game.phase !== "playing" || game.turn === YOU) return;
    this.act(this.chooseFor(game.turn));
  };

  private chooseFor(seat: number) {
    if (this.opponent !== "neural") return chooseAI(this.game, seat, DIFFICULTIES[this.opponent]);
    return this.neural ? chooseRefined(this.neural, this.game, seat) : chooseAI(this.game, seat, "expert");
  }

  private publish() {
    if (this.isYourTurn()) this.position = copyPosition(this.game);
    this.view = this.describe();
    this.listeners.forEach((listener) => listener());
  }

  private describe(): TableView {
    const { game } = this;
    const yours: EngineCard[] = sorted(game.hands[YOU], game.level);
    const playing = game.phase === "playing";
    const count = (seat: number) => game.hands[seat].length;
    return {
      deal: this.deal,
      opponent: this.opponent,
      hand: yours.map(toCard),
      cardCounts: { you: count(0), right: count(1), partner: count(2), left: count(3) },
      actions: this.actions,
      leader: game.trick ? SEATS[game.trick.player] : null,
      turn: playing ? SEATS[game.turn] : null,
      canBeat: this.isYourTurn() && moves(yours, game.level, game.trick?.move).length > 0,
      finished: (game.result?.order ?? game.order).map((seat) => SEATS[seat]),
      over: !playing,
      lastMove: this.lastMove,
      opinion: this.opinion,
      agreements: this.agreements,
      expertStandsIn: this.expertStandsIn,
      position: this.position,
      network: this.network,
      networkFailed: this.networkFailed,
    };
  }
}
