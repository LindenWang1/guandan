import { describe, expect, it } from "vitest";
import { type Card, isWild } from "./cards";
import { beats, classify, type Combo } from "./combos";
import { isHandOver, outcomeOf, type SeatId } from "./finish";
import { PUZZLE_LEVEL, PUZZLES } from "./puzzles";

function subsets(cards: Card[]): Card[][] {
  return cards.reduce<Card[][]>((sets, card) => [...sets, ...sets.map((set) => [...set, card])], [[]]).filter((set) => set.length > 0);
}

const winningPlays = (table: Card[], hand: Card[]) => {
  const target = classify(table, PUZZLE_LEVEL) as Combo;
  return subsets(hand).filter((cards) => {
    const play = classify(cards, PUZZLE_LEVEL);
    return play !== null && beats(play, target);
  });
};

describe("puzzles", () => {
  it.each(PUZZLES.map((puzzle, index) => [index + 1, puzzle] as const))("puzzle %i is won by its hinted cards", (_, puzzle) => {
    const hinted = puzzle.hand.filter((card) => puzzle.solution.includes(card.id));
    const wins = winningPlays(puzzle.table, puzzle.hand);
    expect(wins).toContainEqual(hinted);
  });

  it("only the first can be won both with and without the wild card, which is why it has two lessons", () => {
    const usesWild = PUZZLES.map(({ table, hand }) => {
      const wins = winningPlays(table, hand).map((cards) => cards.some((card) => isWild(card, PUZZLE_LEVEL)));
      return new Set(wins).size;
    });
    expect(usesWild).toEqual([2, 1, 1, 1]);
  });
});

describe("finishing order", () => {
  const cases: [SeatId[], "yours" | "theirs", number, boolean][] = [
    [["you", "partner"], "yours", 3, true],
    [["left", "right"], "theirs", 3, true],
    [["you", "left", "partner"], "yours", 2, false],
    [["right", "you", "partner"], "theirs", 1, false],
  ];
  it.each(cases)("%j is worth the right climb and tribute", (order, winners, levels, bothPay) => {
    expect(isHandOver(order)).toBe(true);
    expect(outcomeOf(order)).toMatchObject({ winners, levels, bothPay });
  });
});
