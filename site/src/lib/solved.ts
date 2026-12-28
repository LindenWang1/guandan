import { useSyncExternalStore } from "react";

const STORAGE_KEY = "guandan-site-endgames";
const NONE: readonly number[] = [];

let solved: readonly number[] | null = null;
const listeners = new Set<() => void>();

function readSaved(): readonly number[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "number") : NONE;
  } catch {
    return NONE;
  }
}

const current = () => (solved ??= readSaved());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function markSolved(id: number) {
  if (current().includes(id)) return;
  solved = [...current(), id];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(solved));
  } catch {
    // Private browsing can refuse storage; progress then lasts until the page closes.
  }
  listeners.forEach((listener) => listener());
}

/** The endgames solved in this browser. */
export const useSolved = () => useSyncExternalStore(subscribe, current, () => NONE);
