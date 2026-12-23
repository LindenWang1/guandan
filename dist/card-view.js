// Card markup shared by the hand, the table centre, grouped cards and the
// played-card history. Pure: everything it needs is passed in.

import { rankName, wild } from "./engine.js";
import { COURT_ART, JOKER_ART } from "./card-art.js";

export const isRedCard = (c) => c.s === "♥" || c.s === "♦" || c.r === 16;

// What is printed on the card: its face, the small suit, the large centre
// mark and the corner suit. Jokers print the word JOKER, as real ones do, with
// a filled star on the big joker and an open one on the small, so the two
// differ by more than colour. Court cards carry an emblem in a frame.
const isCourt = (c) => c.r >= 11 && c.r <= 13;
const jokerPrint = (c) => ({
  face: c.r === 16 ? "★" : "☆",
  suit: "JOKER",
  centre: JOKER_ART,
  corner: "",
});
function printOf(c) {
  if (c.r >= 15) return jokerPrint(c);
  const face = rankName(c.r);
  const centre = isCourt(c) ? COURT_ART[c.r] : c.s;
  return { face, suit: c.s, centre, corner: c.s };
}

// Selected, unavailable and received only show on cards you can pick.
function cardClasses(
  c,
  isWild,
  { interactive, selected, unavailable, received, raised },
) {
  const states = interactive
    ? [
        selected && "selected",
        unavailable && "unavailable",
        received && "tribute-received",
      ]
    : [raised && "raised"];
  return [
    "card",
    isRedCard(c) && "red",
    isWild && "wild",
    c.r >= 15 && "joker",
    isCourt(c) && "court",
    ...states,
  ]
    .filter(Boolean)
    .join(" ");
}
const pickableAttributes = (c, isWild, selected) =>
  ` data-card="${c.id}" aria-label="${rankName(c.r)} ${c.s}${isWild ? ", wild" : ""}" aria-pressed="${selected}"`;

// Rendered markup without the tab stops and dimming the hand sets after drawing,
// so a redraw check compares only what the markup itself controls.
export const asDrawn = (html) =>
  html.replace(/ (?:tabindex|data-idle|aria-description)="[^"]*"/g, "");

export function cardHTML(c, options = {}) {
  const { level, interactive = false, selected = false } = options;
  const tag = interactive ? "button" : "div",
    isWild = wild(c, level),
    print = printOf(c);
  const attributes = interactive ? pickableAttributes(c, isWild, selected) : "";
  return `<${tag} class="${cardClasses(c, isWild, options)}"${attributes}><span>${print.face}</span><span class="suit">${print.suit}</span><span class="large-suit" aria-hidden="true">${print.centre}</span><span class="card-corner" aria-hidden="true">${print.face}<small>${print.corner}</small></span></${tag}>`;
}
