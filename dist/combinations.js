// The combinations in plain words: the guide a player can open from the table,
// and what to say when the selected cards will not play.
import { moves } from "./engine.js";

const card = (r, s, copy = 0) => ({ r, s, id: `guide-${r}${s}${copy}` });
const run = (ranks, suits) =>
  ranks.flatMap((r) => suits.map((s) => card(r, s)));
const GUIDE = [
  ["Single", "Any one card.", [card(9, "♠")]],
  ["Pair", "Two cards of one rank.", run([8], ["♠", "♥"])],
  ["Triple", "Three cards of one rank.", run([7], ["♠", "♥", "♣"])],
  [
    "Full House",
    "A triple and a pair.",
    [...run([10], ["♠", "♥", "♣"]), ...run([4], ["♦", "♣"])],
  ],
  [
    "Straight",
    "Five ranks in a row.",
    [card(5, "♠"), card(6, "♥"), card(7, "♣"), card(8, "♦"), card(9, "♠")],
  ],
  ["Tube", "Three pairs in a row.", run([6, 7, 8], ["♠", "♥"])],
  ["Plate", "Two triples in a row.", run([5, 6], ["♠", "♥", "♣"])],
  [
    "Bomb",
    "Four or more of one rank. It beats everything above, and more cards beat fewer.",
    run([9], ["♠", "♥", "♣", "♦"]),
  ],
  [
    "Straight Flush",
    "A straight in one suit. It beats bombs of up to five cards.",
    [6, 7, 8, 9, 10].map((r) => card(r, "♥")),
  ],
  [
    "Four Jokers",
    "All four jokers. Nothing beats it.",
    [16, 16, 15, 15].map((r, i) => card(r, "★", i)),
  ],
];
function nameOf(type) {
  if (/joker/i.test(type)) return "Four Jokers";
  if (/bomb/i.test(type)) return "Bomb";
  return type.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

// `type` marks the combination the player asked about.
export function combinationsHTML(cardHTML, type = "") {
  const asked = nameOf(type);
  const rows = GUIDE.map(
    ([name, meaning, cards]) =>
      `<li${name === asked ? ' class="asked" aria-current="true"' : ""}><div><h3>${name}</h3><p>${meaning}</p></div><div class="guide-cards" aria-hidden="true">${cards.map((c) => cardHTML(c)).join("")}</div></li>`,
  );
  return `<p>To beat the cards on the table, play the same combination with a higher rank, or play a bomb.</p><ul class="combination-guide">${rows.join("")}</ul>`;
}

const SHAPE_ADVICE = {
  2: "Two cards need to be a pair.",
  3: "Three cards need to share one rank.",
  4: "Four cards need to share one rank.",
  5: "Five cards can be a straight, a full house or a bomb.",
  6: "Six cards can be a tube, a plate or a bomb.",
};
// Why the selected cards cannot be played right now.
export function explainSelection(cards, level, toBeat) {
  const made = moves(cards, level, null, true);
  if (!made.length)
    return SHAPE_ADVICE[cards.length] ?? "That many cards can only be a bomb.";
  if (toBeat.bomb) return "You need a bigger bomb.";
  const higher = made.some((move) => move.type === toBeat.type);
  return `You need a ${higher ? "higher " : ""}${toBeat.type.toLowerCase()} or a bomb.`;
}
