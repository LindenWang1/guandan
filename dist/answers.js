import { moves, wild } from "./engine.js";

// Which of your cards could answer the play on the table. Cards of the same
// rank stand in for each other, since the engine lists only one way to use them.
export function answersIn(hand, level, toBeat) {
  const options = moves(hand, level, toBeat);
  const ranks = new Set(options.flatMap((m) => m.cards.map((c) => c.r)));
  const useful = hand.filter((c) => ranks.has(c.r) || wild(c, level));
  return {
    none: !options.length,
    idle: new Set(
      options.length
        ? hand.filter((c) => !useful.includes(c)).map((c) => c.id)
        : [],
    ),
  };
}
