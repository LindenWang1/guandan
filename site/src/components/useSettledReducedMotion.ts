"use client";

import { useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};

/**
 * The reduced-motion preference, held at false until hydration finishes. The server can't read the
 * preference, so reading it on the first client render would make the markup disagree with the server's.
 */
export function useSettledReducedMotion() {
  const prefersReduced = useReducedMotion();
  const hydrated = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  return hydrated && prefersReduced === true;
}
