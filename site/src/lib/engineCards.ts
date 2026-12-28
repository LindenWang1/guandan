import type { EngineCard, Move } from "@/engine/engine.js";
import { BIG_JOKER, type Card, SMALL_JOKER, type Suit } from "./cards";
import type { Combo, ComboKind } from "./combos";

const SUITS: Record<string, Suit> = { "♠": "spades", "♥": "hearts", "♣": "clubs", "♦": "diamonds", "★": "joker" };
const JOKER_RANKS: Record<number, number> = { 15: SMALL_JOKER, 16: BIG_JOKER };

export const toCard = (card: EngineCard): Card => ({ id: card.id, rank: JOKER_RANKS[card.r] ?? card.r, suit: SUITS[card.s] });

const KINDS: Record<string, ComboKind> = {
  Single: "single",
  Pair: "pair",
  Triple: "triple",
  "Full house": "fullHouse",
  Straight: "straight",
  Tube: "tube",
  Plate: "plate",
  "Straight flush": "straightFlush",
  "Four-joker bomb": "jokerBomb",
};

/** Describes an engine move the way the page's copy names combinations. */
export function toCombo(move: Move): Combo {
  const lead = move.ranks[0];
  return {
    kind: KINDS[move.type] ?? "bomb",
    size: move.cards.length,
    strength: move.value,
    rank: JOKER_RANKS[lead] ?? lead,
    low: lead,
    high: move.value,
  };
}
