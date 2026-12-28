import type { Copy } from "@/i18n/en";
import type { Combo } from "@/lib/combos";
import type { EndgameView } from "@/lib/endgameSession";

export type EndgameChoice = { count: number; combo: Combo | null; passWins: boolean };

const movedLine = (view: EndgameView, { hand }: Copy) => (view.lastMove ? hand.moved(view.lastMove.seat, view.lastMove.combo) : "");

function resultMessage(view: EndgameView, copy: Copy) {
  if (view.status === "lost") return copy.endgames.lost(movedLine(view, copy));
  return view.winner === "partner" ? copy.endgames.won.partner : copy.endgames.won.you;
}

function turnMessage({ trick }: EndgameView, { hand, endgames }: Copy) {
  if (!trick) return endgames.yourLead;
  return trick.seat === "partner" ? endgames.partnerLeads : hand.answer(trick.seat, trick.combo);
}

/** The one line under the table: the result, whose turn it is, or what your chosen cards would do. */
export function endgameMessage(view: EndgameView, choice: EndgameChoice, copy: Copy) {
  if (view.status !== "playing") return resultMessage(view, copy);
  if (view.turn !== "you") return copy.hand.thinking(view.turn);
  if (choice.count > 0) return choice.combo ? copy.hand.ready(choice.combo) : copy.hand.notAPlay;
  return choice.passWins ? copy.endgames.hintPass : turnMessage(view, copy);
}

/** The same line for a screen reader, which also needs to hear each play as it lands. */
export function endgameAnnouncement(view: EndgameView, choice: EndgameChoice, copy: Copy) {
  const message = endgameMessage(view, choice, copy);
  if (view.status === "lost" || choice.count > 0 || choice.passWins) return message;
  return view.status === "playing" && view.turn !== "you" ? movedLine(view, copy) : copy.endgames.afterMove(movedLine(view, copy), message);
}
