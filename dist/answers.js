import { moves, wild } from "./engine.js";

// Which of your cards could answer the play on the table. Cards of the same
// rank stand in for each other, since the engine lists only one way to use them.
export function answersIn(hand, level, toBeat) {
  const options = moves(hand, level, toBeat);
  // A straight flush needs its own suit; any other play takes the rank alone.
  const wanted = new Set(
    options.flatMap((m) => m.cards.map((c) => (m.suit ? c.r + c.s : c.r))),
  );
  const useful = hand.filter(
    (c) => wanted.has(c.r) || wanted.has(c.r + c.s) || wild(c, level),
  );
  return {
    none: !options.length,
    idle: new Set(
      options.length
        ? hand.filter((c) => !useful.includes(c)).map((c) => c.id)
        : [],
    ),
  };
}
