"use client";

import { type RefObject, useEffect } from "react";

/** Calls back once, when the element is within about a screen of being visible. */
export function useNearViewport(ref: RefObject<Element | null>, onNear: () => void) {
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        onNear();
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, onNear]);
}
