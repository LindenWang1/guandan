import type { Copy } from "@/i18n/en";
import type { Combo } from "@/lib/combos";
import { outcomeOf } from "@/lib/finish";
import type { TableView } from "@/lib/tableSession";

export type Choice = { count: number; combo: Combo | null; expertPasses: boolean };

function turnMessage(view: TableView, text: Copy["hand"]) {
  const played = view.leader && view.actions[view.leader];
  if (!view.leader || !played || played === "pass") return text.yourLead;
  if (view.leader === "partner") return text.partnerLeads;
  return view.canBeat ? text.answer(view.leader, played.combo) : text.cannotBeat;
}

/** The one line under the table: whose turn it is, and what your chosen cards would do. */
export function tableMessage(view: TableView, choice: Choice, text: Copy["hand"]) {
  if (view.turn && view.turn !== "you") return view.hand.length === 0 ? text.youAreOut : text.thinking(view.turn);
  if (choice.count > 0) return choice.combo ? text.ready(choice.combo) : text.notAPlay;
  if (choice.expertPasses) return text.expertPasses;
  return turnMessage(view, text);
}

function handResult(view: TableView, climb: Copy["climb"]) {
  const { winners, levels } = outcomeOf(view.finished);
  return `${climb.result(winners === "yours", levels)}. ${climb.reasons[levels]}`;
}

/** What a screen reader hears: every play as it lands, then what you can do about it, then the result. */
export function tableAnnouncement(view: TableView, choice: Choice, { hand, climb }: Copy) {
  const moved = view.lastMove ? hand.moved(view.lastMove.seat, view.lastMove.combo) : "";
  if (view.over) return `${moved} ${handResult(view, climb)}`;
  if (view.turn !== "you") return moved;
  const message = tableMessage(view, choice, hand);
  return choice.count > 0 || choice.expertPasses ? message : `${moved} ${message}`;
}
