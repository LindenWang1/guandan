// Card markup shared by the hand, the table centre, grouped cards and the
// played-card history. Pure: everything it needs is passed in.

import { rankName, wild } from "./engine.js";

export const isRedCard = (c) => c.s === "♥" || c.s === "♦" || c.r === 16;

// What is printed on the card: its face, the small suit, the large centre
// mark and the corner suit. Jokers print the word JOKER, as real ones do.
const JOKER_PRINT = { face: "★", suit: "JOKER", centre: "♛", corner: "" };
const printOf = (c) =>
  c.r >= 15
    ? JOKER_PRINT
    : { face: rankName(c.r), suit: c.s, centre: c.s, corner: c.s };

// Selected, unavailable and received only show on cards you can pick.
function cardClasses(
  c,
  isWild,
  { interactive, selected, unavailable, received },
) {
  const states = interactive
    ? [
        selected && "selected",
        unavailable && "unavailable",
        received && "tribute-received",
      ]
    : [];
  return [
    "card",
    isRedCard(c) && "red",
    isWild && "wild",
    c.r >= 15 && "joker",
    ...states,
  ]
    .filter(Boolean)
    .join(" ");
}
const pickableAttributes = (c, isWild, selected) =>
  ` data-card="${c.id}" aria-label="${rankName(c.r)} ${c.s}${isWild ? ", wild" : ""}" aria-pressed="${selected}"`;

// Rendered markup without the tabindex values the hand sets after drawing, so a
// redraw check compares only what the markup itself controls.
export const withoutTabStops = (html) => html.replace(/ tabindex="-?\d+"/g, "");
export function cardHTML(c, options = {}) {
  const { level, interactive = false, selected = false } = options;
  const tag = interactive ? "button" : "div",
    isWild = wild(c, level),
    print = printOf(c);
  const attributes = interactive ? pickableAttributes(c, isWild, selected) : "";
  return `<${tag} class="${cardClasses(c, isWild, options)}"${attributes}><span>${print.face}</span><span class="suit">${print.suit}</span><span class="large-suit" aria-hidden="true">${print.centre}</span><span class="card-corner" aria-hidden="true">${print.face}<small>${print.corner}</small></span></${tag}>`;
}
