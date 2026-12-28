export type Suit = "spades" | "hearts" | "clubs" | "diamonds" | "joker";

export type Card = {
  id: string;
  rank: number;
  suit: Suit;
};

export const SMALL_JOKER = 16;
export const BIG_JOKER = 17;

const FACE_NAMES: Record<number, string> = { 11: "J", 12: "Q", 13: "K", 14: "A" };

const SUIT_GLYPHS: Record<Suit, string> = {
  spades: "♠",
  hearts: "♥",
  clubs: "♣",
  diamonds: "♦",
  joker: "★",
};

const SUIT_ORDER: Record<Suit, number> = { spades: 0, hearts: 1, clubs: 2, diamonds: 3, joker: 4 };

export const rankLabel = (rank: number) => FACE_NAMES[rank] ?? String(rank);
export const suitGlyph = (suit: Suit) => SUIT_GLYPHS[suit];
export const suitOrder = (suit: Suit) => SUIT_ORDER[suit];
export const isJoker = (card: Card) => card.rank >= SMALL_JOKER;
export const isRed = (card: Card) => card.suit === "hearts" || card.suit === "diamonds" || card.rank === BIG_JOKER;
export const isWild = (card: Card, level: number) => card.suit === "hearts" && card.rank === level;

const SUIT_CODES: Record<string, Suit> = { s: "spades", h: "hearts", c: "clubs", d: "diamonds" };
const RANK_CODES: Record<string, number> = { T: 10, J: 11, Q: 12, K: 13, A: 14, SJ: SMALL_JOKER, BJ: BIG_JOKER };

function parseCode(code: string): Omit<Card, "id"> {
  if (code === "SJ" || code === "BJ") return { rank: RANK_CODES[code], suit: "joker" };
  const rankCode = code.slice(0, -1);
  return { rank: RANK_CODES[rankCode] ?? Number(rankCode), suit: SUIT_CODES[code.slice(-1)] };
}

/** Builds cards from short codes such as "7h", "Ts", "SJ". Repeated codes get unique ids. */
export function hand(codes: string, prefix = "c"): Card[] {
  const seen = new Map<string, number>();
  return codes.split(" ").map((code) => {
    const copy = (seen.get(code) ?? 0) + 1;
    seen.set(code, copy);
    return { id: `${prefix}-${code}-${copy}`, ...parseCode(code) };
  });
}

/** Strength of a card in level order: level rank sits above the Ace, jokers above that. */
export const levelPower = (rank: number, level: number) => (rank === level ? 15 : rank);

export const byLevelOrder = (level: number) => (a: Card, b: Card) =>
  levelPower(a.rank, level) - levelPower(b.rank, level) || suitOrder(a.suit) - suitOrder(b.suit);

export const bySuit = (level: number) => (a: Card, b: Card) =>
  suitOrder(a.suit) - suitOrder(b.suit) || levelPower(a.rank, level) - levelPower(b.rank, level);
