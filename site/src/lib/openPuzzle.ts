import { useSyncExternalStore } from "react";
import { ENDGAMES, endgameOfTheDay } from "./endgames";

const PREFIX = "#puzzle-";
const listeners = new Set<() => void>();

const puzzleAddress = (id: number) => `${PREFIX}${id}`;

function puzzleInAddress() {
  const id = Number(window.location.hash.replace(PREFIX, ""));
  return ENDGAMES.some((endgame) => endgame.id === id) ? id : endgameOfTheDay(new Date()).id;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("hashchange", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("hashchange", listener);
  };
}

/** Opens a puzzle and puts it in the address, so the page can be shared or reloaded without losing it. */
export function openPuzzle(id: number) {
  window.history.replaceState(null, "", puzzleAddress(id));
  listeners.forEach((listener) => listener());
}

/** The puzzle named in the address, or today's. It's null in the server's HTML, which can't know the reader's date. */
export const useOpenPuzzle = () => useSyncExternalStore(subscribe, puzzleInAddress, () => null);

export const useTodaysPuzzle = () => useSyncExternalStore(subscribe, () => endgameOfTheDay(new Date()).id, () => null);
