import { deck, type EngineCard } from "@/engine/engine.js";
import data from "./endgames.json";
import type { EndgameState } from "./endgameSolver";

/** How the game's own AI does here: every level from Medium up leads correctly, some of them do, or none do. */
export type EndgameTier = "warmUp" | "tricky" | "stumpsExpert";
export type Endgame = { id: number; tier: EndgameTier; hands: string[] };

export const TIERS: EndgameTier[] = ["warmUp", "tricky", "stumpsExpert"];
export const ENDGAMES = data as Endgame[];

const FACE = /^(\d+)(.)$/;

/** Turns "10♦ 3♠" into real cards from the two decks, never dealing the same card twice. */
function dealer() {
  const undealt = deck();
  return (codes: string): EngineCard[] =>
    codes.split(" ").map((code) => {
      const [, rank, suit] = FACE.exec(code) ?? [];
      const index = undealt.findIndex((card) => card.r === Number(rank) && card.s === suit);
      if (index === -1) throw new Error(`No ${code} left to deal`);
      return undealt.splice(index, 1)[0];
    });
}

/** The table as an endgame begins: everyone's cards face up, and you lead. */
export const openingState = (endgame: Endgame): EndgameState => ({ hands: endgame.hands.map(dealer()), turn: 0, trick: null });

const DAY_MS = 86_400_000;

/** Everyone gets the same puzzle on the same calendar day, wherever they are. */
export function endgameOfTheDay(now: Date) {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS);
  return ENDGAMES[day % ENDGAMES.length];
}
